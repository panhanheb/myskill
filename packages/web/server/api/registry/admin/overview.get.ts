import { requireAdmin } from '../../../lib/auth'
import { getCatalog, skillsConfig, snapshotHealth } from '../../../lib/runtime'

/** GET /api/registry/admin/overview: registry health and every skill, including invalid ones. */
export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const cfg = skillsConfig()
  const { snapshot, summaries, featured } = await getCatalog(event)
  return {
    source: snapshot.source,
    repository: snapshot.repository,
    branch: snapshot.branch,
    commit: snapshot.commit,
    indexCommit: snapshot.indexCommit,
    fetchedAt: snapshot.fetchedAt,
    skills: summaries,
    featured,
    unindexed: snapshot.unindexed,
    invalid: snapshot.invalid,
    warnings: snapshot.warnings,
    health: snapshotHealth(),
    publishing: !!cfg.githubWriteToken && cfg.source === 'github',
    webhook: !!cfg.webhookSecret,
    readToken: !!cfg.githubToken,
  }
})
