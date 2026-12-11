import type { Context } from '../context'
import { searchSkills, toSummary } from '../core'
import { loadRegistry } from '../services/registry'
import { printJson, table, ui, withSpinner } from '../ui'

export const help = `Search the registry. With no query, lists every skill.

Usage
  panha-skills search [query] [options]

Options
  -c, --category <slug>  Only this category (e.g. mobile, web, ai)
      --tag <tag>        Only skills with this tag
      --json             Machine-readable output

Examples
  npx panha-skills search flutter
  npx panha-skills search --category web`

export interface SearchOptions {
  category?: string
  tag?: string
}

export async function search(ctx: Context, terms: string[], opts: SearchOptions): Promise<number> {
  const index = await withSpinner(ctx, 'Loading registry', () => loadRegistry(ctx))
  const result = searchSkills(index.skills.map(s => toSummary(s)), {
    q: terms.join(' '),
    category: opts.category,
    tag: opts.tag,
    pageSize: 48,
  })

  if (ctx.json) {
    printJson({
      query: result.query,
      total: result.total,
      skills: result.items.map(s => ({ name: s.name, version: s.version, category: s.category, description: s.description, tags: s.tags })),
    })
    return 0
  }
  if (!result.total) {
    ui.info(`No skills match "${result.query}". Try a broader word, or run \`npx panha-skills search\` to list all.`)
    return 0
  }
  table(
    result.items.map(s => [ui.bold(s.name), s.version, ui.cyan(s.category), s.description.replace(/\s+/g, ' ')]),
    ['NAME', 'VERSION', 'CATEGORY', 'DESCRIPTION'],
  )
  console.error('')
  ui.info(`${result.total} skill${result.total > 1 ? 's' : ''}. Install one with: ${ui.bold('npx panha-skills add <name>')}`)
  return 0
}
