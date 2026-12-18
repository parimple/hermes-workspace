# Hermes Oracle Operations Runbook

## Scope
- Public lane: `https://test.zagadka.gg`
- Local Oracle services:
  - `camofox-browser.service`
  - `hermes-gateway.service`
  - `hermes-orchestrator.service`
  - `hermes-orchestrator-profile.service`
  - `hermes-workspace-test.service`
  - `caddy.service`
  - `cloudflared-hermes-zagadka.service`

## Fast Checks
- Status helper:
  - `/home/ubuntu/.hermes/bin/hermes-stack-status.sh`
  - `/home/ubuntu/.hermes/bin/hermes-stack-status.sh --json`
- Browser canary:
  - `/home/ubuntu/.hermes/bin/hermes-stack-canary.sh`
- Existing browser smoke:
  - `/home/ubuntu/.hermes/bin/hermes-browser-smoke.sh`

## Health Endpoints
- Camofox: `curl -fsS http://127.0.0.1:9377/health`
- Hermes API: `curl -fsS http://127.0.0.1:8642/health`
- Local Workspace: `curl -fsS http://127.0.0.1:3000/api/connection-status`
- Public Workspace: `curl -fsS https://test.zagadka.gg/api/connection-status`

## Restart Order
1. `sudo systemctl restart camofox-browser.service`
2. `sudo systemctl restart hermes-gateway.service`
3. `sudo systemctl restart hermes-orchestrator.service hermes-orchestrator-profile.service`
4. `sudo systemctl restart hermes-workspace-test.service`
5. `sudo systemctl restart caddy.service`
6. Run:
   - `/home/ubuntu/.hermes/bin/hermes-stack-status.sh`
   - `/home/ubuntu/.hermes/bin/hermes-stack-canary.sh`

## Logs
- `journalctl -u camofox-browser.service -n 100 --no-pager`
- `journalctl -u hermes-gateway.service -n 100 --no-pager`
- `journalctl -u hermes-workspace-test.service -n 100 --no-pager`
- `journalctl -u hermes-stack-canary.service -n 50 --no-pager`
- `tail -n 100 /var/log/camofox-browser/camofox-browser.out.log`
- `tail -n 100 /var/log/camofox-browser/camofox-browser.err.log`

## Canary Timer
- Service: `hermes-stack-canary.service`
- Timer: `hermes-stack-canary.timer`
- Cadence: every 5 minutes
- Check:
  - `systemctl status hermes-stack-canary.timer --no-pager`
  - `journalctl -u hermes-stack-canary.service -n 20 --no-pager`

## Rollback
- Browser persistence hardening:
  - `/home/ubuntu/.hermes/backups/camofox-persistence-hardening-20260404-211634/restore.sh`
- Ops helper bundle:
  - use the newest `/home/ubuntu/.hermes/backups/hermes-stack-ops-*`

## Expected Healthy State
- `hermes-stack-status.sh` returns `overall: OK`
- `hermes-stack-canary.sh` exits `0`
- `https://test.zagadka.gg/api/connection-status` shows:
  - `health=true`
  - `chatReady=true`
  - `chatMode=enhanced-hermes`
