<template>
  <NuxtLink
    v-sk-tilt
    :to="`/skills/${skill.name}`"
    class="card card-hover group relative flex h-full flex-col overflow-hidden p-5"
    :aria-label="`${skill.title}, version ${skill.version}`"
  >
    <div class="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-primary/[0.06] to-transparent" aria-hidden="true" />
    <div class="relative flex items-start justify-between gap-3">
      <span class="grid h-11 w-11 place-items-center rounded-xl border border-line bg-background text-primary shadow-sm">
        <span class="material-symbols-outlined text-[22px]" aria-hidden="true">{{ skCategoryIcon(skill.category) }}</span>
      </span>
      <div class="flex items-center gap-1.5">
        <span v-if="skill.featured" class="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">Featured</span>
        <span v-if="!skill.indexed" class="rounded-full border border-line bg-surface px-2 py-0.5 text-[11px] font-medium text-on-surface-variant" title="Detected on GitHub; the registry index updates shortly">New</span>
        <span class="rounded-full border border-line bg-surface px-2 py-0.5 font-mono text-[11px] text-on-surface-variant">v{{ skill.version }}</span>
      </div>
    </div>

    <p class="relative mt-4 text-[11px] font-semibold uppercase tracking-wider text-primary">{{ skill.category }}</p>
    <h3 class="relative mt-1 text-base font-semibold tracking-tight text-on-surface group-hover:text-primary">{{ skill.title }}</h3>
    <p class="relative font-mono text-xs text-on-surface-variant">{{ skill.name }}</p>
    <p class="relative mt-3 line-clamp-3 text-sm leading-relaxed text-on-surface-variant">{{ skill.description }}</p>

    <div v-if="skill.tags.length" class="relative mt-4 flex flex-wrap gap-1.5">
      <span v-for="tag in skill.tags.slice(0, 3)" :key="tag" class="chip !px-2 !py-0.5">{{ tag }}</span>
    </div>

    <div class="relative mt-auto flex items-center gap-4 border-t border-line pt-4 text-xs text-on-surface-variant" :class="skill.tags.length ? 'mt-5' : 'mt-6'">
      <span class="inline-flex items-center gap-1" :title="`${skill.stats.installs} installs`">
        <span class="material-symbols-outlined text-[16px]" aria-hidden="true">download</span>
        {{ skFmt.count(skill.stats.installs) }}
      </span>
      <span class="inline-flex items-center gap-1" :title="`${skill.stats.favorites} favorites`">
        <span class="material-symbols-outlined text-[16px]" aria-hidden="true">star</span>
        {{ skFmt.count(skill.stats.favorites) }}
      </span>
      <span class="ml-auto truncate">{{ skill.author }}</span>
    </div>
  </NuxtLink>
</template>

<script setup lang="ts">
import type { SkillSummary } from '#skills-core'

defineProps<{ skill: SkillSummary }>()
</script>
