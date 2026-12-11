import type { Context } from '../context'
import { AGENTS } from '../core'
import { CliError } from '../errors'
import { parseAgents, resolveTargets, type Target } from '../services/agents'
import { syncInstall } from '../services/api'
import { listInstalled, removeSkillDir, type InstalledSkill } from '../services/installer'
import { requireSkillName } from '../services/registry'
import { confirm, printJson, ui } from '../ui'
import { displayPath, localChanges, scopesFromFlags, type ScopeFlags } from './shared'

export const help = `Remove installed skills.

Usage
  panha-skills remove <skill...> [options]

Options
  -a, --agent <id>   Only these agents (default: all)
  -g, --global       Only global installs
  -p, --project      Only installs in the current project
  -y, --yes          Don't ask for confirmation (required when not in a terminal)`

export interface RemoveOptions extends ScopeFlags {
  agent?: string[]
}

export async function remove(ctx: Context, names: string[], opts: RemoveOptions): Promise<number> {
  if (!names.length) throw new CliError('Name at least one skill to remove.')
  names.forEach(requireSkillName)
  const agents = parseAgents(opts.agent) ?? AGENTS
  const targets = resolveTargets(agents, scopesFromFlags(opts), ctx)

  const found: { install: InstalledSkill; target: Target }[] = []
  for (const target of targets) {
    for (const install of await listInstalled(target.dir)) {
      if (names.includes(install.name)) found.push({ install, target })
    }
  }
  if (!found.length) throw new CliError(`${names.join(', ')} ${names.length > 1 ? 'are' : 'is'} not installed in any selected agent folder.`, 'Run `npx panha-skills list` to see installed skills.')

  if (!ctx.json) {
    ui.info('Will remove:')
    for (const f of found) {
      const changes = localChanges(f.install.state)
      const note = f.install.state.kind !== 'managed' ? ui.dim(' (not installed by panha-skills)') : changes.length ? ui.yellow(` (has ${changes.length} local change${changes.length > 1 ? 's' : ''})`) : ''
      ui.step(`${f.install.name}  ${displayPath(ctx, f.install.dir)}${note}`)
    }
  }
  if (!ctx.yes) {
    if (!ctx.interactive) throw new CliError('Removal needs confirmation.', 'Re-run with --yes to remove without a prompt.')
    if (!(await confirm(ctx, `Remove ${found.length} folder${found.length > 1 ? 's' : ''}?`, false))) throw new CliError('Cancelled.', undefined, 130)
  }

  for (const f of found) {
    await removeSkillDir(f.target.dir, f.install.name)
    await Promise.all(f.target.agents.map(a => syncInstall(ctx, 'remove', { skill: f.install.name, agent: a.id, scope: f.target.scope })))
  }
  if (ctx.json) printJson({ removed: found.map(f => ({ skill: f.install.name, dir: f.install.dir })) })
  else for (const f of found) ui.success(`Removed ${ui.bold(f.install.name)} from ${displayPath(ctx, f.install.dir)}`)
  return 0
}
