import type { Context } from '../context'
import { AGENTS, installCommands } from '../core'
import { resolveTargets } from '../services/agents'
import { hasScripts, listInstalled } from '../services/installer'
import { findSkill, loadRegistry, requireSkillName } from '../services/registry'
import { printJson, ui, withSpinner } from '../ui'
import { displayPath } from './shared'

export const help = `Show details about a skill.

Usage
  panha-skills info <skill> [--json]`

const SITE = 'https://nhebpanha.cyou'

export async function info(ctx: Context, name: string | undefined): Promise<number> {
  if (!name) {
    ui.error('Name a skill, e.g. npx panha-skills info flutter-development')
    return 1
  }
  requireSkillName(name)
  const index = await withSpinner(ctx, 'Loading registry', () => loadRegistry(ctx))
  const skill = findSkill(index, name)

  const installed = []
  for (const target of resolveTargets(AGENTS, ['project', 'global'], ctx)) {
    for (const i of await listInstalled(target.dir)) {
      if (i.name === skill.name) installed.push({ dir: i.dir, version: i.version ?? null, scope: target.scope, agents: target.agents.map(a => a.id) })
    }
  }
  const commands = installCommands(skill.name, index.repository)
  const links = {
    page: `${SITE}/skills/${skill.name}`,
    source: `https://github.com/${index.repository}/tree/${index.branch}/${skill.path}`,
  }

  if (ctx.json) {
    printJson({ ...skill, install: commands, links, installed })
    return 0
  }

  const size = skill.files.reduce((n, f) => n + f.size, 0)
  console.log(`\n${ui.bold(skill.title)}  ${ui.dim(`${skill.name}@${skill.version}`)}`)
  console.log(`${skill.description}\n`)
  const row = (label: string, value: string | undefined) => value && console.log(`  ${ui.dim(label.padEnd(13))}${value}`)
  row('Author', skill.author)
  row('Category', skill.category)
  row('Tags', skill.tags.join(', '))
  row('License', skill.license)
  row('Requires', skill.compatibility)
  row('Allowed tools', skill.allowedTools?.join(' '))
  row('Files', `${skill.files.length} (${(size / 1024).toFixed(1)} KiB): ${skill.files.map(f => f.path).join(', ')}`)
  row('Updated', skill.updatedAt?.slice(0, 10))
  row('Page', links.page)
  row('Source', links.source)
  if (hasScripts(skill)) console.log(`\n  ${ui.yellow('!')} Contains scripts. panha-skills never runs them.`)

  if (skill.changelog.length) {
    console.log(`\n${ui.bold('Recent changes')}`)
    for (const c of skill.changelog.slice(0, 3)) {
      console.log(`  ${ui.cyan(c.version)}${c.date ? ui.dim(` (${c.date})`) : ''}`)
      for (const line of c.notes.split('\n').filter(Boolean).slice(0, 4)) console.log(`    ${line}`)
    }
  }

  console.log(`\n${ui.bold('Install')}`)
  console.log(`  ${commands.panha}`)
  console.log(`  ${ui.dim(commands.npxSkills)}`)

  if (installed.length) {
    console.log(`\n${ui.bold('Installed here')}`)
    for (const i of installed) console.log(`  ${i.version ?? '?'}  ${i.scope.padEnd(8)} ${displayPath(ctx, i.dir)}`)
  }
  console.log('')
  return 0
}
