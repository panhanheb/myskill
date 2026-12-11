import { createDatabase, type Database } from 'db0'
import sqlite from 'db0/connectors/node-sqlite'
import { beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS, migrate } from '../../server/lib/schema'
import {
  addFavorite,
  createToken,
  deleteCategory,
  installCounts,
  listCategories,
  listFavorites,
  listFeatured,
  listInstalls,
  listTokens,
  recordInstall,
  removeFavorite,
  removeInstall,
  replaceFeatured,
  revokeToken,
  upsertCategory,
  upsertInstall,
  upsertUser,
  userForToken,
} from '../../server/lib/store'

let db: Database

beforeEach(async () => {
  db = createDatabase(sqlite({ name: ':memory:' }))
  await migrate(db)
})

describe('migrations', () => {
  it('apply once and are idempotent', async () => {
    expect(await migrate(db)).toEqual([])
    const rows = (await db.prepare('SELECT id FROM skills_migrations ORDER BY id').all()) as { id: string }[]
    expect(rows.map(r => r.id)).toEqual(MIGRATIONS.map(m => m.id))
  })

  it('seed the default categories', async () => {
    expect((await listCategories(db)).map(c => c.slug)).toEqual(expect.arrayContaining(['mobile', 'web', 'ai', 'general']))
  })
})

describe('users, favorites and installs', () => {
  it('upserts users by GitHub id (login renames are followed)', async () => {
    const a = await upsertUser(db, { githubId: 7, login: 'old', name: 'A' })
    const b = await upsertUser(db, { githubId: 7, login: 'new', name: 'A' })
    expect(b.id).toBe(a.id)
    expect(b.login).toBe('new')
  })

  it('stores favorites without duplicates', async () => {
    const u = await upsertUser(db, { githubId: 1, login: 'u' })
    await addFavorite(db, u.id, 'nuxt-development')
    await addFavorite(db, u.id, 'nuxt-development')
    expect((await listFavorites(db, u.id)).map(f => f.skill)).toEqual(['nuxt-development'])
    await removeFavorite(db, u.id, 'nuxt-development')
    expect(await listFavorites(db, u.id)).toEqual([])
  })

  it('tracks installs per agent and scope', async () => {
    const u = await upsertUser(db, { githubId: 2, login: 'v' })
    await upsertInstall(db, u.id, { skill: 's', agent: 'claude-code', scope: 'project', version: '1.0.0' })
    await upsertInstall(db, u.id, { skill: 's', agent: 'claude-code', scope: 'project', version: '1.1.0' })
    await upsertInstall(db, u.id, { skill: 's', agent: 'cursor', scope: 'global', version: '1.1.0' })
    const rows = await listInstalls(db, u.id)
    expect(rows).toHaveLength(2)
    expect(rows.find(r => r.agent === 'claude-code')?.version).toBe('1.1.0')
    await removeInstall(db, u.id, { skill: 's', agent: 'cursor', scope: 'global' })
    expect(await listInstalls(db, u.id)).toHaveLength(1)
    await removeInstall(db, u.id, { skill: 's' })
    expect(await listInstalls(db, u.id)).toHaveLength(0)
  })
})

describe('CLI tokens', () => {
  it('are shown once, stored hashed, and resolve to their user until revoked', async () => {
    const u = await upsertUser(db, { githubId: 3, login: 'w' })
    const { token, record } = await createToken(db, u.id, 'laptop')
    expect(token).toMatch(/^psk_[A-Za-z0-9]{40}$/)
    const stored = (await db.prepare('SELECT token_hash FROM skills_api_tokens').all()) as { token_hash: string }[]
    expect(stored[0]!.token_hash).not.toContain(token.slice(4))
    expect((await userForToken(db, token))?.id).toBe(u.id)
    expect(await userForToken(db, `${token.slice(0, -1)}x`)).toBeNull()
    expect((await listTokens(db, u.id))[0]!.last_used_at).not.toBeNull()

    const other = await upsertUser(db, { githubId: 4, login: 'x' })
    expect(await revokeToken(db, other.id, record.id)).toBe(false) // not theirs
    expect(await revokeToken(db, u.id, record.id)).toBe(true)
    expect(await userForToken(db, token)).toBeNull()
  })
})

describe('stats and admin data', () => {
  it('counts installs per day and in total', async () => {
    await recordInstall(db, 'a', '2026-12-10')
    await recordInstall(db, 'a', '2026-12-11')
    await recordInstall(db, 'a', '2026-12-11')
    await recordInstall(db, 'b', '2026-12-11')
    const counts = await installCounts(db)
    expect(counts.get('a')).toBe(3)
    expect(counts.get('b')).toBe(1)
  })

  it('manages categories and the featured order', async () => {
    await upsertCategory(db, { slug: 'devops', title: 'DevOps', description: '', icon: 'build', position: 5 })
    expect((await listCategories(db))[0]!.slug).toBe('devops')
    await deleteCategory(db, 'devops')
    expect((await listCategories(db)).some(c => c.slug === 'devops')).toBe(false)

    await replaceFeatured(db, ['b', 'a'])
    expect(await listFeatured(db)).toEqual(['b', 'a'])
    await replaceFeatured(db, ['c'])
    expect(await listFeatured(db)).toEqual(['c'])
  })
})
