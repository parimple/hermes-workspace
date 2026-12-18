export const HERMES_WEBHOOK_API =
  process.env.HERMES_WEBHOOK_API_URL || 'http://127.0.0.1:8644'

const FORWARDED_HEADERS = [
  'content-type',
  'x-webhook-signature',
  'x-hub-signature-256',
  'x-gitlab-token',
  'x-github-event',
  'x-github-delivery',
  'x-request-id',
]

export function getWebhookProxyHeaders(request: Request): Record<string, string> {
  const headers: Record<string, string> = {}
  for (const name of FORWARDED_HEADERS) {
    const value = request.headers.get(name)
    if (value) {
      headers[name] = value
    }
  }
  return headers
}
