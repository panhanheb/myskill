import { createError } from 'h3'
import {
  compareSemver,
  isValidSemver,
  normalizeNewlines,
  prependChangelogEntry,
  validateSkillMd,
  type ValidationIssue,
} from '../../shared/core/index'
import type { CurrentUser } from './auth'
import { readRepoFile } from './content'
import type { FileChange } from './github'
import { getDb, githubClient, invalidateSnapshot, refreshSnapshot, skillsConfig } from './runtime'
import { audit } from './store'

export type PublishMode = 'commit' | 'pull-request'

export interface PublishResult {
  commit: string
  commitUrl: string
  branch: string
  pullRequestUrl?: string
}

function requireWriteAccess() {
  const cfg = skillsConfig()
  if (!cfg.githubWriteToken) {
    throw createError({ statusCode: 501, statusMessage: 'Publishing is not configured. Set NUXT_SKILLS_GITHUB_WRITE_TOKEN (contents:write on the skills repo).' })
  }
  if (cfg.source === 'local') {
    throw createError({ statusCode: 400, statusMessage: 'Publishing writes to GitHub. Set NUXT_SKILLS_SOURCE=github to publish.' })
  }
  return cfg
}

function unprocessable(message: string, issues: ValidationIssue[] = []) {
  return createError({ statusCode: 422, statusMessage: message, data: { issues } })
}

async function write(changes: FileChange[], message: string, mode: PublishMode, branchHint: string, prBody: string): Promise<PublishResult> {
  const cfg = skillsConfig()
  const client = githubClient(true)
  if (mode === 'commit') {
    const res = await client.commitFiles({ message, changes, branch: cfg.branch })
    return { commit: res.commit, commitUrl: res.url, branch: res.branch }
  }
  const branch = `registry/${branchHint}-${Date.now().toString(36)}`
  const res = await client.commitFiles({ message, changes, branch, base: cfg.branch })
  const pr = await client.createPullRequest({ head: branch, base: cfg.branch, title: message, body: prBody })
  return { commit: res.commit, commitUrl: res.url, branch, pullRequestUrl: pr.url }
}

/**
 * Adds a skill or publishes a new version: validates SKILL.md, enforces a
 * semver bump, prepends a CHANGELOG entry and commits both files to GitHub.
 */
export async function publishSkill(actor: CurrentUser, input: {
  skill: string
  content: string
  changelog?: string
  mode: PublishMode
  message?: string
}): Promise<PublishResult> {
  requireWriteAccess()
  const content = `${normalizeNewlines(input.content).replace(/\s+$/, '')}\n`
  const result = validateSkillMd(content, { dirName: input.skill })
  if (!result.valid || !result.frontmatter) throw unprocessable('SKILL.md is not valid', result.errors)

  const version = String(result.frontmatter.metadata?.version ?? '')
  if (!isValidSemver(version)) throw unprocessable('Set metadata.version to a semantic version, e.g. "1.0.0".')

  const snapshot = await refreshSnapshot() // publish against the latest commit
  const existing = snapshot.skills.find(s => s.name === input.skill)
  if (existing && compareSemver(version, existing.version) < 0) {
    throw unprocessable(`Version ${version} is lower than the published ${existing.version}.`)
  }
  const isNewVersion = !existing || compareSemver(version, existing.version) > 0
  const notes = input.changelog?.trim() || (!existing ? 'First release.' : '')
  if (isNewVersion && existing && !notes) throw unprocessable('Describe what changed in this version (changelog notes).')

  const base = `skills/${input.skill}`
  const changes: FileChange[] = [{ path: `${base}/SKILL.md`, content }]
  if (isNewVersion) {
    const current = existing ? await readRepoFile(snapshot, `${base}/CHANGELOG.md`) : null
    changes.push({
      path: `${base}/CHANGELOG.md`,
      content: prependChangelogEntry(current, { version, date: new Date().toISOString().slice(0, 10), notes }),
    })
  }

  const message = input.message?.trim() || (!existing
    ? `Add skill ${input.skill}@${version}`
    : isNewVersion ? `Release ${input.skill}@${version}` : `Update ${input.skill} metadata`)
  const out = await write(changes, message, input.mode, `${input.skill}-${version}`, `${message}\n\nPublished from the registry admin by @${actor.login}.\n\n${notes}`)

  await audit(await getDb(), actor, existing ? (isNewVersion ? 'skill.release' : 'skill.update') : 'skill.add', input.skill, { version, mode: input.mode, commit: out.commit, pr: out.pullRequestUrl })
  if (input.mode === 'commit') await invalidateSnapshot().catch(() => {})
  return out
}

/** Deletes every file of a skill in one commit (or pull request). */
export async function removeSkill(actor: CurrentUser, skill: string, mode: PublishMode): Promise<PublishResult> {
  requireWriteAccess()
  const snapshot = await refreshSnapshot()
  const prefix = `skills/${skill}/`
  const files = snapshot.files.filter(f => f.startsWith(prefix))
  if (!files.length) throw createError({ statusCode: 404, statusMessage: `Skill "${skill}" not found in the repository` })
  const message = `Remove skill ${skill}`
  const out = await write(files.map(path => ({ path, content: null })), message, mode, `remove-${skill}`, `${message}\n\nRequested from the registry admin by @${actor.login}.`)
  await audit(await getDb(), actor, 'skill.remove', skill, { mode, commit: out.commit, pr: out.pullRequestUrl })
  if (mode === 'commit') await invalidateSnapshot().catch(() => {})
  return out
}
