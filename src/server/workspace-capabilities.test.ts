import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { applyWorkspaceCapabilityOverrides } from './workspace-capabilities'

describe('applyWorkspaceCapabilityOverrides', () => {
  const tempDirs: Array<string> = []

  afterEach(() => {
    while (tempDirs.length > 0) {
      const dir = tempDirs.pop()
      if (dir) fs.rmSync(dir, { recursive: true, force: true })
    }
  })

  function createHermesAgentFixture(): string {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hermes-agent-'))
    tempDirs.push(dir)
    fs.mkdirSync(path.join(dir, 'tools'), { recursive: true })
    fs.writeFileSync(
      path.join(dir, 'tools', 'skills_tool.py'),
      "def skills_list():\n    return '{\"skills\": []}'\n",
      'utf-8',
    )
    return dir
  }

  it('keeps workspace memory enabled and turns on local skills without mutating the original payload', () => {
    const capabilities = {
      health: true,
      chatCompletions: true,
      models: true,
      streaming: true,
      sessions: false,
      skills: false,
      memory: false,
      config: false,
      jobs: true,
      probed: true,
    }

    const next = applyWorkspaceCapabilityOverrides(capabilities, {
      HERMES_AGENT_PATH: createHermesAgentFixture(),
    })

    expect(next.memory).toBe(true)
    expect(next.skills).toBe(true)
    expect(next.sessions).toBe(false)
    expect(next.jobs).toBe(true)
    expect(capabilities.memory).toBe(false)
    expect(capabilities.skills).toBe(false)
  })

  it('keeps skills disabled when no local hermes-agent skills tool exists', () => {
    const capabilities = {
      health: true,
      chatCompletions: true,
      models: true,
      streaming: true,
      sessions: false,
      skills: false,
      memory: false,
      config: false,
      jobs: true,
      probed: true,
    }

    const next = applyWorkspaceCapabilityOverrides(capabilities, {
      HERMES_AGENT_PATH: path.join(os.tmpdir(), 'missing-hermes-agent'),
    })

    expect(next.memory).toBe(true)
    expect(next.skills).toBe(false)
  })
})
