/** Formatting helpers for the registry UI (auto-imported as `skFmt`). */
export const skFmt = {
  /** 1234 -> "1.2k" */
  count(n: number): string {
    if (n < 1000) return String(n)
    if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0).replace(/\.0$/, '')}k`
    return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  },

  /** "Dec 11, 2026" (fixed locale and UTC so server and client render the same text). */
  date(iso?: string | null): string {
    if (!iso) return '-'
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return '-'
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
  },

  /** "3 days ago"; pass `now` from a client-only ref to avoid hydration mismatches. */
  ago(iso: string | null | undefined, now: number): string {
    if (!iso) return 'never'
    const s = Math.round((now - new Date(iso).getTime()) / 1000)
    if (Number.isNaN(s)) return '-'
    const units: [number, string][] = [[60, 'second'], [60, 'minute'], [24, 'hour'], [30, 'day'], [12, 'month'], [Infinity, 'year']]
    let value = Math.max(0, s)
    for (const [size, unit] of units) {
      if (value < size) return value <= 1 && unit === 'second' ? 'just now' : `${value} ${unit}${value === 1 ? '' : 's'} ago`
      value = Math.floor(value / size)
    }
    return skFmt.date(iso)
  },

  bytes(n: number): string {
    if (n < 1024) return `${n} B`
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
    return `${(n / 1024 / 1024).toFixed(1)} MB`
  },
}

/** Material Symbols name for a category slug (categories from the API carry their own icon). */
export function skCategoryIcon(slug: string): string {
  const map: Record<string, string> = {
    mobile: 'smartphone', web: 'language', ai: 'neurology', imaging: 'image', design: 'palette',
    devops: 'cloud', data: 'database', security: 'shield', testing: 'fact_check', general: 'extension',
  }
  return map[slug] ?? 'extension'
}
