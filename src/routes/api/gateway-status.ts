import { createFileRoute } from '@tanstack/react-router'
import { json } from '@tanstack/react-start'
import { isAuthenticated } from '../../server/auth-middleware'
import {
  HERMES_API,
  ensureGatewayProbed,
} from '../../server/gateway-capabilities'
import { applyWorkspaceCapabilityOverrides } from '../../server/workspace-capabilities'

export const Route = createFileRoute('/api/gateway-status')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!isAuthenticated(request)) {
          return json({ error: 'Unauthorized' }, { status: 401 })
        }

        const capabilities = applyWorkspaceCapabilityOverrides(
          await ensureGatewayProbed(),
        )
        return json({
          capabilities,
          hermesUrl: HERMES_API,
        })
      },
    },
  },
})
