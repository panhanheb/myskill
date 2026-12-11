import type { Context } from '../context'
import { AGENTS, compareSemver, type RegistrySkill } from '../core'
import { CliError } from '../errors'
import { parseAgents, resolveTargets, type Target } from '../services/agents'
import { syncInstall } from '../services/api'
import { downloadSkill, listInstalled, writeSkill, type DownloadedSkill, type InstalledSkill } from '../services/installer'
import { loadRegistry, requireSkillName } from '../services/registry'
import { confirm, printJson, ui, withSpinner } from '../ui'
import { allowOverwrite, displayPath, localChanges, scopesFromFlags, type ScopeFlags } from './shared'

export const help = `Update installed skills to the latest version in the registry.

Usage
  panha-skills update [skill...] [options]

Updates every skill installed by panha-skills when no name is given.

Options
  -a, --agent <id>   Only these agents (default: all)
  -g, --global       Only global installs
  -p, --project      Only installs in the current project
  -f, --force        Overwrite skills you modified locally
      --dry-run      Show available updates, change nothing
  -y, --yes          Don't ask for confirmation`

export interface UpdateOptions extends ScopeFlags {
  agent?: string[]
  force?: boolean
  dryRun?: boolean
}

function needsUpdate(install: InstalledSkill, latest: RegistrySkill): boolean {
  if (install.state.kind !== 'managed') return false
  const marker = install.state.marker
  if (compareSemver(latest.version, marker.version) > 0) return true
  // Same version republished with different files.
  const want = latest.files.map(f => `${f.path}:${f.sha256}`).sort().join('|')
  const have = marker.files.map(f => `${f.path}:${f.sha256}`).sort().join('|')
  return compareSemver(latest.version, marker.version) === 0 && want !== have
}

export async function update(ctx: Context, names: string[], opts: UpdateOptions): Promise<number> {
  names.forEach(requireSkillName)
  const agents = parseAgents(opts.agent) ?? AGENTS
  const targets = resolveTargets(agents, scopesFromFlags(opts), ctx)

  const found: { install: InstalledSkill; target: Target }[] = []
  for (const target of targets) {
    for (const install of await listInstalled(target.dir)) {
      if (!names.length || names.includes(install.name)) found.push({ install, target })
    }
  }
  for (const name of names) {
    if (!found.some(f => f.install.name === name)) ui.warn(`${name} is not installed${opts.agent ? ' for the selected agents' : ''}.`)
  }
  const unmanaged = found.filter(f => f.install.state.kind !== 'managed')
  for (const f of unmanaged) {
    ui.warn(`${f.install.name} in ${displayPath(ctx, f.install.dir)} was not installed by panha-skills; run \`panha-skills add ${f.install.name} --force\` to manage it.`)
  }
  const managed = found.filter(f => f.install.state.kind === 'managed')
  if (!managed.length) {
    if (ctx.json) printJson({ updates: [] })
    else ui.info('No skills installed by panha-skills were found.')
    return names.length ? 1 : 0
  }

  const index = await withSpinner(ctx, 'Checking for updates', () => loadRegistry(ctx, { refresh: true }))
  const plan: { install: InstalledSkill; target: Target; latest: RegistrySkill }[] = []
  for (const f of managed) {
    const latest = index.skills.find(s => s.name === f.install.name)
    if (!latest) ui.warn(`${f.install.name} is no longer in the registry; leaving it as is.`)
    else if (needsUpdate(f.install, latest)) plan.push({ ...f, latest })
  }

  if (!plan.length) {
    if (ctx.json) printJson({ updates: [] })
    else ui.success(`All ${managed.length} installed skill${managed.length > 1 ? 's are' : ' is'} up to date.`)
    return 0
  }

  if (!ctx.json) {
    ui.info(`${plan.length} update${plan.length > 1 ? 's' : ''} available:`)
    for (const p of plan) ui.step(`${p.install.name} ${p.install.version} → ${ui.green(p.latest.version)}  ${ui.dim(displayPath(ctx, p.install.dir))}`)
  }
  if (opts.dryRun) {
    if (ctx.json) printJson({ updates: plan.map(p => ({ skill: p.install.name, from: p.install.version, to: p.latest.version, dir: p.install.dir })) })
    return 0
  }
  if (ctx.interactive && !ctx.yes && !(await confirm(ctx, 'Update now?', true))) throw new CliError('Cancelled.', undefined, 130)

  const downloads = new Map<string, DownloadedSkill>()
  const results: { skill: string; from?: string; to: string; dir: string; status: 'updated' | 'skipped'; reason?: string }[] = []
  for (const p of plan) {
    const changes = localChanges(p.install.state)
    if (changes.length && !(await allowOverwrite(ctx, opts.force, `${p.install.name} in ${displayPath(ctx, p.install.dir)} has local changes (${changes.slice(0, 3).join(', ')}). Overwrite them?`))) {
      results.push({ skill: p.install.name, from: p.install.version, to: p.latest.version, dir: p.install.dir, status: 'skipped', reason: 'local changes; use --force' })
      continue
    }
    let download = downloads.get(p.latest.name)
    if (!download) {
      download = await withSpinner(ctx, `Downloading ${p.latest.name}`, () => downloadSkill(ctx, index, p.latest))
      downloads.set(p.latest.name, download)
    }
    const marker = p.install.state.kind === 'managed' ? p.install.state.marker : undefined
    await writeSkill(p.target.dir, download, index.repository, marker)
    results.push({ skill: p.install.name, from: p.install.version, to: p.latest.version, dir: p.install.dir, status: 'updated' })
    await Promise.all(p.target.agents.map(a => syncInstall(ctx, 'add', { skill: p.latest.name, version: p.latest.version, agent: a.id, scope: p.target.scope })))
  }

  if (ctx.json) printJson({ updates: results })
  else {
    for (const r of results) {
      if (r.status === 'updated') ui.success(`Updated ${ui.bold(r.skill)} ${r.from} → ${r.to}  ${ui.dim(displayPath(ctx, r.dir))}`)
      else ui.warn(`Skipped ${r.skill} in ${displayPath(ctx, r.dir)}: ${r.reason}`)
    }
  }
  return results.some(r => r.status === 'skipped') ? 2 : 0
}
