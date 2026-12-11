import { cachePublic, getCatalog } from '../../lib/runtime'

/** GET /api/registry/stats: totals for the marketplace header. */
export default defineEventHandler(async (event) => {
  const { snapshot, summaries } = await getCatalog(event)
  cachePublic(event, 60, 300)
  return {
    skills: summaries.length,
    categories: new Set(summaries.map(s => s.category)).size,
    installs: summaries.reduce((n, s) => n + s.stats.installs, 0),
    authors: new Set(summaries.map(s => s.author)).size,
    repository: snapshot.repository,
    commit: snapshot.commit,
    updatedAt: summaries.reduce<string | null>((latest, s) => (s.updatedAt && (!latest || s.updatedAt > latest) ? s.updatedAt : latest), null),
  }
})
