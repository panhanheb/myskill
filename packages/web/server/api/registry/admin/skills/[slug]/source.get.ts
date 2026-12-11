import { z } from 'zod'
import { isValidSkillName } from '../../../../../../shared/core/index'
import { requireAdmin } from '../../../../../lib/auth'
import { readRepoFile } from '../../../../../lib/content'
import { getSnapshot } from '../../../../../lib/runtime'

const Params = z.object({ slug: z.string().refine(isValidSkillName, 'Invalid skill name') })

/** GET /api/registry/admin/skills/:slug/source: current SKILL.md and CHANGELOG.md for the editor. */
export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const { slug } = await getValidatedRouterParams(event, Params.parse)
  const snapshot = await getSnapshot(event)
  const skill = snapshot.skills.find(s => s.name === slug)
  const invalid = snapshot.invalid.find(s => s.name === slug)
  if (!skill && !invalid) throw createError({ statusCode: 404, statusMessage: 'Skill not found' })
  const [content, changelog] = await Promise.all([
    readRepoFile(snapshot, `skills/${slug}/SKILL.md`),
    readRepoFile(snapshot, `skills/${slug}/CHANGELOG.md`),
  ])
  return { name: slug, version: skill?.version ?? null, content: content ?? '', changelog: changelog ?? '' }
})
