import type { SearchParams, SearchResult, SkillSort, SkillSummary } from './types'

export const MAX_PAGE_SIZE = 48
export const DEFAULT_PAGE_SIZE = 12
const SORTS: SkillSort[] = ['relevance', 'popular', 'recent', 'name']

export interface NormalizedSearch {
  q: string
  category: string
  tag: string
  sort: SkillSort
  page: number
  pageSize: number
}

export function normalizeSearchParams(p: SearchParams = {}): NormalizedSearch {
  const q = (p.q ?? '').toString().trim().slice(0, 100)
  const sort = SORTS.includes(p.sort as SkillSort) ? (p.sort as SkillSort) : q ? 'relevance' : 'popular'
  const page = Math.max(1, Math.min(1000, Math.floor(Number(p.page) || 1)))
  const pageSize = Math.max(1, Math.min(MAX_PAGE_SIZE, Math.floor(Number(p.pageSize) || DEFAULT_PAGE_SIZE)))
  return {
    q,
    category: (p.category ?? '').toString().trim().toLowerCase().slice(0, 64),
    tag: (p.tag ?? '').toString().trim().toLowerCase().slice(0, 40),
    sort: sort === 'relevance' && !q ? 'popular' : sort,
    page,
    pageSize,
  }
}

export function tokenize(q: string): string[] {
  return q.toLowerCase().split(/[\s,]+/).map(t => t.trim()).filter(Boolean).slice(0, 8)
}

/**
 * Relevance score of a skill for the query tokens. Every token must match
 * somewhere (AND semantics); returns 0 when a token matches nothing.
 */
export function scoreSkill(skill: SkillSummary, tokens: string[]): number {
  if (!tokens.length) return 1
  const name = skill.name
  const title = skill.title.toLowerCase()
  const desc = skill.description.toLowerCase()
  let total = 0
  for (const t of tokens) {
    let s = 0
    if (name === t) s += 100
    else if (name.startsWith(t)) s += 40
    else if (name.includes(t)) s += 25
    if (title.includes(t)) s += 20
    if (skill.tags.includes(t)) s += 30
    else if (skill.tags.some(tag => tag.includes(t))) s += 10
    if (skill.category === t) s += 15
    if (desc.includes(t)) s += 8
    if (skill.author.toLowerCase().includes(t)) s += 4
    if (s === 0) return 0
    total += s
  }
  return total
}

const byPopularity = (a: SkillSummary, b: SkillSummary) =>
  b.stats.installs - a.stats.installs
  || b.stats.favorites - a.stats.favorites
  || Number(b.featured) - Number(a.featured)
  || a.name.localeCompare(b.name)

const byRecent = (a: SkillSummary, b: SkillSummary) =>
  (Date.parse(b.updatedAt ?? '') || 0) - (Date.parse(a.updatedAt ?? '') || 0) || a.name.localeCompare(b.name)

export function searchSkills(all: SkillSummary[], params: SearchParams = {}): SearchResult {
  const p = normalizeSearchParams(params)
  const tokens = tokenize(p.q)

  const matched = all
    .map(skill => ({ skill, score: scoreSkill(skill, tokens) }))
    .filter(r => r.score > 0)

  // Category counts reflect the query but not the category filter, so users can switch category.
  const categoryCounts = new Map<string, number>()
  for (const { skill } of matched) categoryCounts.set(skill.category, (categoryCounts.get(skill.category) ?? 0) + 1)

  const filtered = matched.filter(({ skill }) =>
    (!p.category || skill.category === p.category) && (!p.tag || skill.tags.includes(p.tag)))

  const tagCounts = new Map<string, number>()
  for (const { skill } of filtered) for (const tag of skill.tags) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1)

  filtered.sort((a, b) => {
    switch (p.sort) {
      case 'relevance': return b.score - a.score || byPopularity(a.skill, b.skill)
      case 'recent': return byRecent(a.skill, b.skill)
      case 'name': return a.skill.name.localeCompare(b.skill.name)
      default: return byPopularity(a.skill, b.skill)
    }
  })

  const total = filtered.length
  const pages = Math.max(1, Math.ceil(total / p.pageSize))
  const page = Math.min(p.page, pages)
  const start = (page - 1) * p.pageSize

  return {
    query: p.q,
    items: filtered.slice(start, start + p.pageSize).map(r => r.skill),
    total,
    page,
    pageSize: p.pageSize,
    pages,
    facets: {
      categories: [...categoryCounts].map(([slug, count]) => ({ slug, count })).sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug)),
      tags: [...tagCounts].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag)).slice(0, 30),
    },
  }
}

/** Skills that share a category or tags with `skill`, best matches first. */
export function relatedSkills(skill: SkillSummary, all: SkillSummary[], limit = 4): SkillSummary[] {
  return all
    .filter(s => s.name !== skill.name)
    .map(s => ({
      s,
      score: (s.category === skill.category ? 3 : 0) + s.tags.filter(t => skill.tags.includes(t)).length * 2,
    }))
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score || byPopularity(a.s, b.s))
    .slice(0, limit)
    .map(r => r.s)
}
