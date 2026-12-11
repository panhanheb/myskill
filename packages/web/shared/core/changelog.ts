import { normalizeNewlines } from './frontmatter'
import { compareSemver, isValidSemver } from './semver'
import type { ChangelogEntry } from './types'

/**
 * Matches release headings in a skill's CHANGELOG.md, in the common
 * "Keep a Changelog" styles:
 *   ## [1.2.0] - 2026-11-02
 *   ## 1.2.0 (2026-11-02)
 *   ## v1.2.0
 */
const HEADING = /^##\s+\[?v?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\]?(?:\s*(?:-|–|—|\()\s*(\d{4}-\d{2}-\d{2})\)?)?\s*$/

export function parseChangelog(source: string | null | undefined): ChangelogEntry[] {
  if (!source) return []
  const entries: ChangelogEntry[] = []
  let current: ChangelogEntry | null = null
  const notes: string[] = []
  const flush = () => {
    if (current) {
      current.notes = notes.join('\n').trim()
      entries.push(current)
    }
    notes.length = 0
  }
  for (const line of normalizeNewlines(source).split('\n')) {
    const m = HEADING.exec(line)
    if (m) {
      flush()
      current = { version: m[1]!, date: m[2], notes: '' }
    } else if (current) {
      notes.push(line)
    }
  }
  flush()
  return entries.sort((a, b) => compareSemver(b.version, a.version))
}

/** Adds a release at the top of a CHANGELOG.md, creating the file if needed. */
export function prependChangelogEntry(existing: string | null | undefined, entry: ChangelogEntry): string {
  if (!isValidSemver(entry.version)) throw new Error(`"${entry.version}" is not a semantic version.`)
  const block = `## [${entry.version}]${entry.date ? ` - ${entry.date}` : ''}\n\n${entry.notes.trim()}\n`
  const text = existing ? normalizeNewlines(existing) : ''
  if (!text.trim()) return `# Changelog\n\nAll notable changes to this skill are documented here.\n\n${block}`
  const first = text.search(/^##\s/m)
  if (first === -1) return `${text.replace(/\n*$/, '\n\n')}${block}`
  return `${text.slice(0, first)}${block}\n${text.slice(first)}`
}
