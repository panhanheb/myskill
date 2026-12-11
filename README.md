# Nheb Panha Skills

An open registry of [Agent Skills](https://agentskills.io) for AI coding agents, with a marketplace website, a developer dashboard, an admin area and an installer CLI.

- **Website:** https://nhebpanha.cyou/skills (a feature of the Nheb Panha portfolio)
- **Install a skill:** `npx panha-skills add flutter-development` or `npx skills add panhanheb/myskill --skill flutter-development`
- **Skills:** [`skills/`](skills): flutter-development, nuxt-development, cpp-ai-development, image-processing, portfolio-development, calm-portfolio-ui

## Contents

1. [Architecture](#architecture)
2. [Repository layout](#repository-layout)
3. [Local development](#local-development)
4. [Adding the registry to the portfolio](#adding-the-registry-to-the-portfolio)
5. [Configuration](#configuration)
6. [Database](#database)
7. [GitHub integration](#github-integration)
8. [Publishing skills](#publishing-skills)
9. [Testing](#testing)
10. [Deployment](#deployment)
11. [Publishing the CLI to npm](#publishing-the-cli-to-npm)
12. [Security model](#security-model)

## Architecture

```
                  ┌────────────── GitHub: panhanheb/myskill ──────────────┐
                  │  skills/<name>/SKILL.md (+ references, CHANGELOG.md)  │
                  │  registry/skills.json  ← built by CI on every push    │
                  └───────┬───────────────────────────────┬───────────────┘
        raw files by commit│                               │ API: head commit, tree (ETag)
         + sha256 checks   │                               │ webhook on push
                  ┌────────▼────────┐            ┌─────────▼──────────────────────────┐
                  │  panha-skills   │            │  Portfolio (Nuxt 4)                │
                  │  CLI (npm)      │──telemetry─▶  extends packages/web (Nuxt layer) │
                  │  writes to each │──install──▶│  /skills /search /categories /docs │
                  │  agent's folder │   sync     │  /dashboard /admin  /api/registry/*│
                  └─────────────────┘  (token)   │  snapshot cache · SQLite / D1      │
                                                 └────────────────────────────────────┘
```

Key decisions:

- **GitHub is the source of truth for skills.** The site and the CLI read `registry/skills.json` and files straight from the repository. The database holds only what GitHub can't: users, favorites, installs, CLI tokens, install counts, categories, featured skills and the admin audit log.
- **The registry is a Nuxt layer** (`packages/web`) that the portfolio adds with `extends`. Every route, API path, component, table, CSS class and storage key is namespaced (`/skills`, `/api/registry/*`, `Skills*`, `skills_*`, `.sk-*`), so the portfolio's existing pages, design and behaviour are untouched.
- **Built on the portfolio's own design system**, not Nuxt UI: Nuxt UI v4 needs Tailwind v4, while the portfolio uses `@nuxtjs/tailwindcss` (Tailwind 3) with its own tokens (`btn-primary`, `card`, `chip`, `input`, colour variables). The registry reuses those and adds an electric-blue accent and glass surfaces scoped to `.skills-app`.
- **One validated core** (`packages/web/shared/core`) is shared by the site, the CI index builder and the CLI: SKILL.md validation, path safety, semver, search, agent folder table.

## Repository layout

```
.
├── skills/                      Skills (one folder each, Agent Skills format)
├── registry/skills.json         Generated index: versions, file list, sha256 per file
├── scripts/build-registry.ts    Validates skills and writes the index (npm run registry:build)
├── packages/
│   ├── cli/                     panha-skills (published to npm)
│   │   ├── bin/panha-skills.js  Entry point (checks Node version, runs dist/)
│   │   ├── src/commands/        add, update, remove, list, search, info, agents, login
│   │   ├── src/services/        registry, installer, github, agents, api, config
│   │   └── tests/               End-to-end tests with a fake registry (no network)
│   └── web/                     Nuxt layer added to the portfolio
│       ├── app/pages/           /skills, /skills/[slug], /search, /categories, /docs, /about,
│       │                        /dashboard (+ installed, favorites, sign-in), /admin
│       ├── app/components/skills/  UI components (Skills* prefix), admin/ tabs
│       ├── server/api/registry/ Public, user, admin, auth, telemetry and webhook endpoints
│       ├── server/lib/          GitHub client, snapshot, markdown, store, schema, auth, publish
│       ├── server/middleware/   Rate limits, security headers, same-origin check
│       ├── shared/core/         Validation, paths, semver, search, agents (shared with the CLI)
│       ├── .playground/         Stand-in for the portfolio, for developing the layer
│       └── tests/               Core and server tests
└── .github/workflows/           CI, registry index build, npm release
```

## Local development

Requirements: Node.js 22.13+ (the site uses `node:sqlite`; the CLI itself runs on Node 20+).

```bash
npm install
cp packages/web/.playground/.env.example packages/web/.playground/.env
npm run dev                 # http://localhost:3000/skills
```

The playground reads skills from this checkout (`NUXT_SKILLS_SOURCE=local`), so edits to `skills/` show up after a refresh. With `NUXT_SKILLS_DEV_LOGIN=<your-github-login>` in `.env`, the sign-in page offers a development login, and that login is an admin if it is also in `NUXT_SKILLS_ADMIN_LOGINS`. The development login exists only in `nuxi dev`; production builds return 404 for it.

Run the CLI from source:

```bash
npm run cli -- search nuxt
npm run cli -- add nuxt-development -a claude-code -p --dry-run
```

## Adding the registry to the portfolio

1. Make this layer available to the portfolio, either as a git layer or a local path:

   ```ts
   // portfolio/nuxt.config.ts
   export default defineNuxtConfig({
     extends: [
       ['github:panhanheb/myskill/packages/web', { install: true }],
       // or, with both repositories side by side: '../myskill/packages/web'
     ],
   })
   ```

2. Keep the portfolio's existing `@nuxtjs/tailwindcss` setup. If its `main.css` already contains the `@tailwind` directives and is listed in `css`, add `tailwindcss: { cssPath: false }` so Tailwind isn't emitted twice.
3. Add a link to `/skills` in the portfolio's navigation. Nothing else in the portfolio changes: the layer only adds new routes and `/api/registry/*`.
4. Set the production environment variables below, at least `NUXT_APP_SECRET`.

The playground (`packages/web/.playground`) reproduces the portfolio's setup from the calm-portfolio-ui skill and extends the layer exactly this way.

## Configuration

All settings are environment variables (Nuxt runtime config). Server-only values never reach the browser.

| Variable | Default | Purpose |
| --- | --- | --- |
| `NUXT_APP_SECRET` | none (required in production) | Seals session cookies. `openssl rand -base64 32`. |
| `NUXT_OAUTH_GITHUB_CLIENT_ID` / `_SECRET` | none | GitHub OAuth App for sign-in. Callback: `https://<site>/api/registry/auth/github`. No scopes are requested. |
| `NUXT_SKILLS_ADMIN_LOGINS` | none | Comma-separated GitHub logins allowed into `/admin`. |
| `NUXT_SKILLS_SOURCE` | `github` | `github`, or `local` to read a checkout. |
| `NUXT_SKILLS_LOCAL_DIR` | none | Repository root for the `local` source. |
| `NUXT_SKILLS_GITHUB_TOKEN` | none | Optional read-only token: API limit 60 → 5,000 requests/hour. |
| `NUXT_SKILLS_GITHUB_WRITE_TOKEN` | none | Enables publishing from `/admin`. Fine-grained token on this repo with Contents and Pull requests: read and write. |
| `NUXT_SKILLS_WEBHOOK_SECRET` | none | Secret of the GitHub push webhook (refreshes the site within seconds). |
| `NUXT_SKILLS_CACHE_TTL` | `600` | Seconds before the snapshot is refreshed in the background. |
| `NUXT_SKILLS_TRUST_PROXY` | `none` | Client IP source for rate limits: `none`, `cloudflare` or `x-forwarded-for`. |
| `NUXT_PUBLIC_SKILLS_REPO` | `panhanheb/myskill` | Skills repository (owner/name). |
| `NUXT_PUBLIC_SKILLS_BRANCH` | `main` | Branch to serve. |
| `NUXT_PUBLIC_SKILLS_SITE_URL` | `https://nhebpanha.cyou` | Canonical URLs. |

## Database

Used only for data that must persist and isn't in GitHub. Accessed through Nitro's database layer (db0) with SQLite SQL: `node:sqlite` by default (`.data/skills.sqlite`), Cloudflare D1 or libSQL/Turso in production. Migrations run automatically on first use and are recorded in `skills_migrations`.

| Table | Contents |
| --- | --- |
| `skills_users` | GitHub id, login, name, avatar. Admin rights are not stored: they come from `NUXT_SKILLS_ADMIN_LOGINS` on each request. |
| `skills_favorites` | (user, skill) |
| `skills_installs` | (user, skill, agent, scope) and version, synced by the CLI when logged in |
| `skills_api_tokens` | CLI tokens: SHA-256 hash and display prefix only, last used time |
| `skills_install_stats` | Anonymous install count per skill per day |
| `skills_categories` | Category titles, descriptions, icons and order (seeded) |
| `skills_featured` | Featured skills in order |
| `skills_audit_log` | Every admin action: who, what, target, details |

## GitHub integration

- **Snapshot.** The server keeps one snapshot of the registry: the head commit (conditional request; a 304 costs nothing), `registry/skills.json` and the git tree. It is cached in memory and in Nitro storage and refreshed in the background after `NUXT_SKILLS_CACHE_TTL` (stale-while-revalidate), so visitors never wait on GitHub.
- **New skills are detected automatically.** Any `skills/*/SKILL.md` whose blob SHA differs from the index is parsed and validated live, so a pushed skill appears immediately; CI then adds it to the index.
- **Rate limits.** ETags on API calls, raw files cached forever by commit SHA, retries with backoff for 5xx, and a fail-fast `RateLimitError` that keeps serving the last good snapshot until the limit resets. The admin overview shows the remaining quota.
- **Webhook.** Add a webhook on the repository: payload URL `https://<site>/api/registry/webhooks/github`, content type JSON, secret = `NUXT_SKILLS_WEBHOOK_SECRET`, event "push". Signatures are verified with HMAC-SHA256.
- **Tokens stay on the server.** GitHub tokens live only in server runtime config; the browser and the CLI never see them.

## Publishing skills

1. Add `skills/<name>/SKILL.md` (the folder name must equal `name`). See `/docs#skill-format` for every field.
2. `npm run registry:validate` checks every skill. `npm run registry:build` regenerates `registry/skills.json`; CI does this on `main` automatically.
3. Raise `metadata.version` and add a `CHANGELOG.md` entry for each release.

Admins can do the same from `/admin`: live validation, version bump, changelog notes, then a direct commit or a pull request (requires `NUXT_SKILLS_GITHUB_WRITE_TOKEN`). Removing a skill and managing categories and featured skills also happen there.

## Testing

```bash
npm test            # 100 tests: core, server libraries, CLI end to end
npm run typecheck   # tests and scripts, the CLI, and the Nuxt layer (vue-tsc)
npm run registry:validate
```

The CLI tests run the real commands against a fake registry in temporary folders. They cover checksum tampering, unsafe paths, name spoofing, overwrite protection, updates, removal, the GitHub-only token rule and telemetry opt-out. The server tests use an in-memory SQLite database and a fake GitHub API.

## Deployment

### Node server (any VPS or container)

```bash
npm ci && npm run build          # builds the CLI and the site
node packages/web/.playground/.output/server/index.mjs
```

In the real portfolio, build the portfolio itself (`nuxi build`) after adding the layer. Keep `.data/` on a persistent volume (SQLite), or use a hosted SQLite-compatible database such as Turso:

```ts
// portfolio/nuxt.config.ts
nitro: {
  database: { skills: { connector: 'libsql', options: { url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN } } },
}
```

### Cloudflare (Pages or Workers)

```ts
// portfolio/nuxt.config.ts
nitro: {
  preset: 'cloudflare-module',
  database: { skills: { connector: 'cloudflare-d1', options: { bindingName: 'SKILLS_DB' } } },
  storage: {
    'skills': { driver: 'cloudflare-kv-binding', binding: 'SKILLS_KV' },            // snapshot cache
    'skills-ratelimit': { driver: 'cloudflare-kv-binding', binding: 'SKILLS_KV' },  // rate limits
  },
}
```

Create the D1 database and KV namespace, bind them as `SKILLS_DB` and `SKILLS_KV`, set the secrets above, and set `NUXT_SKILLS_TRUST_PROXY=cloudflare`.

### Checklist

- [ ] `NUXT_APP_SECRET`, OAuth app and `NUXT_SKILLS_ADMIN_LOGINS` set
- [ ] Repository is public (the CLI and the site read raw files anonymously)
- [ ] Optional: read token, write token (admin publishing), push webhook
- [ ] `NUXT_SKILLS_TRUST_PROXY` matches your proxy

## Publishing the CLI to npm

Releases are published by [`.github/workflows/publish-cli.yml`](.github/workflows/publish-cli.yml) with npm provenance:

1. Add an `NPM_TOKEN` secret (an npm automation token) to the GitHub repository, or configure npm trusted publishing for this workflow.
2. Bump `packages/cli/package.json` `version`, commit, then tag and push: `git tag cli-v1.0.1 && git push origin cli-v1.0.1`.
3. The workflow typechecks, tests, builds and runs `npm publish --provenance --access public` from `packages/cli`.

Manual alternative: `cd packages/cli && npm publish --access public` (runs typecheck and build first via `prepublishOnly`).

## Security model

- Skills are instructions, not programs: neither the site nor the CLI ever executes skill content.
- Frontmatter is parsed with a strict YAML schema (no custom tags, unique keys, bounded aliases); hidden Unicode direction characters are rejected; risky patterns (pipe-to-shell, destructive commands, prompt-injection phrases) are flagged.
- Every path is checked against traversal and reserved names; the CLI verifies SHA-256 for each file and never follows symlinks.
- Rendered Markdown never contains raw HTML; links are rewritten to GitHub and hardened.
- Admin endpoints require a GitHub session whose login is in `NUXT_SKILLS_ADMIN_LOGINS`; CLI tokens never grant admin. Every admin action is audited.
- Per-IP rate limits on every API area, a same-origin check on cookie-authenticated writes, `SameSite=Lax` sealed cookies, `X-Frame-Options: DENY` on dashboard and admin pages.
- Report vulnerabilities privately through GitHub security advisories.

## License

[MIT](LICENSE) © Nheb Panha
