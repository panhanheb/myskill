import { describe, expect, it } from 'vitest'
import {
  compareSemver,
  gitBlobSha,
  isAllowedSkillFile,
  isSafeRelativePath,
  isValidRef,
  isValidRepo,
  isValidSkillName,
  parseChangelog,
  parseRegistryIndex,
  prependChangelogEntry,
  relatedSkills,
  searchSkills,
  sha256Hex,
  timingSafeEqual,
  titleize,
  toSummary,
  type RegistrySkill,
  type SkillSummary,
} from '../../shared/core/index'

describe('paths', () => {
  it.each(['SKILL.md', 'references/a.md', 'scripts/run.py', 'a/b/c.json'])('accepts %s', (p) => {
    expect(isSafeRelativePath(p)).toBe(true)
  })
  it.each([
    '../x', 'a/../../x', '/etc/passwd', 'C:/x', 'C:\\x', 'a\\b', 'a//b', './a', 'a/./b', '', 'a/con.txt', 'a/NUL', 'a/b ', 'a/.', 'x\u0000y',
  ])('rejects %j', (p) => {
    expect(isSafeRelativePath(p)).toBe(false)
  })
  it('limits file types', () => {
    expect(isAllowedSkillFile('references/guide.md')).toBe(true)
    expect(isAllowedSkillFile('bin/tool.exe')).toBe(false)
    expect(isAllowedSkillFile('lib/native.dll')).toBe(false)
  })
  it('validates repos, refs and names', () => {
    expect(isValidRepo('panhanheb/myskill')).toBe(true)
    expect(isValidRepo('a/b/c')).toBe(false)
    expect(isValidRepo('../b')).toBe(false)
    expect(isValidRef('main')).toBe(true)
    expect(isValidRef('v1.2.0')).toBe(true)
    expect(isValidRef('a..b')).toBe(false)
    expect(isValidRef('-rf')).toBe(false)
    expect(isValidSkillName('nuxt-development')).toBe(true)
    expect(isValidSkillName('Nuxt')).toBe(false)
  })
})

describe('semver', () => {
  it('orders versions, releases above prereleases', () => {
    expect(compareSemver('1.10.0', '1.9.9')).toBeGreaterThan(0)
    expect(compareSemver('1.0.0', '1.0.0-rc.1')).toBeGreaterThan(0)
    expect(compareSemver('1.0.0-rc.2', '1.0.0-rc.10')).toBeLessThan(0)
    expect(compareSemver('2.0.0', '2.0.0')).toBe(0)
    expect(compareSemver('garbage', '0.0.1')).toBeLessThan(0)
  })
})

describe('hashing', () => {
  it('matches known sha256 and git blob ids', async () => {
    expect(await sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
    // `printf 'hello\n' | git hash-object --stdin`
    expect(await gitBlobSha('hello\n')).toBe('ce013625030ba8dba906f756967f9e9ca394464a')
  })
  it('compares secrets in constant time', () => {
    expect(timingSafeEqual('abc', 'abc')).toBe(true)
    expect(timingSafeEqual('abc', 'abd')).toBe(false)
    expect(timingSafeEqual('abc', 'abcd')).toBe(false)
  })
})

describe('changelog', () => {
  const log = '# Changelog\n\n## [1.1.0] - 2026-12-01\n\n- Added things\n\n## 1.0.0 - 2026-11-01\n\n- First\n'
  it('parses Keep a Changelog headings', () => {
    const entries = parseChangelog(log)
    expect(entries.map(e => e.version)).toEqual(['1.1.0', '1.0.0'])
    expect(entries[0]!.date).toBe('2026-12-01')
    expect(entries[0]!.notes).toContain('Added things')
  })
  it('prepends a new entry above the old ones', () => {
    const next = prependChangelogEntry(log, { version: '1.2.0', date: '2026-12-11', notes: '- New' })
    expect(parseChangelog(next).map(e => e.version)).toEqual(['1.2.0', '1.1.0', '1.0.0'])
  })
})

const skill = (name: string, over: Partial<RegistrySkill> = {}): RegistrySkill => ({
  name,
  title: titleize(name),
  description: `${name} description`,
  version: '1.0.0',
  author: 'A',
  category: 'web',
  tags: [],
  path: `skills/${name}`,
  files: [{ path: 'SKILL.md', size: 10, sha256: 'a'.repeat(64) }],
  changelog: [],
  ...over,
} as RegistrySkill)

describe('registry index', () => {
  it('keeps valid skills and reports bad ones', () => {
    const { index, problems } = parseRegistryIndex({
      schemaVersion: 1,
      repository: 'o/r',
      branch: 'main',
      generatedAt: '2026-12-11T00:00:00Z',
      sourceCommit: null,
      skills: [
        skill('good-one'),
        skill('../evil'),
        skill('bad-file', { files: [{ path: '../../.bashrc', size: 1, sha256: 'a'.repeat(64) }] }),
        skill('bad-hash', { files: [{ path: 'SKILL.md', size: 1, sha256: 'xyz' }] }),
      ],
    })
    expect(index.skills.map(s => s.name)).toEqual(['good-one'])
    expect(problems.length).toBeGreaterThanOrEqual(3)
  })
  it('rejects an unknown schema version', () => {
    expect(() => parseRegistryIndex({ schemaVersion: 99, skills: [] })).toThrow()
  })
  it('titleizes with acronyms', () => {
    expect(titleize('cpp-ai-development')).toBe('C++ AI Development')
  })
})

describe('search', () => {
  const all: SkillSummary[] = [
    toSummary(skill('flutter-development', { category: 'mobile', tags: ['flutter', 'dart'], description: 'Build Flutter apps' }), { stats: { installs: 5, favorites: 0 } }),
    toSummary(skill('nuxt-development', { tags: ['nuxt', 'vue'], description: 'Build Nuxt apps' }), { stats: { installs: 50, favorites: 2 } }),
    toSummary(skill('portfolio-development', { tags: ['nuxt', 'portfolio'], description: 'Portfolio sites' }), { stats: { installs: 1, favorites: 0 } }),
  ]
  it('ranks name matches first and requires every term', () => {
    const r = searchSkills(all, { q: 'nuxt' })
    expect(r.items[0]!.name).toBe('nuxt-development')
    expect(r.total).toBe(2)
    expect(searchSkills(all, { q: 'nuxt flutter' }).total).toBe(0)
  })
  it('filters by category and tag, and counts facets without the category filter', () => {
    const r = searchSkills(all, { category: 'mobile' })
    expect(r.items.map(s => s.name)).toEqual(['flutter-development'])
    expect(r.facets.categories.find(c => c.slug === 'web')?.count).toBe(2)
    expect(searchSkills(all, { tag: 'portfolio' }).total).toBe(1)
  })
  it('sorts by popularity and clamps page size', () => {
    expect(searchSkills(all, { sort: 'popular' }).items[0]!.name).toBe('nuxt-development')
    expect(searchSkills(all, { pageSize: 10_000 }).pageSize).toBe(48)
  })
  it('suggests related skills by shared tags and category', () => {
    expect(relatedSkills(all[1]!, all).map(s => s.name)[0]).toBe('portfolio-development')
  })
})
