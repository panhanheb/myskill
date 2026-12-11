import { titleize, type CategoryInfo } from '../../../shared/core/index'
import { cachePublic, getCatalog, tryDb } from '../../lib/runtime'
import { listCategories, type CategoryRow } from '../../lib/store'

const FALLBACK_ICON = 'extension'

/** GET /api/registry/categories: admin-defined categories plus any category used by a skill, with counts. */
export default defineEventHandler(async (event) => {
  const { summaries } = await getCatalog(event)
  const db = await tryDb()
  const rows: CategoryRow[] = db ? await listCategories(db).catch(() => []) : []

  const counts = new Map<string, number>()
  for (const s of summaries) counts.set(s.category, (counts.get(s.category) ?? 0) + 1)

  const out = new Map<string, CategoryInfo>()
  for (const r of rows) out.set(r.slug, { ...r, count: counts.get(r.slug) ?? 0 })
  for (const [slug, count] of counts) {
    if (!out.has(slug)) out.set(slug, { slug, title: titleize(slug), description: '', icon: FALLBACK_ICON, position: 1000, count })
  }
  cachePublic(event, 60, 300)
  return [...out.values()].sort((a, b) => a.position - b.position || a.title.localeCompare(b.title))
})
