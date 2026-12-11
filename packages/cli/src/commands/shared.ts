import { relative } from 'node:path'
import type { Context } from '../context'
import { AGENTS, type AgentDefinition, type InstallScope } from '../core'
import { CliError } from '../errors'
import { detectAgents, parseAgents } from '../services/agents'
import type { TargetState } from '../services/installer'
import { confirm, multiselect, select, ui } from '../ui'

export interface ScopeFlags {
  global?: boolean
  project?: boolean
}

/** Scopes for commands that read or change existing installs: both unless narrowed. */
export function scopesFromFlags(flags: ScopeFlags): InstallScope[] {
  if (flags.global && flags.project) return ['project', 'global']
  if (flags.global) return ['global']
  if (flags.project) return ['project']
  return ['project', 'global']
}

/** Scope for a new install: flag, then prompt, then "project". */
export async function chooseInstallScope(ctx: Context, flags: ScopeFlags): Promise<InstallScope> {
  if (flags.global && flags.project) throw new CliError('Use either --global or --project, not both.')
  if (flags.global) return 'global'
  if (flags.project) return 'project'
  if (!ctx.interactive || ctx.yes) return 'project'
  return select<InstallScope>('Install for', [
    { value: 'project', label: 'This project', hint: 'skills folder inside the current directory' },
    { value: 'global', label: 'All my projects', hint: 'skills folder in your home directory' },
  ], 'project')
}

/** Agents for a new install: --agent, then a prompt preselecting detected agents, then detected agents. */
export async function chooseInstallAgents(ctx: Context, values: string[] | undefined): Promise<AgentDefinition[]> {
  const fromFlags = parseAgents(values)
  if (fromFlags) return fromFlags
  const detected = await detectAgents(ctx)
  if (ctx.interactive && !ctx.yes) {
    const ids = await multiselect(
      'Install for which agents?',
      AGENTS.map(a => ({ value: a.id, label: a.name, hint: detected.includes(a) ? 'detected' : a.projectDir })),
      detected.length ? detected.map(a => a.id) : ['claude-code'],
    )
    return AGENTS.filter(a => ids.includes(a.id))
  }
  if (detected.length) return detected
  throw new CliError(
    'No AI agent detected on this machine or in this project.',
    `Choose one with --agent, e.g. --agent claude-code (options: ${AGENTS.map(a => a.id).join(', ')}, all).`,
  )
}

/** Short display path: relative for project installs, ~ for home. */
export function displayPath(ctx: Context, path: string): string {
  const rel = relative(ctx.cwd, path)
  if (rel && !rel.startsWith('..') && !/^[A-Za-z]:/.test(rel)) return rel.replaceAll('\\', '/')
  if (path.startsWith(ctx.home)) return `~${path.slice(ctx.home.length).replaceAll('\\', '/')}`
  return path
}

/**
 * Asks before replacing something the user may care about. --force answers
 * yes; -y alone does NOT overwrite local changes (it only skips the plan prompt).
 */
export async function allowOverwrite(ctx: Context, force: boolean | undefined, message: string): Promise<boolean> {
  if (force) return true
  if (!ctx.interactive || ctx.yes) return false
  return confirm({ ...ctx, yes: false }, message, false)
}

export function describeState(state: TargetState): string {
  switch (state.kind) {
    case 'managed': {
      const changes = state.modified.length + state.extra.length
      return changes ? ui.yellow(`modified (${changes} file${changes > 1 ? 's' : ''})`) : ui.green('managed')
    }
    case 'unmanaged': return ui.dim('not managed by panha-skills')
    case 'symlink': return ui.dim('symlink')
    case 'not-a-folder': return ui.red('not a folder')
    default: return ui.dim('missing')
  }
}

export function localChanges(state: TargetState): string[] {
  return state.kind === 'managed' ? [...state.modified, ...state.extra.map(p => `${p} (new)`)] : []
}
