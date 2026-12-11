import { z } from 'zod'
import { searchSkills } from '../../../shared/core/index'
import { cachePublic, getCatalog } from '../../lib/runtime'

const Query = z.object({
  q: z.string().trim().min(1).max(100),
  limit: z.coerce.number().int().min(1).max(20).default(8),
})

/** GET /api/registry/search?q=: lightweight typeahead results. */
export default defineEventHandler(async (event) => {
  const { q, limit } = await getValidatedQuery(event, Query.parse)
  const { summaries } = await getCatalog(event)
  const result = searchSkills(summaries, { q, sort: 'relevance', pageSize: limit })
  cachePublic(event, 30, 120)
  return {
    query: result.query,
    total: result.total,
    items: result.items.map(s => ({ name: s.name, title: s.title, description: s.description, category: s.category, version: s.version })),
  }
})
