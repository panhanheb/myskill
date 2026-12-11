<template>
  <div class="container-page pt-28">
    <header class="flex flex-wrap items-center gap-4">
      <SkillsAvatar :user="user" :size="48" />
      <div>
        <p class="eyebrow">Dashboard</p>
        <h1 class="mt-1 text-2xl font-semibold tracking-tight text-on-surface">Hi, {{ user?.name?.replace(/ \(dev\)$/, '') || `@${user?.login}` }}</h1>
      </div>
    </header>
    <div class="mt-8"><SkillsDashboardNav /></div>

    <section class="mt-8 grid gap-4 sm:grid-cols-3" aria-label="Summary">
      <NuxtLink v-for="tile in tiles" :key="tile.label" :to="tile.to" class="card card-hover group p-5">
        <span class="material-symbols-outlined text-[22px] text-primary" aria-hidden="true">{{ tile.icon }}</span>
        <p class="mt-3 text-3xl font-semibold tracking-tight text-on-surface">{{ tile.value }}</p>
        <p class="mt-1 text-sm text-on-surface-variant">{{ tile.label }}</p>
      </NuxtLink>
    </section>

    <div class="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section class="card p-6" aria-labelledby="recent-heading">
        <div class="flex items-center justify-between">
          <h2 id="recent-heading" class="text-base font-semibold text-on-surface">Recently updated skills</h2>
          <NuxtLink :to="{ path: '/skills', query: { sort: 'recent' } }" class="text-sm text-primary hover:underline">See all</NuxtLink>
        </div>
        <ul class="mt-4 divide-y divide-line">
          <li v-for="s in recent?.items ?? []" :key="s.name" class="flex items-center gap-4 py-3">
            <span class="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line text-primary">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">{{ skCategoryIcon(s.category) }}</span>
            </span>
            <div class="min-w-0 flex-1">
              <NuxtLink :to="`/skills/${s.name}`" class="text-sm font-medium text-on-surface hover:text-primary">{{ s.title }}</NuxtLink>
              <p class="truncate text-xs text-on-surface-variant">{{ s.latestChange?.notes?.split('\n')[0]?.replace(/^[-*]\s*/, '') || s.description }}</p>
            </div>
            <div class="text-right">
              <span class="font-mono text-xs text-on-surface">v{{ s.version }}</span>
              <p class="text-xs text-on-surface-variant">{{ now ? skFmt.ago(s.updatedAt, now) : skFmt.date(s.updatedAt) }}</p>
            </div>
          </li>
        </ul>
      </section>

      <section class="card p-6" aria-labelledby="cli-heading">
        <h2 id="cli-heading" class="text-base font-semibold text-on-surface">Connect the CLI</h2>
        <p class="mt-1.5 text-sm leading-relaxed text-on-surface-variant">
          With a token, <code class="font-mono text-xs">panha-skills</code> syncs what you install to the Installed tab, so you can see what needs updating.
        </p>

        <div v-if="newToken" class="mt-4 rounded-xl border border-primary/30 bg-primary/5 p-4" role="status">
          <p class="text-sm font-medium text-on-surface">Copy your token now. It won't be shown again.</p>
          <div class="mt-3"><SkillsCommandBox :command="`npx panha-skills login --token ${newToken}`" /></div>
        </div>

        <form class="mt-4 flex gap-2" @submit.prevent="createToken">
          <label class="sr-only" for="token-name">Token name</label>
          <input id="token-name" v-model="tokenName" class="input" maxlength="60" placeholder="e.g. Work laptop" required>
          <button type="submit" class="btn-primary shrink-0" :disabled="creating">{{ creating ? 'Creating…' : 'Create token' }}</button>
        </form>

        <ul v-if="tokens?.length" class="mt-5 divide-y divide-line rounded-xl border border-line">
          <li v-for="t in tokens" :key="t.id" class="flex items-center gap-3 px-4 py-3 text-sm">
            <div class="min-w-0 flex-1">
              <p class="font-medium text-on-surface">{{ t.name }}</p>
              <p class="font-mono text-xs text-on-surface-variant">{{ t.prefix }}… · {{ t.last_used_at ? `used ${skFmt.date(t.last_used_at)}` : 'never used' }}</p>
            </div>
            <button type="button" class="btn-secondary !px-2.5 !py-1.5 text-xs" :aria-label="`Revoke token ${t.name}`" @click="revoke(t.id)">Revoke</button>
          </li>
        </ul>
        <div class="mt-5 space-y-2 border-t border-line pt-5">
          <p class="text-xs font-semibold uppercase tracking-[0.14em] text-on-surface-variant">Quick start</p>
          <SkillsCommandBox command="npx panha-skills search" />
          <SkillsCommandBox command="npx panha-skills list --outdated" />
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { SearchResult } from '#skills-core'

definePageMeta({ layout: 'skills', middleware: 'skills-auth' })

const { user } = useSkillsAuth()
const now = useSkillsNow()
const { push } = useSkillsToast()
const { names: favoriteNames, load: loadFavorites } = useSkillsFavorites()

interface TokenRow { id: number; name: string; prefix: string; created_at: string; last_used_at: string | null }
interface InstallRow { skill: string; updateAvailable: boolean }

const headers = useRequestHeaders(['cookie'])
const [{ data: recent }, { data: installs }, { data: tokens, refresh: refreshTokens }] = await Promise.all([
  useFetch<SearchResult>('/api/registry/skills', { query: { sort: 'recent', pageSize: 6 } }),
  useFetch<InstallRow[]>('/api/registry/me/installs', { headers }),
  useFetch<TokenRow[]>('/api/registry/me/tokens', { headers }),
])
onMounted(() => loadFavorites())

const tiles = computed(() => [
  { label: 'Installed skills', value: new Set(installs.value?.map(i => i.skill)).size, icon: 'download_done', to: '/dashboard/installed' },
  { label: 'Updates available', value: new Set(installs.value?.filter(i => i.updateAvailable).map(i => i.skill)).size, icon: 'update', to: '/dashboard/installed' },
  { label: 'Favorites', value: favoriteNames.value?.length ?? 0, icon: 'star', to: '/dashboard/favorites' },
])

const tokenName = ref('')
const newToken = ref('')
const creating = ref(false)
async function createToken() {
  creating.value = true
  try {
    const res = await $fetch<{ token: string }>('/api/registry/me/tokens', { method: 'POST', body: { name: tokenName.value } })
    newToken.value = res.token
    tokenName.value = ''
    await refreshTokens()
  } catch (error) {
    push(skillsErrorMessage(error), 'error')
  } finally {
    creating.value = false
  }
}
async function revoke(id: number) {
  if (!confirm('Revoke this token? The CLI using it will stop syncing.')) return
  try {
    await $fetch(`/api/registry/me/tokens/${id}`, { method: 'DELETE' })
    push('Token revoked')
    await refreshTokens()
  } catch (error) {
    push(skillsErrorMessage(error), 'error')
  }
}

useSeoMeta({ title: 'Dashboard', robots: 'noindex' })
</script>
