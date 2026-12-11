<template>
  <div class="container-page pt-28">
    <p class="eyebrow">Dashboard</p>
    <h1 class="mt-1 text-2xl font-semibold tracking-tight text-on-surface">Installed skills</h1>
    <div class="mt-8"><SkillsDashboardNav /></div>

    <p class="mt-6 max-w-2xl text-sm leading-relaxed text-on-surface-variant">
      Synced by <code class="font-mono text-xs">panha-skills</code> when you're logged in on a machine
      (<NuxtLink to="/dashboard" class="text-primary hover:underline">create a token</NuxtLink>). The CLI is always the source of truth for a machine: run
      <code class="font-mono text-xs">npx panha-skills list</code> there.
    </p>

    <div class="mt-6">
      <SkillsEmptyState v-if="error" tone="error" icon="cloud_off" title="Couldn't load installs" :body="skillsErrorMessage(error)" />
      <SkillsEmptyState v-else-if="!rows?.length" icon="download" title="Nothing synced yet" body="Log the CLI in, then install a skill. It will show up here with its version and update status.">
        <NuxtLink to="/dashboard" class="btn-primary">Connect the CLI</NuxtLink>
        <NuxtLink to="/skills" class="btn-secondary">Browse skills</NuxtLink>
      </SkillsEmptyState>
      <div v-else class="card overflow-x-auto">
        <table class="w-full min-w-[640px] text-sm">
          <caption class="sr-only">Installed skills</caption>
          <thead>
            <tr class="border-b border-line text-left text-xs uppercase tracking-wider text-on-surface-variant">
              <th scope="col" class="px-5 py-3 font-semibold">Skill</th>
              <th scope="col" class="px-5 py-3 font-semibold">Agent</th>
              <th scope="col" class="px-5 py-3 font-semibold">Scope</th>
              <th scope="col" class="px-5 py-3 font-semibold">Version</th>
              <th scope="col" class="px-5 py-3 font-semibold">Updated</th>
              <th scope="col" class="px-5 py-3"><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr v-for="r in rows" :key="`${r.skill}-${r.agent}-${r.scope}`">
              <td class="px-5 py-3.5">
                <NuxtLink v-if="!r.removedFromRegistry" :to="`/skills/${r.skill}`" class="font-medium text-on-surface hover:text-primary">{{ r.title }}</NuxtLink>
                <span v-else class="font-medium text-on-surface-variant line-through" title="No longer in the registry">{{ r.skill }}</span>
                <p class="font-mono text-xs text-on-surface-variant">{{ r.skill }}</p>
              </td>
              <td class="px-5 py-3.5 text-on-surface">{{ agentName(r.agent) }}</td>
              <td class="px-5 py-3.5"><span class="chip">{{ r.scope }}</span></td>
              <td class="px-5 py-3.5">
                <span class="font-mono text-on-surface">{{ r.version ?? '?' }}</span>
                <span v-if="r.updateAvailable" class="ml-2 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs text-primary">→ {{ r.latest }}</span>
              </td>
              <td class="px-5 py-3.5 text-on-surface-variant">{{ skFmt.date(r.updated_at) }}</td>
              <td class="px-5 py-3.5 text-right">
                <button type="button" class="text-xs text-on-surface-variant hover:text-on-surface" :aria-label="`Forget ${r.skill} for ${agentName(r.agent)}`" @click="forget(r)">Forget</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="updates > 0" class="mt-6 max-w-xl space-y-2">
        <p class="text-sm text-on-surface">{{ updates }} update{{ updates === 1 ? '' : 's' }} available. Run on that machine:</p>
        <SkillsCommandBox command="npx panha-skills update" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { AGENTS } from '#skills-core'

definePageMeta({ layout: 'skills', middleware: 'skills-auth' })

interface Row {
  skill: string
  agent: string
  scope: 'project' | 'global'
  version: string | null
  latest: string | null
  title: string
  updated_at: string
  updateAvailable: boolean
  removedFromRegistry: boolean
}
const { push } = useSkillsToast()
const { data: rows, error, refresh } = await useFetch<Row[]>('/api/registry/me/installs', { headers: useRequestHeaders(['cookie']) })
const updates = computed(() => rows.value?.filter(r => r.updateAvailable).length ?? 0)
const agentName = (id: string) => AGENTS.find(a => a.id === id)?.name ?? id

async function forget(r: Row) {
  try {
    await $fetch('/api/registry/me/installs', { method: 'POST', body: { action: 'remove', skill: r.skill, agent: r.agent, scope: r.scope } })
    push(`Forgot ${r.skill}. Files on your machine are untouched.`)
    await refresh()
  } catch (e) {
    push(skillsErrorMessage(e), 'error')
  }
}
useSeoMeta({ title: 'Installed skills', robots: 'noindex' })
</script>
