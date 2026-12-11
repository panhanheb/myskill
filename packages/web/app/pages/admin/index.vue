<template>
  <div class="container-page pt-28">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">Admin</p>
        <h1 class="mt-1 text-2xl font-semibold tracking-tight text-on-surface">Registry management</h1>
      </div>
      <button type="button" class="btn-secondary" :disabled="refreshing" @click="refreshRegistry">
        <span class="material-symbols-outlined text-[18px]" :class="{ 'animate-spin': refreshing }" aria-hidden="true">sync</span>
        {{ refreshing ? 'Refreshing…' : 'Refresh from GitHub' }}
      </button>
    </div>

    <nav class="mt-8 flex gap-1 overflow-x-auto border-b border-line" aria-label="Admin sections">
      <NuxtLink
        v-for="t in tabs"
        :key="t.id"
        :to="{ query: { ...route.query, tab: t.id === 'overview' ? undefined : t.id } }"
        :class="['-mb-px inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-3 pb-3 pt-1 text-sm font-medium transition-colors', tab === t.id ? 'border-primary text-on-surface' : 'border-transparent text-on-surface-variant hover:text-on-surface']"
        :aria-current="tab === t.id ? 'page' : undefined"
      >
        <span class="material-symbols-outlined text-[18px]" aria-hidden="true">{{ t.icon }}</span>
        {{ t.label }}
        <span v-if="t.id === 'skills' && overview?.invalid.length" class="rounded-full bg-red-500/15 px-1.5 text-xs text-red-500">{{ overview.invalid.length }}</span>
      </NuxtLink>
    </nav>

    <div class="mt-8">
      <SkillsEmptyState v-if="error" tone="error" icon="cloud_off" title="Couldn't load the registry" :body="skillsErrorMessage(error)">
        <button type="button" class="btn-secondary" @click="refresh()">Try again</button>
      </SkillsEmptyState>
      <template v-else-if="overview">
        <SkillsAdminOverview v-if="tab === 'overview'" :data="overview" />
        <SkillsAdminSkills v-else-if="tab === 'skills'" :data="overview" @changed="refresh()" />
        <SkillsAdminEditor v-else-if="tab === 'editor'" :data="overview" @published="refresh()" />
        <SkillsAdminCategories v-else-if="tab === 'categories'" />
        <SkillsAdminFeatured v-else-if="tab === 'featured'" :data="overview" @changed="refresh()" />
        <SkillsAdminAudit v-else-if="tab === 'audit'" />
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AdminOverview } from '../../components/skills/admin/types'

definePageMeta({ layout: 'skills', middleware: 'skills-admin' })

const route = useRoute()
const tabs = [
  { id: 'overview', label: 'Overview', icon: 'monitoring' },
  { id: 'skills', label: 'Skills', icon: 'extension' },
  { id: 'editor', label: 'Publish', icon: 'edit_note' },
  { id: 'categories', label: 'Categories', icon: 'category' },
  { id: 'featured', label: 'Featured', icon: 'star' },
  { id: 'audit', label: 'Audit log', icon: 'history' },
] as const
const tab = computed(() => (tabs.some(t => t.id === route.query.tab) ? String(route.query.tab) : 'overview'))

const { data: overview, error, refresh } = await useFetch<AdminOverview>('/api/registry/admin/overview', { headers: useRequestHeaders(['cookie']) })
const { push } = useSkillsToast()
const refreshing = ref(false)

async function refreshRegistry() {
  refreshing.value = true
  try {
    const res = await $fetch<{ skills: number; commit: string }>('/api/registry/admin/refresh', { method: 'POST' })
    push(`Registry refreshed: ${res.skills} skills at ${res.commit.slice(0, 7)}`)
    await refresh()
  } catch (e) {
    push(skillsErrorMessage(e), 'error')
  } finally {
    refreshing.value = false
  }
}
useSeoMeta({ title: 'Admin', robots: 'noindex, nofollow' })
</script>
