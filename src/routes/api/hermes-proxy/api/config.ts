import { createFileRoute } from '@tanstack/react-router'
import { json } from '@tanstack/react-start'
import { isAuthenticated } from '../../../../server/auth-middleware'
import {
  getHermesActiveModelAndProvider,
  patchHermesConfig,
  readHermesConfig,
} from '../../../../server/hermes-provider-state'

export const Route = createFileRoute('/api/hermes-proxy/api/config')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!isAuthenticated(request)) {
          return json({ ok: false, error: 'Unauthorized' }, { status: 401 })
        }
        try {
          const config = readHermesConfig()
          const { model, provider } = getHermesActiveModelAndProvider(config)
          return json({
            ...config,
            model,
            provider,
          })
        } catch (error) {
          return json(
            { ok: false, error: error instanceof Error ? error.message : String(error) },
            { status: 503 },
          )
        }
      },
      PATCH: async ({ request }) => {
        if (!isAuthenticated(request)) {
          return json({ ok: false, error: 'Unauthorized' }, { status: 401 })
        }
        try {
          const body = (await request.json()) as Record<string, unknown>
          return json(patchHermesConfig(body))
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
