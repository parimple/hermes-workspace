import { createFileRoute } from '@tanstack/react-router'
import { json } from '@tanstack/react-start'
import { isAuthenticated } from '../../../../server/auth-middleware'
import { buildHermesModelCatalog } from '../../../../server/hermes-model-catalog'

export const Route = createFileRoute('/api/hermes-proxy/api/available-models')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!isAuthenticated(request)) {
          return json({ ok: false, error: 'Unauthorized' }, { status: 401 })
        }
        try {
          const url = new URL(request.url)
          const provider = url.searchParams.get('provider')?.trim() || undefined
          return json(await buildHermesModelCatalog(provider))
        } catch (error) {
          return json(
            { ok: false, error: error instanceof Error ? error.message : String(error) },
            { status: 503 },
          )
        }
      },
    },
  },
})
