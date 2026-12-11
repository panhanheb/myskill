import { join } from 'node:path'
import type { Context } from '../context'
import { compareSemver } from '../core'
import { CliError } from '../errors'
import { agentNames, resolveTargets } from '../services/agents'
import { reportInstall, syncInstall } from '../services/api'
import { downloadSkill, hasScripts, inspectSkillDir, isUpToDate, writeSkill, type DownloadedSkill } from '../services/installer'
import { findSkill, loadRegistry, requireSkillName } from '../services/registry'
import { confirm, printJson, ui, withSpinner } from '../ui'
import { allowOverwrite, chooseInstallAgents, chooseInstallScope, displayPath, localChanges, type ScopeFlags } from './shared'

export const help = `Install skills into your AI agents' skills folders.

Usage
  panha-skills add <skill...> [options]

Options
  -a, --agent <id>   Agent to install for (repeatable or comma-separated):
                     claude-code, cursor, codex, opencode, github-copilot,
                     gemini-cli, universal, all. Default: detected agents.
  -g, --global       Install for all your projects (home folder)
  -p, --project      Install into the current project (default)
  -f, --force        Overwrite existing or locally modified skills
      --dry-run      Show what would be installed, change nothing
  -y, --yes          Don't ask for confirmation (never overwrites local changes without --force)

Examples
  npx panha-skills add flutter-development
  npx panha-skills add nuxt-development portfolio-development --agent claude-code,cursor
  npx panha-skills add image-processing --global --agent all -y`

export interface AddOptions extends ScopeFlags {
  agent?: string[]
  force?: boolean
  dryRun?: boolean
}

type Status = 'installed' | 'updated' | 'up-to-date' | 'skipped' | 'would-install'

export async function add(ctx: Context, names: string[], opts: AddOptions): Promise<number> {
  if (!names.length) throw new CliError('Name at least one skill to add.', 'Example: npx panha-skills add flutter-development')
  const unique = [...new Set(names)]
  unique.forEach(requireSkillName) // reject bad names before any network request

  const index = await withSpinner(ctx, 'Loading registry', () => loadRegistry(ctx))
  const skills = unique.map(name => findSkill(index, name))

  const agents = await chooseInstallAgents(ctx, opts.agent)
  const scope = await chooseInstallScope(ctx, opts)
  const targets = resolveTargets(agents, [scope], ctx)

  if (!ctx.json) {
    ui.info(`Installing ${skills.map(s => ui.bold(`${s.name}@${s.version}`)).join(', ')}`)
    for (const t of targets) ui.step(`${agentNames(t)} → ${displayPath(ctx, t.dir)}`)
  }
  if (!opts.dryRun && ctx.interactive && !ctx.yes && !(await confirm(ctx, 'Continue?', true))) {
    throw new CliError('Cancelled.', undefined, 130)
  }

  const results: { skill: string; version: string; dir: string; scope: string; agents: string[]; status: Status; reason?: string }[] = []
  for (const skill of skills) {
    let download: DownloadedSkill | undefined
    for (const target of targets) {
      const dir = join(target.dir, skill.name)
      const state = await inspectSkillDir(dir)
      const base = { skill: skill.name, version: skill.version, dir, scope: target.scope, agents: target.agents.map(a => a.id) }

      if (state.kind === 'not-a-folder') {
        results.push({ ...base, status: 'skipped', reason: 'a file with this name exists' })
        continue
      }
      if (opts.dryRun) {
        results.push({ ...base, status: 'would-install', reason: state.kind === 'missing' ? undefined : `replaces existing (${state.kind})` })
        continue
      }
      download ??= await withSpinner(ctx, `Downloading ${skill.name}`, () => downloadSkill(ctx, index, skill))

      if (isUpToDate(state, download) && !opts.force) {
        results.push({ ...base, status: 'up-to-date' })
        continue
      }
      const changes = localChanges(state)
      let question: string | null = null
      if (changes.length) question = `${skill.name} in ${displayPath(ctx, dir)} has local changes (${changes.slice(0, 3).join(', ')}${changes.length > 3 ? ', …' : ''}). Overwrite them?`
      else if (state.kind === 'unmanaged') question = `${displayPath(ctx, dir)} already contains a ${skill.name} skill not installed by panha-skills${state.version ? ` (v${state.version})` : ''}. Replace it?`
      else if (state.kind === 'symlink') question = `${displayPath(ctx, dir)} is a link (maybe from another installer). Replace the link with a copy?`

      if (question && !(await allowOverwrite(ctx, opts.force, question))) {
        results.push({ ...base, status: 'skipped', reason: 'exists; use --force to overwrite' })
        continue
      }

      const previous = state.kind === 'managed' ? state.marker : undefined
      await writeSkill(target.dir, download, index.repository, previous)
      const status: Status = previous && compareSemver(skill.version, previous.version) !== 0 ? 'updated' : 'installed'
      results.push({ ...base, status })
      await Promise.all(target.agents.map(a => syncInstall(ctx, 'add', { skill: skill.name, version: skill.version, agent: a.id, scope: target.scope })))
    }
    if (results.some(r => r.skill === skill.name && (r.status === 'installed' || r.status === 'updated'))) {
      await reportInstall(ctx, skill.name, skill.version, agents.map(a => a.id))
    }
  }

  if (ctx.json) {
    printJson({ results })
  } else {
    for (const r of results) {
      const where = displayPath(ctx, r.dir)
      if (r.status === 'installed' || r.status === 'updated') ui.success(`${r.status === 'updated' ? 'Updated' : 'Installed'} ${ui.bold(r.skill)}@${r.version} → ${where}`)
      else if (r.status === 'up-to-date') ui.info(`${r.skill}@${r.version} is already installed in ${where}`)
      else if (r.status === 'would-install') ui.info(`Would install ${r.skill}@${r.version} → ${where}${r.reason ? ui.dim(` (${r.reason})`) : ''}`)
      else ui.warn(`Skipped ${r.skill} in ${where}: ${r.reason}`)
    }
    const installed = results.filter(r => r.status === 'installed' || r.status === 'updated')
    if (installed.length) {
      console.error('')
      ui.info(ui.dim('Skills are instructions for your AI agent. Review SKILL.md before relying on it.'))
      for (const s of skills.filter(hasScripts)) ui.warn(`${s.name} includes scripts. panha-skills never runs them; your agent may ask to. Read them first.`)
      ui.info(ui.dim('Restart your agent (or start a new session) to load new skills.'))
    }
  }
  return results.some(r => r.status === 'skipped') ? 2 : 0
}
