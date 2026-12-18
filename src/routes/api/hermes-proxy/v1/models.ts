import { createFileRoute } from '@tanstack/react-router'
import { json } from '@tanstack/react-start'
import { isAuthenticated } from '../../../../server/auth-middleware'
import { buildHermesModelCatalog } from '../../../../server/hermes-model-catalog'

export const Route = createFileRoute('/api/hermes-proxy/v1/models')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!isAuthenticated(request)) {
          return json({ ok: false, error: 'Unauthorized' }, { status: 401 })
        }
        try {
          const catalog = await buildHermesModelCatalog()
          return json({
            object: 'list',
            data: catalog.models.map((model) => ({
              id: model.id,
              object: 'model',
              owned_by: model.provider || catalog.provider || 'hermes-agent',
            })),
          })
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
