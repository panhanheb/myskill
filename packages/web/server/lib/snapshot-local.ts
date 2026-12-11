/**
 * Development source: builds the snapshot from a local checkout of the skills
 * repository (NUXT_SKILLS_SOURCE=local). Node only; never used on Workers.
 */
import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { safeRelativePathProblem } from '../../shared/core/index'
import { scanSkillsDir } from '../../shared/node/scan-skills'
import type { Snapshot } from './snapshot'

export async function loadLocalSnapshot(repoRoot: string, repository: string, branch: string): Promise<Snapshot> {
  const root = resolve(repoRoot)
  const scan = await scanSkillsDir(root)
  return {
    source: 'local',
    repository,
    branch,
    commit: 'local',
    indexCommit: null,
    fetchedAt: Date.now(),
    skills: scan.skills,
    unindexed: [],
    invalid: scan.failures.map(f => ({ name: f.dir, errors: f.errors })),
    warnings: scan.warnings.flatMap(w => w.issues.map(i => `${w.dir}: ${i.message}`)),
    files: scan.skills.flatMap(s => s.files.map(f => `${s.path}/${f.path}`)),
  }
}

export async function readLocalFile(repoRoot: string, path: string): Promise<string | null> {
  if (safeRelativePathProblem(path)) return null
  try {
    return await readFile(join(resolve(repoRoot), ...path.split('/')), 'utf8')
  } catch {
    return null
  }
}
