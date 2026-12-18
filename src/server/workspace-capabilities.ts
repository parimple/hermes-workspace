import { canLoadWorkspaceSkills } from './skills-browser'

type WorkspaceCapability = {
  memory: boolean
  skills: boolean
}

export function applyWorkspaceCapabilityOverrides<T extends WorkspaceCapability>(
  capabilities: T,
  env: Record<string, string | undefined> = process.env,
): T {
  return {
    ...capabilities,
    // Workspace ships its own /api/memory/* routes backed by ~/.hermes,
    // so Memory can stay available even when the Hermes gateway lacks /api/memory.
    memory: true,
    // Workspace can also enumerate locally installed skills straight from
    // the hermes-agent checkout even if the gateway lacks /api/skills.
    skills: canLoadWorkspaceSkills(env),
  }
}
