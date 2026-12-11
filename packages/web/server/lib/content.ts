import type { H3Event } from 'h3'
import {
  installCommands,
  parseChangelog,
  relatedSkills,
  splitFrontmatter,
  type SkillDetail,
} from '../../shared/core/index'
import { renderMarkdown, type TocItem } from './markdown'
import { getCatalog, githubClient, skillsConfig } from './runtime'
import type { Snapshot } from './snapshot'

/** Reads a repository file at the snapshot's commit, from GitHub or the local checkout. */
export async function readRepoFile(snapshot: Snapshot, path: string): Promise<string | null> {
  if (snapshot.source === 'local') {
    const { readLocalFile } = await import('./snapshot-local')
    return readLocalFile(skillsConfig().localDir || '.', path)
  }
  return githubClient().raw(snapshot.commit, path)
}

interface Rendered {
  raw: string
  html: string
  toc: TocItem[]
  readmeHtml?: string
  changelogText?: string | null
}

/** Rendered content is immutable per commit, so it is cached by commit + skill. */
const rendered = new Map<string, Rendered>()
const MAX_RENDERED = 200

async function renderSkill(snapshot: Snapshot, name: string, hasReadme: boolean, needsChangelog: boolean): Promise<Rendered | null> {
  const key = `${snapshot.commit}:${snapshot.fetchedAt}:${name}`
  const cacheKey = snapshot.source === 'local' ? key : `${snapshot.commit}:${name}`
  const hit = rendered.get(cacheKey)
  if (hit) return hit

  const base = `skills/${name}`
  const [raw, readme, changelogText] = await Promise.all([
    readRepoFile(snapshot, `${base}/SKILL.md`),
    hasReadme ? readRepoFile(snapshot, `${base}/README.md`) : Promise.resolve(null),
    needsChangelog ? readRepoFile(snapshot, `${base}/CHANGELOG.md`) : Promise.resolve(null),
  ])
  if (raw === null) return null

  const ref = snapshot.source === 'local' ? snapshot.branch : snapshot.commit
  const opts = { repo: snapshot.repository, ref, baseDir: base }
  const body = renderMarkdown(splitFrontmatter(raw).body, opts)
  const out: Rendered = {
    raw,
    html: body.html,
    toc: body.toc,
    readmeHtml: readme ? renderMarkdown(readme, opts).html : undefined,
    changelogText,
  }
  rendered.set(cacheKey, out)
  if (rendered.size > MAX_RENDERED) rendered.delete(rendered.keys().next().value!)
  return out
}

export async function getSkillDetail(event: H3Event, name: string): Promise<SkillDetail | null> {
  const { snapshot, summaries } = await getCatalog(event)
  const skill = snapshot.skills.find(s => s.name === name)
  const summary = summaries.find(s => s.name === name)
  if (!skill || !summary) return null

  const hasChangelogFile = skill.files.some(f => f.path === 'CHANGELOG.md')
  const content = await renderSkill(snapshot, name, skill.hasReadme, !skill.changelog.length && hasChangelogFile)
  if (!content) return null

  const cfg = skillsConfig()
  const repo = snapshot.repository
  const ref = snapshot.source === 'local' ? snapshot.branch : snapshot.commit
  return {
    ...summary,
    files: skill.files,
    changelog: skill.changelog.length ? skill.changelog : parseChangelog(content.changelogText),
    html: content.html,
    raw: content.raw,
    readmeHtml: content.readmeHtml,
    toc: content.toc,
    related: relatedSkills(summary, summaries, 3),
    links: {
      repository: `https://github.com/${repo}`,
      source: `https://github.com/${repo}/tree/${snapshot.branch}/${skill.path}`,
      raw: `https://raw.githubusercontent.com/${repo}/${ref}/${skill.path}/SKILL.md`,
      history: `https://github.com/${repo}/commits/${snapshot.branch}/${skill.path}`,
    },
    install: installCommands(name, repo, cfg.cliName),
    commit: snapshot.commit,
  }
}
