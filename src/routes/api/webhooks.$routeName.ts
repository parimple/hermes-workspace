import { createFileRoute } from '@tanstack/react-router'
import {
  HERMES_WEBHOOK_API,
  getWebhookProxyHeaders,
} from '../../server/webhook-api'

export const Route = createFileRoute('/api/webhooks/$routeName')({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const body = await request.text()
        const res = await fetch(
          `${HERMES_WEBHOOK_API}/webhooks/${encodeURIComponent(params.routeName)}`,
          {
            method: 'POST',
            headers: getWebhookProxyHeaders(request),
            body,
          },
        )
        return new Response(await res.text(), {
          status: res.status,
          headers: { 'Content-Type': res.headers.get('content-type') || 'application/json' },
        })
      },
    },
  },
})
