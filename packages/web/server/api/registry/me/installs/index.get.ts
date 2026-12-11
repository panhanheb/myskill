import { compareSemver } from '../../../../../shared/core/index'
import { requireUser } from '../../../../lib/auth'
import { getCatalog, getDb } from '../../../../lib/runtime'
import { listInstalls } from '../../../../lib/store'

/** GET /api/registry/me/installs: installs synced by the CLI, with update status. */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event, { allowToken: true })
  const [rows, { summaries }] = await Promise.all([listInstalls(await getDb(), user.id), getCatalog(event)])
  return rows.map((r) => {
    const skill = summaries.find(s => s.name === r.skill) ?? null
    return {
      ...r,
      latest: skill?.version ?? null,
      title: skill?.title ?? r.skill,
      category: skill?.category ?? null,
      removedFromRegistry: !skill,
      updateAvailable: !!(skill && r.version && compareSemver(skill.version, r.version) > 0),
    }
  })
})
