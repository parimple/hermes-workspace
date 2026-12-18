import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { promisify } from 'node:util'
import { resolveHermesPython } from './hermes-agent'

const execFileAsync = promisify(execFile)

const SKILLS_SNIPPET = `
import sys

sys.path.insert(0, sys.argv[1])
from tools.skills_tool import skills_list

sys.stdout.write(skills_list())
`

function resolveSkillsTool(agentDir: string): string {
  return resolve(agentDir, 'tools', 'skills_tool.py')
}

function resolveWorkspaceSkillsAgentDir(
  env: Record<string, string | undefined> = process.env,
): string | null {
  const candidates: Array<string> = []

  if (env.HERMES_AGENT_PATH?.trim()) {
    candidates.push(env.HERMES_AGENT_PATH.trim())
  }

  const workspaceRoot = resolve('.')
  candidates.push(
    resolve(workspaceRoot, '..', 'hermes-agent'),
    resolve(workspaceRoot, '..', '..', 'hermes-agent'),
  )

  for (const candidate of candidates) {
    if (existsSync(resolveSkillsTool(candidate))) return candidate
  }

  return null
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>
  }
  return {}
}

export function canLoadWorkspaceSkills(
  env: Record<string, string | undefined> = process.env,
): boolean {
  const agentDir = resolveWorkspaceSkillsAgentDir(env)
  if (!agentDir) return false
  return existsSync(resolveSkillsTool(agentDir))
}

export async function listWorkspaceSkills(
  env: Record<string, string | undefined> = process.env,
): Promise<Array<unknown>> {
  const agentDir = resolveWorkspaceSkillsAgentDir(env)
  if (!agentDir) {
    throw new Error(
      'hermes-agent not found. Clone it as a sibling directory or set HERMES_AGENT_PATH.',
    )
  }

  const skillsTool = resolveSkillsTool(agentDir)
  if (!existsSync(skillsTool)) {
    throw new Error(`skills_tool.py not found in ${agentDir}`)
  }

  const python = resolveHermesPython(agentDir)
  const { stdout, stderr } = await execFileAsync(
    python,
    ['-c', SKILLS_SNIPPET, agentDir],
    {
      cwd: agentDir,
      env: {
        ...process.env,
        ...env,
      },
      maxBuffer: 8 * 1024 * 1024,
    },
  )

  const raw = stdout.trim()
  if (!raw) {
    throw new Error(stderr.trim() || 'Hermes skills tool returned empty output')
  }

  let payload: unknown
  try {
    payload = JSON.parse(raw)
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(`Failed to parse Hermes skills payload: ${detail}`)
  }

  if (Array.isArray(payload)) return payload

  const record = asRecord(payload)
  if (Array.isArray(record.skills)) return record.skills as Array<unknown>
  if (Array.isArray(record.items)) return record.items as Array<unknown>
  return []
}
