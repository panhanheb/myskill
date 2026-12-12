import { COMPATIBILITY_MAX, DESCRIPTION_MAX, SKILL_MD_RECOMMENDED_LINES } from './constants'
import { parseFrontmatter } from './frontmatter'
import { skillNameProblem } from './paths'
import { isValidSemver } from './semver'
import type { SkillFrontmatter, ValidationIssue, ValidationResult } from './types'

/** Fields defined by the Agent Skills specification. */
const SPEC_FIELDS = new Set(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools'])

/** Fields some agents add (e.g. Claude Code). Allowed without a warning. */
const KNOWN_AGENT_FIELDS = new Set([
  'version', 'model', 'argument-hint', 'disable-model-invocation', 'user-invocable', 'when_to_use', 'context', 'agent', 'hooks',
])

/** Metadata keys the registry understands. */
const KNOWN_METADATA = new Set(['version', 'author', 'category', 'tags', 'title', 'homepage', 'internal'])

/**
 * Content patterns that deserve a human look. They never block publishing on
 * their own: they are surfaced to the admin and shown in validation output.
 */
const SUSPICIOUS: { re: RegExp; code: string; message: string }[] = [
  { re: /\b(?:curl|wget)\b[^\n|]*\|\s*(?:sudo\s+)?(?:ba|z)?sh\b/i, code: 'pipe-to-shell', message: 'Pipes a download straight into a shell. Review this before following it.' },
  { re: /\b(?:iwr|invoke-webrequest|irm|invoke-restmethod)\b[^\n|]*\|\s*iex\b/i, code: 'pipe-to-shell', message: 'Pipes a download into Invoke-Expression. Review this before following it.' },
  { re: /\brm\s+-[a-z]*r[a-z]*f?[a-z]*\s+(?:\/|~|\$HOME)(?:\s|$)/i, code: 'destructive-command', message: 'Contains a recursive delete of a root or home directory.' },
  { re: /ignore (?:all |any )?(?:previous|prior|above) instructions/i, code: 'prompt-injection', message: 'Contains a phrase commonly used for prompt injection.' },
  { re: /[A-Za-z0-9+/]{240,}={0,2}/, code: 'encoded-blob', message: 'Contains a long base64-like blob. Hidden payloads should not live in SKILL.md.' },
]

/** Trojan Source: bidirectional control characters can make text display differently from what the agent reads. */
const BIDI = /[‪-‮⁦-⁩]/

function lineOf(text: string, index: number, offset: number): number {
  return text.slice(0, index).split('\n').length + offset - 1
}

export interface ValidateOptions {
  /** Directory the SKILL.md lives in. The spec requires `name` to match it. */
  dirName?: string
}

/**
 * Validates a SKILL.md against the Agent Skills specification plus the
 * registry's own rules (semver versions, safe content).
 */
export function validateSkillMd(source: string, options: ValidateOptions = {}): ValidationResult {
  const errors: ValidationIssue[] = []
  const warnings: ValidationIssue[] = []
  const err = (code: string, message: string, field?: string, line?: number) => errors.push({ severity: 'error', code, message, field, line })
  const warn = (code: string, message: string, field?: string, line?: number) => warnings.push({ severity: 'warning', code, message, field, line })

  if (typeof source !== 'string' || !source.trim()) {
    err('empty', 'SKILL.md is empty.')
    return { valid: false, errors, warnings }
  }

  const parsed = parseFrontmatter(source)
  if (!parsed.data) {
    err('frontmatter', parsed.error?.message ?? 'Missing frontmatter.', undefined, parsed.error?.line)
    return { valid: false, errors, warnings }
  }
  const fm = parsed.data

  // name
  if (typeof fm.name !== 'string') {
    err('name-missing', '`name` is required and must be a string.', 'name')
  } else {
    const problem = skillNameProblem(fm.name)
    if (problem) err('name-invalid', problem, 'name')
    if (options.dirName && fm.name !== options.dirName) {
      err('name-mismatch', `\`name\` is "${fm.name}" but the folder is "${options.dirName}". They must match.`, 'name')
    }
  }

  // description
  if (typeof fm.description !== 'string' || !fm.description.trim()) {
    err('description-missing', '`description` is required: say what the skill does and when to use it.', 'description')
  } else {
    if (fm.description.length > DESCRIPTION_MAX) err('description-too-long', `\`description\` is longer than ${DESCRIPTION_MAX} characters.`, 'description')
    if (fm.description.trim().length < 40) warn('description-short', 'The description is very short. Agents pick skills by description, so say what it does and when to use it.', 'description')
  }

  // optional fields
  if (fm.license !== undefined && typeof fm.license !== 'string') err('license-type', '`license` must be a string.', 'license')
  if (fm.compatibility !== undefined) {
    if (typeof fm.compatibility !== 'string' || !fm.compatibility.trim()) err('compatibility-type', '`compatibility` must be a non-empty string.', 'compatibility')
    else if (fm.compatibility.length > COMPATIBILITY_MAX) err('compatibility-too-long', `\`compatibility\` is longer than ${COMPATIBILITY_MAX} characters.`, 'compatibility')
  }
  if (fm['allowed-tools'] !== undefined && typeof fm['allowed-tools'] !== 'string') {
    err('allowed-tools-type', '`allowed-tools` must be a space-separated string.', 'allowed-tools')
  }

  // metadata: map of string -> string
  if (fm.metadata !== undefined) {
    if (typeof fm.metadata !== 'object' || fm.metadata === null || Array.isArray(fm.metadata)) {
      err('metadata-type', '`metadata` must be a mapping of string keys to string values.', 'metadata')
    } else {
      for (const [key, value] of Object.entries(fm.metadata as Record<string, unknown>)) {
        if (typeof value === 'number' || typeof value === 'boolean') {
          warn('metadata-not-string', `metadata.${key} should be a string; quote it (e.g. "${String(value)}").`, `metadata.${key}`)
        } else if (typeof value !== 'string') {
          err('metadata-value', `metadata.${key} must be a string.`, `metadata.${key}`)
        }
        if (!KNOWN_METADATA.has(key)) warn('metadata-unknown', `metadata.${key} is not used by the registry.`, `metadata.${key}`)
      }
      const meta = fm.metadata as Record<string, unknown>
      if (meta.version !== undefined && !isValidSemver(String(meta.version))) {
        err('version-invalid', `metadata.version "${String(meta.version)}" is not a semantic version like 1.2.0.`, 'metadata.version')
      }
      if (meta.version === undefined) warn('version-missing', 'Add metadata.version (e.g. "1.0.0") so users can update.', 'metadata.version')
      if (meta.author === undefined) warn('author-missing', 'Add metadata.author.', 'metadata.author')
      if (meta.category === undefined) warn('category-missing', 'Add metadata.category so the skill is listed under a category.', 'metadata.category')
      else if (typeof meta.category === 'string' && skillNameProblem(meta.category)) {
        err('category-invalid', 'metadata.category must be a lowercase slug such as "mobile" or "web".', 'metadata.category')
      }
    }
  } else {
    warn('metadata-missing', 'Add a metadata block with version, author and category.', 'metadata')
  }

  // Registry keys (title, version, author...) written at the top level instead
  // of under metadata are ignored by the registry and by spec-strict agents such
  // as Mistral Vibe, so name the fix rather than just calling them unknown.
  const metaKeys = fm.metadata && typeof fm.metadata === 'object' && !Array.isArray(fm.metadata)
    ? new Set(Object.keys(fm.metadata))
    : new Set<string>()
  for (const key of Object.keys(fm)) {
    if (SPEC_FIELDS.has(key)) continue
    if (KNOWN_METADATA.has(key) && !metaKeys.has(key)) {
      warn('field-misplaced', `\`${key}\` belongs under \`metadata:\` as metadata.${key} (a quoted string). At the top level the registry and most agents ignore it.`, key)
    } else if (!KNOWN_AGENT_FIELDS.has(key)) {
      warn('field-unknown', `\`${key}\` is not part of the Agent Skills specification; some agents may ignore it.`, key)
    }
  }

  // body
  const body = parsed.body
  if (!body.trim()) err('body-empty', 'SKILL.md has no instructions after the frontmatter.')
  const lines = source.split(/\r?\n/).length
  if (lines > SKILL_MD_RECOMMENDED_LINES) {
    warn('too-long', `SKILL.md has ${lines} lines. The spec recommends under ${SKILL_MD_RECOMMENDED_LINES}; move detail into references/.`)
  }

  // content safety
  const bidi = BIDI.exec(source)
  if (bidi) err('bidi-control', 'Contains hidden bidirectional control characters (possible "Trojan Source" attack).', undefined, lineOf(source, bidi.index, 1))
  const bom = source.indexOf('﻿', 1)
  if (bom > 0) warn('hidden-character', 'Contains an invisible U+FEFF character.', undefined, lineOf(source, bom, 1))
  for (const rule of SUSPICIOUS) {
    const m = rule.re.exec(body)
    if (m) warn(rule.code, rule.message, undefined, lineOf(body, m.index, parsed.bodyLine))
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    frontmatter: errors.length === 0 ? (fm as SkillFrontmatter) : undefined,
    body,
  }
}
