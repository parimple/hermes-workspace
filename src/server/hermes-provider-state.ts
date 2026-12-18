import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import YAML from 'yaml'

export type HermesProviderStatus = {
  id: string
  label: string
  authenticated: boolean
}

type HermesProviderDefinition = {
  id: string
  label: string
  authType: 'oauth' | 'api_key' | 'none'
  envKeys: Array<string>
  models: Array<string>
}

const HERMES_HOME = path.join(os.homedir(), '.hermes')
const CONFIG_PATH = path.join(HERMES_HOME, 'config.yaml')
const ENV_PATH = path.join(HERMES_HOME, '.env')

const PROVIDERS: Array<HermesProviderDefinition> = [
  { id: 'nous', label: 'Nous Portal', authType: 'oauth', envKeys: [], models: ['hermes-3-llama-3.1-405b', 'hermes-3-llama-3.1-70b'] },
  { id: 'openai-codex', label: 'OpenAI Codex', authType: 'oauth', envKeys: [], models: ['gpt-5.4', 'gpt-5.4-mini', 'gpt-5.3-codex-spark'] },
  { id: 'anthropic', label: 'Anthropic', authType: 'api_key', envKeys: ['ANTHROPIC_API_KEY'], models: ['claude-sonnet-4-6', 'claude-opus-4-6', 'claude-haiku-3-5'] },
  { id: 'google', label: 'Google', authType: 'api_key', envKeys: ['GOOGLE_API_KEY', 'GOOGLE_GENERATIVE_AI_API_KEY'], models: ['gemini-2.5-pro', 'gemini-2.5-flash', 'gemini-2.0-flash-thinking'] },
  { id: 'openrouter', label: 'OpenRouter', authType: 'api_key', envKeys: ['OPENROUTER_API_KEY'], models: ['auto', 'deepseek/deepseek-r1', 'google/gemini-2.5-pro'] },
  { id: 'zai', label: 'Z.AI / GLM', authType: 'api_key', envKeys: ['GLM_API_KEY'], models: ['glm-4-plus', 'glm-4-air'] },
  { id: 'kimi-coding', label: 'Kimi / Moonshot', authType: 'api_key', envKeys: ['KIMI_API_KEY'], models: ['kimi-latest', 'moonshot-v1-128k'] },
  { id: 'minimax', label: 'MiniMax', authType: 'api_key', envKeys: ['MINIMAX_API_KEY'], models: ['MiniMax-M2.5', 'MiniMax-M2.5-Lightning'] },
  { id: 'minimax-cn', label: 'MiniMax (China)', authType: 'api_key', envKeys: ['MINIMAX_CN_API_KEY'], models: ['MiniMax-M2.5', 'MiniMax-M2.5-Lightning'] },
  { id: 'ollama', label: 'Ollama', authType: 'none', envKeys: [], models: ['llama3.1:70b', 'qwen3:32b', 'deepseek-r1:32b'] },
  { id: 'custom', label: 'Custom OpenAI-compatible', authType: 'api_key', envKeys: [], models: [] },
]

export function readHermesConfig(): Record<string, unknown> {
  try {
    const raw = fs.readFileSync(CONFIG_PATH, 'utf-8')
    return (YAML.parse(raw) as Record<string, unknown>) || {}
  } catch {
    return {}
  }
}

export function writeHermesConfig(config: Record<string, unknown>): void {
  fs.mkdirSync(HERMES_HOME, { recursive: true })
  fs.writeFileSync(CONFIG_PATH, YAML.stringify(config), 'utf-8')
}

function readHermesEnv(): Record<string, string> {
  try {
    const raw = fs.readFileSync(ENV_PATH, 'utf-8')
    const env: Record<string, string> = {}
    for (const line of raw.split('\n')) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const eqIdx = trimmed.indexOf('=')
      if (eqIdx <= 0) continue
      const key = trimmed.slice(0, eqIdx).trim()
      let value = trimmed.slice(eqIdx + 1).trim()
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1)
      }
      env[key] = value
    }
    return env
  } catch {
    return {}
  }
}

function hasAuthStoreToken(providerId: string): boolean {
  for (const storePath of [
    path.join(os.homedir(), '.hermes', 'auth-profiles.json'),
    path.join(os.homedir(), '.openclaw', 'agents', 'main', 'agent', 'auth-profiles.json'),
  ]) {
    try {
      if (!fs.existsSync(storePath)) continue
      const store = JSON.parse(fs.readFileSync(storePath, 'utf-8'))
      const profiles = store?.profiles || {}
      for (const [key, value] of Object.entries(profiles)) {
        if (!key.startsWith(`${providerId}:`)) continue
        if (!value || typeof value !== 'object') continue
        const profile = value as Record<string, unknown>
        const token = String(profile.token || profile.key || profile.access || '').trim()
        if (token) return true
      }
    } catch {}
  }
  return false
}

export function getHermesActiveModelAndProvider(config = readHermesConfig()): { model: string; provider: string } {
  const modelField = config.model
  if (typeof modelField === 'string') {
    return {
      model: modelField,
      provider: typeof config.provider === 'string' ? config.provider : '',
    }
  }
  if (modelField && typeof modelField === 'object') {
    const modelObj = modelField as Record<string, unknown>
    return {
      model: typeof modelObj.default === 'string' ? modelObj.default : '',
      provider:
        typeof modelObj.provider === 'string'
          ? modelObj.provider
          : typeof config.provider === 'string'
            ? config.provider
            : '',
    }
  }
  return { model: '', provider: typeof config.provider === 'string' ? config.provider : '' }
}

export function getHermesKnownModelsForProvider(providerId: string): Array<string> {
  const normalized = providerId.trim().toLowerCase()
  return PROVIDERS.find((provider) => provider.id === normalized)?.models || []
}

export function getHermesProviderStatus(): Array<HermesProviderStatus> {
  const env = readHermesEnv()
  return PROVIDERS.map((provider) => {
    const envHit = provider.envKeys.some((key) => Boolean(env[key]))
    return {
      id: provider.id,
      label: provider.label,
      authenticated: provider.authType === 'none' || envHit || hasAuthStoreToken(provider.id),
    }
  })
}

export function patchHermesConfig(updates: Record<string, unknown>): Record<string, unknown> {
  const current = readHermesConfig()
  for (const [key, value] of Object.entries(updates)) {
    if (value === null) {
      delete current[key]
      continue
    }
    current[key] = value
  }
  writeHermesConfig(current)
  return current
}
