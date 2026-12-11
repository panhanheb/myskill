import type { SkillSummary, ValidationIssue } from '#skills-core'

/** Response of GET /api/registry/admin/overview. */
export interface AdminOverview {
  source: 'github' | 'local'
  repository: string
  branch: string
  commit: string
  indexCommit: string | null
  fetchedAt: number
  skills: SkillSummary[]
  featured: string[]
  unindexed: string[]
  invalid: { name: string; errors: ValidationIssue[] }[]
  warnings: string[]
  health: {
    lastError: { message: string; at: number } | null
    rateLimit: { limit: number | null; remaining: number | null; resetAt: number | null }
    cachedAt: number | null
  }
  publishing: boolean
  webhook: boolean
  readToken: boolean
}
