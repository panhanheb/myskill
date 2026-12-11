import { z } from 'zod'
import { validateSkillMd } from '../../../../shared/core/index'
import { requireAdmin } from '../../../lib/auth'

const Body = z.object({
  content: z.string().max(512 * 1024),
  name: z.string().max(64).optional(),
})

/** POST /api/registry/admin/validate: same checks as the registry build and the CLI. */
export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const { content, name } = await readValidatedBody(event, Body.parse)
  const result = validateSkillMd(content, { dirName: name || undefined })
  return { valid: result.valid, errors: result.errors, warnings: result.warnings, frontmatter: result.frontmatter ?? null }
})
