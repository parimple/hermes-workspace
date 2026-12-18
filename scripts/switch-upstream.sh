#!/usr/bin/env bash
set -euo pipefail

TARGET="${1:-}"
if [[ "$TARGET" != "oracle" && "$TARGET" != "mac" ]]; then
  echo "usage: $0 <oracle|mac>" >&2
  exit 1
fi

CONF="/etc/nginx/conf.d/test-zagadka-https.conf"
MAC_UPSTREAM="https://macbook-pro.tail5cfdac.ts.net:3000"
ORACLE_UPSTREAM="http://127.0.0.1:3000"
MAC_SSL_NAME="macbook-pro.tail5cfdac.ts.net"
MAC_HOST_HEADER="macbook-pro.tail5cfdac.ts.net"

sudo python3 - "$TARGET" "$CONF" "$ORACLE_UPSTREAM" "$MAC_UPSTREAM" "$MAC_SSL_NAME" "$MAC_HOST_HEADER" <<'PY'
from pathlib import Path
import re
import sys

target, conf_path, oracle_upstream, mac_upstream, mac_ssl_name, mac_host_header = sys.argv[1:]
path = Path(conf_path)
text = path.read_text()

location_match = re.search(
    r"(location / \{\n)(.*?)(\n    \})",
    text,
    flags=re.S,
)
if not location_match:
    raise SystemExit("location / block not found")

prefix, body, suffix = location_match.groups()
lines = body.splitlines()
new_lines = []
seen_proxy_pass = False
host_header = mac_host_header if target == "mac" else "$host"

for line in lines:
    stripped = line.strip()
    if stripped.startswith("proxy_pass "):
        seen_proxy_pass = True
        upstream = mac_upstream if target == "mac" else oracle_upstream
        new_lines.append(f"        proxy_pass {upstream};")
        continue
    if stripped.startswith("proxy_ssl_server_name ") or stripped.startswith("proxy_ssl_name "):
        continue
    new_lines.append(line)

if not seen_proxy_pass:
    raise SystemExit("proxy_pass line not found")

if target == "mac":
    insert_at = None
    for idx, line in enumerate(new_lines):
        if line.strip() == 'proxy_set_header Connection "upgrade";':
            insert_at = idx + 1
            break
    extra = [
        "        proxy_ssl_server_name on;",
        f"        proxy_ssl_name {mac_ssl_name};",
    ]
    if insert_at is None:
        new_lines.extend(extra)
    else:
        new_lines[insert_at:insert_at] = extra

new_body = "\n".join(new_lines)
new_body, host_count = re.subn(
    r"^\s*proxy_set_header Host .*?;$",
    f"        proxy_set_header Host {host_header};",
    new_body,
    count=1,
    flags=re.M,
)
if host_count != 1:
    raise SystemExit("proxy_set_header Host line not found")
updated = text[:location_match.start()] + prefix + new_body + suffix + text[location_match.end():]
path.write_text(updated)
PY

sudo nginx -t
sudo systemctl reload nginx

echo "upstream=$TARGET"
grep -n "proxy_pass\\|proxy_ssl_server_name\\|proxy_ssl_name" "$CONF"
