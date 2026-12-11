/** Minimal semantic-version helpers (no dependency), enough for skill versions. */

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/

export interface SemVer {
  major: number
  minor: number
  patch: number
  prerelease: string[]
}

export function parseSemver(input: string): SemVer | null {
  const m = SEMVER.exec(input.trim().replace(/^v/, ''))
  if (!m) return null
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    prerelease: m[4] ? m[4].split('.') : [],
  }
}

export function isValidSemver(input: string): boolean {
  return parseSemver(input) !== null
}

/** Returns <0 when a<b, 0 when equal, >0 when a>b. Invalid versions sort lowest. */
export function compareSemver(a: string, b: string): number {
  const pa = parseSemver(a)
  const pb = parseSemver(b)
  if (!pa || !pb) return (pa ? 1 : 0) - (pb ? 1 : 0)
  for (const k of ['major', 'minor', 'patch'] as const) {
    if (pa[k] !== pb[k]) return pa[k] - pb[k]
  }
  // A release ranks above any of its prereleases.
  if (!pa.prerelease.length || !pb.prerelease.length) {
    return (pa.prerelease.length ? 0 : 1) - (pb.prerelease.length ? 0 : 1)
  }
  const len = Math.max(pa.prerelease.length, pb.prerelease.length)
  for (let i = 0; i < len; i++) {
    const x = pa.prerelease[i]
    const y = pb.prerelease[i]
    if (x === undefined) return -1
    if (y === undefined) return 1
    if (x === y) continue
    const nx = /^\d+$/.test(x)
    const ny = /^\d+$/.test(y)
    if (nx && ny) return Number(x) - Number(y)
    if (nx) return -1
    if (ny) return 1
    return x < y ? -1 : 1
  }
  return 0
}

export function isNewer(candidate: string, current: string): boolean {
  return compareSemver(candidate, current) > 0
}
