import type { Context } from '../context'
import { AGENTS, compareSemver, type RegistryIndex } from '../core'
import { parseAgents, resolveTargets } from '../services/agents'
import { listInstalled } from '../services/installer'
import { loadRegistry } from '../services/registry'
import { printJson, table, ui } from '../ui'
import { describeState, displayPath, scopesFromFlags, type ScopeFlags } from './shared'

export const help = `List skills installed in your agents' skills folders.

Usage
  panha-skills list [options]

Options
  -a, --agent <id>   Only these agents (default: all)
  -g, --global       Only global installs
  -p, --project      Only installs in the current project
      --outdated     Only skills with an update available
      --json         Machine-readable output`

export interface ListOptions extends ScopeFlags {
  agent?: string[]
  outdated?: boolean
}

export async function list(ctx: Context, opts: ListOptions): Promise<number> {
  const agents = parseAgents(opts.agent) ?? AGENTS
  const targets = resolveTargets(agents, scopesFromFlags(opts), ctx)

  let index: RegistryIndex | null = null
  try {
    // --outdated must reflect the latest release, not the 5-minute cache.
    index = await loadRegistry(ctx, { refresh: !!opts.outdated })
  } catch {
    if (!ctx.json) ui.warn('Registry unavailable: update information is not shown.')
  }

  const rows = []
  for (const target of targets) {
    for (const install of await listInstalled(target.dir)) {
      const latest = index?.skills.find(s => s.name === install.name)?.version
      const outdated = !!(latest && install.version && install.state.kind === 'managed' && compareSemver(latest, install.version) > 0)
      if (opts.outdated && !outdated) continue
      rows.push({
        name: install.name,
        version: install.version ?? null,
        latest: latest ?? null,
        outdated,
        managed: install.state.kind === 'managed',
        modified: install.state.kind === 'managed' && (install.state.modified.length + install.state.extra.length) > 0,
        scope: target.scope,
        agents: target.agents.map(a => a.id),
        path: install.dir,
        state: install.state,
      })
    }
  }

  if (ctx.json) {
    printJson({ installed: rows.map(({ state, ...r }) => r) })
    return 0
  }
  if (!rows.length) {
    ui.info(opts.outdated ? 'Everything is up to date.' : 'No skills installed yet. Try: npx panha-skills add flutter-development')
    return 0
  }
  table(
    rows.map(r => [
      ui.bold(r.name),
      r.version ?? ui.dim('?'),
      r.outdated ? ui.yellow(`→ ${r.latest}`) : '',
      r.scope,
      r.agents.join(', '),
      describeState(r.state),
      displayPath(ctx, r.path),
    ]),
    ['SKILL', 'VERSION', 'UPDATE', 'SCOPE', 'AGENTS', 'STATUS', 'PATH'],
  )
  const outdated = rows.filter(r => r.outdated).length
  if (outdated) ui.info(`${outdated} update${outdated > 1 ? 's' : ''} available. Run: npx panha-skills update`)
  return 0
}
