<template>
  <div class="space-y-6">
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div class="card p-5">
        <p class="text-xs uppercase tracking-wider text-on-surface-variant">Skills</p>
        <p class="mt-2 text-3xl font-semibold text-on-surface">{{ data.skills.length }}</p>
        <p class="mt-1 text-xs text-on-surface-variant">{{ data.unindexed.length }} not yet indexed · {{ data.invalid.length }} invalid</p>
      </div>
      <div class="card p-5">
        <p class="text-xs uppercase tracking-wider text-on-surface-variant">Installs (all time)</p>
        <p class="mt-2 text-3xl font-semibold text-on-surface">{{ skFmt.count(totalInstalls) }}</p>
        <p class="mt-1 text-xs text-on-surface-variant">from CLI telemetry</p>
      </div>
      <div class="card p-5">
        <p class="text-xs uppercase tracking-wider text-on-surface-variant">Source</p>
        <p class="mt-2 font-mono text-sm text-on-surface">{{ data.repository }}@{{ data.branch }}</p>
        <p class="mt-1 font-mono text-xs text-on-surface-variant">{{ data.source === 'local' ? 'local checkout' : data.commit.slice(0, 7) }} · fetched {{ now ? skFmt.ago(new Date(data.fetchedAt).toISOString(), now) : '' }}</p>
      </div>
      <div class="card p-5">
        <p class="text-xs uppercase tracking-wider text-on-surface-variant">GitHub API</p>
        <p class="mt-2 text-3xl font-semibold text-on-surface">{{ data.health.rateLimit.remaining ?? '–' }}<span class="text-base text-on-surface-variant">/{{ data.health.rateLimit.limit ?? '–' }}</span></p>
        <p class="mt-1 text-xs text-on-surface-variant">requests left{{ data.health.rateLimit.resetAt ? ` · resets ${skFmt.date(new Date(data.health.rateLimit.resetAt).toISOString())}` : '' }}</p>
      </div>
    </div>

    <div class="card p-6">
      <h2 class="text-base font-semibold text-on-surface">Configuration</h2>
      <ul class="mt-4 grid gap-3 sm:grid-cols-2">
        <li v-for="c in checks" :key="c.label" class="flex items-start gap-3 text-sm">
          <span class="material-symbols-outlined text-[20px]" :class="c.ok ? 'text-emerald-500' : 'text-amber-500'" aria-hidden="true">{{ c.ok ? 'check_circle' : 'info' }}</span>
          <span>
            <span class="font-medium text-on-surface">{{ c.label }}</span>
            <span class="sr-only">{{ c.ok ? ': configured' : ': not configured' }}</span>
            <span class="block text-xs text-on-surface-variant">{{ c.ok ? c.okText : c.hint }}</span>
          </span>
        </li>
      </ul>
    </div>

    <div v-if="data.health.lastError" class="rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-sm text-on-surface" role="alert">
      <p class="font-medium">Last refresh failed ({{ skFmt.date(new Date(data.health.lastError.at).toISOString()) }})</p>
      <p class="mt-1 text-on-surface-variant">{{ data.health.lastError.message }}. The site keeps serving the last good snapshot.</p>
    </div>

    <div v-if="data.warnings.length" class="card p-6">
      <h2 class="text-base font-semibold text-on-surface">Warnings</h2>
      <ul class="mt-3 list-disc space-y-1.5 pl-5 text-sm text-on-surface-variant">
        <li v-for="w in data.warnings" :key="w">{{ w }}</li>
      </ul>
    </div>

    <div v-if="data.unindexed.length" class="card p-6">
      <h2 class="text-base font-semibold text-on-surface">Detected, not yet in registry/skills.json</h2>
      <p class="mt-1 text-sm text-on-surface-variant">These are live on the site already. CI adds them to the index on the next push to {{ data.branch }}.</p>
      <div class="mt-3 flex flex-wrap gap-2">
        <NuxtLink v-for="n in data.unindexed" :key="n" :to="`/skills/${n}`" class="chip hover:text-on-surface">{{ n }}</NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AdminOverview } from './types'

const props = defineProps<{ data: AdminOverview }>()
const now = useSkillsNow()
const totalInstalls = computed(() => props.data.skills.reduce((n, s) => n + s.stats.installs, 0))
const checks = computed(() => [
  { label: 'GitHub read token', ok: props.data.readToken || props.data.source === 'local', okText: 'Higher API rate limit (5,000/hour).', hint: 'Optional. Set NUXT_SKILLS_GITHUB_TOKEN to raise the limit from 60/hour.' },
  { label: 'Publishing', ok: props.data.publishing, okText: 'Admins can add skills and release versions from this page.', hint: 'Set NUXT_SKILLS_GITHUB_WRITE_TOKEN (contents and pull-requests: write) and use the GitHub source.' },
  { label: 'Push webhook', ok: props.data.webhook, okText: 'New skills appear seconds after a push.', hint: 'Set NUXT_SKILLS_WEBHOOK_SECRET and add a GitHub webhook to /api/registry/webhooks/github.' },
  { label: 'Registry index', ok: !!props.data.indexCommit || props.data.source === 'local', okText: `registry/skills.json built from ${props.data.indexCommit?.slice(0, 7) ?? 'local files'}.`, hint: 'registry/skills.json has no sourceCommit yet; CI sets it after the next push.' },
])
</script>
