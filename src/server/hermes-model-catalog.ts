import {
  getHermesActiveModelAndProvider,
  getHermesKnownModelsForProvider,
  getHermesProviderStatus,
  readHermesConfig,
} from './hermes-provider-state'

export type HermesAvailableModel = {
  id: string
  description: string
  provider?: string
}

function dedupe(items: Array<HermesAvailableModel>): Array<HermesAvailableModel> {
  const seen = new Set<string>()
  const unique: Array<HermesAvailableModel> = []
  for (const item of items) {
    const key = `${item.provider || ''}::${item.id}`
    if (seen.has(key)) continue
    seen.add(key)
    unique.push(item)
  }
  return unique
}

export async function buildHermesModelCatalog(providerFilter?: string): Promise<{
  provider: string
  models: Array<HermesAvailableModel>
  providers: Array<{ id: string; label: string; authenticated: boolean }>
}> {
  const providerStatuses = getHermesProviderStatus().filter((provider) => provider.authenticated)
  const config = readHermesConfig()
  const { model: activeModel, provider: activeProvider } = getHermesActiveModelAndProvider(config)
  const provider = providerFilter?.trim() || activeProvider || providerStatuses[0]?.id || ''
  const knownModels = getHermesKnownModelsForProvider(provider).map((id) => ({
    id,
    description: id,
    provider: provider || undefined,
  }))
  const currentModel =
    activeModel && (!provider || provider === activeProvider)
      ? [{ id: activeModel, description: activeModel, provider: activeProvider || provider || undefined }]
      : []

  return {
    provider,
    models: dedupe([...currentModel, ...knownModels]),
    providers: providerStatuses,
  }
}
