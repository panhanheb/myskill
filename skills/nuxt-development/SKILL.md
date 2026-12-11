---
name: nuxt-development
description: Build and maintain Nuxt 4 applications with Vue 3 Composition API and TypeScript, including pages, layouts, composables, server API routes (Nitro), data fetching with useFetch/useAsyncData, runtime config, SEO and deployment to Node or Cloudflare. Use when the user works in a Nuxt project, adds pages or API endpoints, fixes hydration or SSR issues, or asks how to structure, secure or deploy a Nuxt app.
license: MIT
compatibility: Nuxt 4.x, Node.js 20+.
metadata:
  title: "Nuxt Development"
  version: "1.0.0"
  author: "Nheb Panha"
  category: "web"
  tags: "nuxt, vue, typescript, nitro, ssr, cloudflare"
---

# Nuxt 4 development

## First, read the project

1. `nuxt.config.ts`: modules, `compatibilityDate`, `runtimeConfig`, `nitro.preset`, `routeRules`, `extends` (layers).
2. `package.json`: Nuxt version and package manager (lockfile tells you npm/pnpm/yarn/bun).
3. The `app/` folder (Nuxt 4 layout): `pages/`, `layouts/`, `components/`, `composables/`, `middleware/`, `plugins/`.
4. `server/`: `api/`, `routes/`, `middleware/`, `utils/`, `plugins/`.

Match existing conventions (naming, styling system, state approach) before introducing new ones.

## Directory rules (Nuxt 4)

| Folder | Purpose | Notes |
|---|---|---|
| `app/pages/` | File-based routes | `[slug].vue` dynamic, `[...path].vue` catch-all |
| `app/components/` | Auto-imported components | Nested folders prefix the name: `skills/Card.vue` → `<SkillsCard>` |
| `app/composables/` | `useXxx()` functions | Auto-imported; top-level files only |
| `app/middleware/` | Route middleware | `*.global.ts` runs on every navigation |
| `server/api/` | `/api/*` endpoints | `name.get.ts`, `name.post.ts` for methods |
| `server/utils/` | Auto-imported server helpers | Keep names unique across layers |
| `shared/` | Code for app and server | No Vue or Nitro imports |

## Data fetching

- Use `useFetch('/api/x')` or `useAsyncData(key, fn)` in components so the result is fetched on the server and **not refetched during hydration**.
- Use `$fetch` only in event handlers (clicks, form submits) and server code.
- Give `useAsyncData` a stable, unique key. Pass reactive params with `query: computed(...)` or `watch: [...]`.
- Handle `status` (`idle | pending | success | error`) and `error` explicitly in the template.

```vue
<script setup lang="ts">
const route = useRoute()
const { data, status, error, refresh } = await useFetch(`/api/orders/${route.params.id}`, {
  key: `order-${route.params.id}`,
})
</script>
```

## Server routes (Nitro)

```ts
// server/api/orders/[id].get.ts
import { z } from 'zod'

const Params = z.object({ id: z.string().regex(/^[a-z0-9-]{1,64}$/) })

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, Params.parse)
  const order = await findOrder(id)
  if (!order) throw createError({ statusCode: 404, statusMessage: 'Order not found' })
  return order
})
```

- Validate every input with `getValidatedQuery`, `getValidatedRouterParams`, `readValidatedBody`.
- Throw `createError({ statusCode, statusMessage })`; never leak stack traces or secrets in responses.
- Put secrets in `runtimeConfig` (server-only keys) and set them with `NUXT_*` env vars. Only `runtimeConfig.public` reaches the browser.
- Cache expensive reads with `defineCachedEventHandler` / `defineCachedFunction` (`maxAge`, `swr`).

## SSR and hydration

- Don't read `window`, `document` or `localStorage` during setup; use `onMounted` or `<ClientOnly>`.
- Random values, `Date.now()` and locale formatting differ between server and client: compute them once with `useState` or render them on the client.
- Use `useHead`/`useSeoMeta` for titles and meta per page; set `og:*` and canonical URLs.

## Layers

A layer is a partial Nuxt app (`nuxt.config.ts` plus `app/`, `server/`) that another app `extends`. Use one to add a whole feature (for example a blog or a registry) without editing the host app. Inside a layer, resolve its own files with `fileURLToPath(new URL('./x', import.meta.url))`, because `~` and `@` point at the host.

## Deployment

- Node: `nuxi build`, then `node .output/server/index.mjs`.
- Cloudflare Workers: `nitro.preset = 'cloudflare_module'`, bindings in `wrangler.jsonc`, deploy with `wrangler deploy`. Avoid Node-only APIs in server code (or enable `nodejs_compat`).
- Always run `nuxi typecheck` and `nuxi build` before shipping.
