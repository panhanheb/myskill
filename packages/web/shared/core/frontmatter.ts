import { isMap, parseDocument, type Document } from 'yaml'
import { FRONTMATTER_MAX_BYTES } from './constants'

export interface SplitSkillMd {
  /** YAML text between the --- fences, or null when there is no frontmatter block. */
  yaml: string | null
  body: string
  /** 1-based line number where the body starts in the original file. */
  bodyLine: number
}

export interface ParsedFrontmatter {
  data: Record<string, unknown> | null
  body: string
  bodyLine: number
  error?: { message: string; line?: number }
}

/** Normalizes BOM and CRLF so offsets and hashes of the *parsed* text are stable. */
export function normalizeNewlines(source: string): string {
  return source.replace(/^﻿/, '').replace(/\r\n?/g, '\n')
}

/**
 * Splits a SKILL.md into its frontmatter and body. The frontmatter must be the
 * very first thing in the file, fenced by lines containing only "---".
 */
export function splitFrontmatter(source: string): SplitSkillMd {
  const text = normalizeNewlines(source)
  if (!text.startsWith('---\n') && text !== '---') return { yaml: null, body: text, bodyLine: 1 }
  const lines = text.split('\n')
  for (let i = 1; i < lines.length; i++) {
    if (lines[i] === '---' || lines[i] === '...') {
      return {
        yaml: lines.slice(1, i).join('\n'),
        body: lines.slice(i + 1).join('\n').replace(/^\n+/, ''),
        bodyLine: i + 2,
      }
    }
  }
  return { yaml: null, body: text, bodyLine: 1 }
}

function parseYaml(yaml: string): Document.Parsed {
  return parseDocument(yaml, {
    schema: 'core', // no custom JS types
    uniqueKeys: true,
    prettyErrors: false,
    strict: true,
  })
}

/** Parses frontmatter into a plain object. Never throws. */
export function parseFrontmatter(source: string): ParsedFrontmatter {
  const { yaml, body, bodyLine } = splitFrontmatter(source)
  if (yaml === null) {
    return { data: null, body, bodyLine, error: { message: 'SKILL.md must start with a YAML frontmatter block fenced by "---" lines.', line: 1 } }
  }
  if (new TextEncoder().encode(yaml).byteLength > FRONTMATTER_MAX_BYTES) {
    return { data: null, body, bodyLine, error: { message: `Frontmatter is larger than ${FRONTMATTER_MAX_BYTES / 1024} KiB.`, line: 1 } }
  }
  const doc = parseYaml(yaml)
  if (doc.errors.length) {
    const err = doc.errors[0]!
    const line = err.linePos?.[0]?.line
    return { data: null, body, bodyLine, error: { message: `Invalid YAML: ${err.message.split('\n')[0]}`, line: line ? line + 1 : undefined } }
  }
  // yaml reports unknown tags (e.g. !!js/function) as warnings and keeps the raw
  // string; a skill has no reason to use custom tags, so treat them as errors.
  if (doc.warnings.length) {
    const warning = doc.warnings[0]!
    const line = warning.linePos?.[0]?.line
    return { data: null, body, bodyLine, error: { message: `Invalid YAML: ${warning.message.split('\n')[0]}`, line: line ? line + 1 : undefined } }
  }
  if (!isMap(doc.contents)) {
    return { data: null, body, bodyLine, error: { message: 'Frontmatter must be a YAML mapping (key: value pairs).', line: 2 } }
  }
  try {
    // maxAliasCount guards against "billion laughs" alias expansion; yaml throws when it is exceeded.
    const data = doc.toJS({ maxAliasCount: 20 }) as Record<string, unknown>
    return { data, body, bodyLine }
  } catch (error) {
    return { data: null, body, bodyLine, error: { message: `Invalid YAML: ${(error as Error).message}`, line: 1 } }
  }
}

/**
 * Edits frontmatter while keeping the author's formatting and comments, then
 * returns the full SKILL.md. Used by the admin "publish new version" flow.
 */
export function updateFrontmatter(source: string, edit: (doc: Document.Parsed) => void): string {
  const { yaml, body } = splitFrontmatter(source)
  if (yaml === null) throw new Error('SKILL.md has no frontmatter to update.')
  const doc = parseYaml(yaml)
  if (doc.errors.length) throw new Error(`Invalid YAML: ${doc.errors[0]!.message}`)
  edit(doc)
  const out = doc.toString({ lineWidth: 0 }).replace(/\n+$/, '')
  return `---\n${out}\n---\n\n${body.replace(/^\n+/, '')}`
}

/** Sets metadata.version in a SKILL.md. */
export function setSkillVersion(source: string, version: string): string {
  return updateFrontmatter(source, (doc) => {
    doc.setIn(['metadata', 'version'], version)
  })
}
