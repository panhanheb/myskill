import type { Database } from 'db0'

/**
 * Database schema. The database stores only what GitHub can't: accounts,
 * favorites, synced installs, CLI tokens, install counters and admin data
 * (categories, featured skills, audit log). Skill files are never copied here.
 *
 * SQL is SQLite-compatible: node:sqlite locally, Cloudflare D1 or Turso
 * (libsql) in production. Tables are prefixed skills_ so they can live in the
 * portfolio's database without clashing.
 */
export const MIGRATIONS: { id: string; statements: string[] }[] = [
  {
    id: '0001_init',
    statements: [
      `CREATE TABLE IF NOT EXISTS skills_users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        github_id INTEGER NOT NULL UNIQUE,
        login TEXT NOT NULL,
        name TEXT,
        avatar_url TEXT,
        created_at TEXT NOT NULL,
        last_login_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS skills_favorites (
        user_id INTEGER NOT NULL REFERENCES skills_users(id) ON DELETE CASCADE,
        skill TEXT NOT NULL,
        created_at TEXT NOT NULL,
        PRIMARY KEY (user_id, skill)
      )`,
      `CREATE INDEX IF NOT EXISTS skills_favorites_by_skill ON skills_favorites (skill)`,
      `CREATE TABLE IF NOT EXISTS skills_installs (
        user_id INTEGER NOT NULL REFERENCES skills_users(id) ON DELETE CASCADE,
        skill TEXT NOT NULL,
        agent TEXT NOT NULL,
        scope TEXT NOT NULL CHECK (scope IN ('project', 'global')),
        version TEXT,
        installed_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (user_id, skill, agent, scope)
      )`,
      `CREATE TABLE IF NOT EXISTS skills_api_tokens (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES skills_users(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        token_hash TEXT NOT NULL UNIQUE,
        prefix TEXT NOT NULL,
        created_at TEXT NOT NULL,
        last_used_at TEXT
      )`,
      `CREATE INDEX IF NOT EXISTS skills_api_tokens_by_user ON skills_api_tokens (user_id)`,
      `CREATE TABLE IF NOT EXISTS skills_install_stats (
        skill TEXT NOT NULL,
        day TEXT NOT NULL,
        count INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (skill, day)
      )`,
      `CREATE TABLE IF NOT EXISTS skills_categories (
        slug TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        icon TEXT NOT NULL DEFAULT 'extension',
        position INTEGER NOT NULL DEFAULT 0
      )`,
      `CREATE TABLE IF NOT EXISTS skills_featured (
        skill TEXT PRIMARY KEY,
        position INTEGER NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS skills_audit_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        actor TEXT NOT NULL,
        action TEXT NOT NULL,
        target TEXT,
        detail TEXT,
        created_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS skills_audit_by_time ON skills_audit_log (created_at)`,
    ],
  },
  {
    id: '0002_seed_categories',
    statements: [
      `INSERT OR IGNORE INTO skills_categories (slug, title, description, icon, position) VALUES
        ('mobile', 'Mobile', 'Flutter, native and cross-platform app development.', 'smartphone', 10),
        ('web', 'Web', 'Frontend and full-stack web: Nuxt, Vue, APIs, SEO.', 'language', 20),
        ('ai', 'AI & ML', 'Model inference, AI tooling and machine learning engineering.', 'neurology', 30),
        ('imaging', 'Image processing', 'Image pipelines, computer vision and optimisation.', 'image', 40),
        ('design', 'Design & UI', 'Design systems, UI kits and visual conventions.', 'palette', 50),
        ('devops', 'DevOps', 'CI/CD, deployment, infrastructure and observability.', 'cloud', 60),
        ('general', 'General', 'Skills that do not fit another category.', 'extension', 99)`,
    ],
  },
]

/** Applies pending migrations once. Safe to call concurrently on every cold start. */
export async function migrate(db: Database): Promise<string[]> {
  await db.prepare(`CREATE TABLE IF NOT EXISTS skills_migrations (id TEXT PRIMARY KEY, applied_at TEXT NOT NULL)`).run()
  const rows = await db.prepare(`SELECT id FROM skills_migrations`).all() as { id: string }[]
  const done = new Set(rows.map(r => r.id))
  const applied: string[] = []
  for (const m of MIGRATIONS) {
    if (done.has(m.id)) continue
    for (const sql of m.statements) await db.prepare(sql).run()
    await db.prepare(`INSERT OR IGNORE INTO skills_migrations (id, applied_at) VALUES (?, ?)`).run(m.id, new Date().toISOString())
    applied.push(m.id)
  }
  return applied
}
