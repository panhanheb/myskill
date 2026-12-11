import { z } from 'zod'
import { searchSkills } from '../../../../shared/core/index'
import { cachePublic, getCatalog } from '../../../lib/runtime'

const Query = z.object({
  q: z.string().max(100).optional(),
  category: z.string().max(64).optional(),
  tag: z.string().max(40).optional(),
  sort: z.enum(['relevance', 'popular', 'recent', 'name']).optional(),
  page: z.coerce.number().int().min(1).max(1000).optional(),
  pageSize: z.coerce.number().int().min(1).max(48).optional(),
})

/** GET /api/registry/skills: paginated, filterable list of skills (also used for search). */
export default defineEventHandler(async (event) => {
  const query = await getValidatedQuery(event, Query.parse)
  const { snapshot, summaries, featured } = await getCatalog(event)
  cachePublic(event, 30, 120)
  return {
    ...searchSkills(summaries, query),
    featured: featured.map(name => summaries.find(s => s.name === name)!).filter(Boolean),
    repository: snapshot.repository,
    commit: snapshot.commit,
    fetchedAt: snapshot.fetchedAt,
  }
})
