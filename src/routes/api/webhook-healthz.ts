import { createFileRoute } from '@tanstack/react-router'
import { HERMES_WEBHOOK_API } from '../../server/webhook-api'

export const Route = createFileRoute('/api/webhook-healthz')({
  server: {
    handlers: {
      GET: async () => {
        const res = await fetch(`${HERMES_WEBHOOK_API}/health`)
        return new Response(await res.text(), {
          status: res.status,
          headers: { 'Content-Type': res.headers.get('content-type') || 'application/json' },
        })
      },
    },
  },
})
