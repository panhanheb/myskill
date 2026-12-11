import { stat } from 'node:fs/promises'
import { join } from 'node:path'
import type { Context } from '../context'
import { AGENTS, AGENT_IDS, findAgent, type AgentDefinition, type InstallScope } from '../core'
import { CliError } from '../errors'

type PathCtx = Pick<Context, 'cwd' | 'home' | 'env'>

const fromPosix = (base: string, rel: string) => join(base, ...rel.split('/'))

function globalBase(agent: AgentDefinition, ctx: PathCtx): string {
  switch (agent.globalDir.base) {
    case 'claude-config': return ctx.env.CLAUDE_CONFIG_DIR || join(ctx.home, '.claude')
    case 'xdg-config': return ctx.env.XDG_CONFIG_HOME || join(ctx.home, '.config')
    default: return ctx.home
  }
}

/** Absolute skills folder for an agent and scope on this machine. */
export function agentSkillsDir(agent: AgentDefinition, scope: InstallScope, ctx: PathCtx): string {
  return scope === 'project'
    ? fromPosix(ctx.cwd, agent.projectDir)
    : fromPosix(globalBase(agent, ctx), agent.globalDir.path)
}

async function exists(path: string): Promise<boolean> {
  try {
    await stat(path)
    return true
  } catch {
    return false
  }
}

/** Agents that look installed on this machine or configured in this project. */
export async function detectAgents(ctx: PathCtx): Promise<AgentDefinition[]> {
  const found: AgentDefinition[] = []
  for (const agent of AGENTS) {
    const d = agent.detect
    const checks = [
      ...(d.env ?? []).map(name => Promise.resolve(!!ctx.env[name])),
      ...(d.home ?? []).map(p => exists(fromPosix(ctx.home, p))),
      ...(d.xdgConfig ?? []).map(p => exists(fromPosix(ctx.env.XDG_CONFIG_HOME || join(ctx.home, '.config'), p))),
      ...(d.project ?? []).map(p => exists(fromPosix(ctx.cwd, p))),
    ]
    if ((await Promise.all(checks)).some(Boolean)) found.push(agent)
  }
  return found
}

/** Parses `--agent claude-code --agent cursor` or `--agent claude-code,cursor` or `--agent all`. */
export function parseAgents(values: string[] | undefined): AgentDefinition[] | undefined {
  if (!values?.length) return undefined
  const ids = values.flatMap(v => v.split(',')).map(v => v.trim()).filter(Boolean)
  if (ids.includes('all')) return [...AGENTS]
  const agents: AgentDefinition[] = []
  for (const id of ids) {
    const agent = findAgent(id)
    if (!agent) throw new CliError(`Unknown agent "${id}".`, `Supported agents: ${AGENT_IDS.join(', ')}, all`)
    if (!agents.includes(agent)) agents.push(agent)
  }
  return agents
}

export interface Target {
  dir: string
  scope: InstallScope
  agents: AgentDefinition[]
}

/**
 * Skills folders to work on. Agents that share a folder (Codex and the
 * universal .agents folder) produce one target, so a skill is never copied twice.
 */
export function resolveTargets(agents: AgentDefinition[], scopes: InstallScope[], ctx: PathCtx): Target[] {
  const map = new Map<string, Target>()
  for (const scope of scopes) {
    for (const agent of agents) {
      const dir = agentSkillsDir(agent, scope, ctx)
      const key = `${scope}:${process.platform === 'win32' ? dir.toLowerCase() : dir}`
      const existing = map.get(key)
      if (existing) existing.agents.push(agent)
      else map.set(key, { dir, scope, agents: [agent] })
    }
  }
  return [...map.values()]
}

export const agentNames = (t: Target) => t.agents.map(a => a.name).join(', ')
