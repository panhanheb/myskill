import type { Context } from '../context'
import { AGENTS } from '../core'
import { agentSkillsDir, detectAgents } from '../services/agents'
import { printJson, table, ui } from '../ui'
import { displayPath } from './shared'

export const help = `List supported agents and where their skills folders are on this machine.

Usage
  panha-skills agents [--json]`

export async function agents(ctx: Context): Promise<number> {
  const detected = new Set((await detectAgents(ctx)).map(a => a.id))
  const rows = AGENTS.map(a => ({
    id: a.id,
    name: a.name,
    detected: detected.has(a.id),
    project: agentSkillsDir(a, 'project', ctx),
    global: agentSkillsDir(a, 'global', ctx),
    docs: a.docsUrl,
  }))
  if (ctx.json) {
    printJson({ agents: rows })
    return 0
  }
  table(
    rows.map(r => [r.detected ? ui.green('●') : ui.dim('○'), ui.bold(r.id), displayPath(ctx, r.project), displayPath(ctx, r.global)]),
    ['', 'AGENT', 'PROJECT FOLDER', 'GLOBAL FOLDER'],
  )
  console.error('')
  ui.info(`${ui.green('●')} detected on this machine or in this project. Use ${ui.bold('--agent <id>')} with add/update/remove.`)
  return 0
}
