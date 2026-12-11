<template>
  <div class="container-page pt-28">
    <p class="eyebrow">Dashboard</p>
    <h1 class="mt-1 text-2xl font-semibold tracking-tight text-on-surface">Favorites</h1>
    <div class="mt-8"><SkillsDashboardNav /></div>

    <div class="mt-8">
      <SkillsEmptyState v-if="error" tone="error" icon="cloud_off" title="Couldn't load favorites" :body="skillsErrorMessage(error)" />
      <SkillsEmptyState v-else-if="!items?.length" icon="star" title="No favorites yet" body="Star skills you use or want to try. They'll be collected here.">
        <NuxtLink to="/skills" class="btn-primary">Browse skills</NuxtLink>
      </SkillsEmptyState>
      <div v-else class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <div v-for="f in items" :key="f.skill.name" class="relative">
          <SkillsCard :skill="f.skill" />
          <button
            type="button"
            class="absolute bottom-4 right-4 z-10 grid h-8 w-8 place-items-center rounded-lg border border-line bg-background text-primary hover:border-primary/40"
            :aria-label="`Remove ${f.skill.title} from favorites`"
            @click="remove(f.skill.name)"
          >
            <span class="material-symbols-outlined text-[18px]" style="font-variation-settings: 'FILL' 1" aria-hidden="true">star</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { SkillSummary } from '#skills-core'

definePageMeta({ layout: 'skills', middleware: 'skills-auth' })

const { data: items, error, refresh } = await useFetch<{ favoritedAt: string; skill: SkillSummary }[]>('/api/registry/me/favorites', { headers: useRequestHeaders(['cookie']) })
const { toggle, load } = useSkillsFavorites()
onMounted(() => load())

async function remove(name: string) {
  await toggle(name)
  await refresh()
}
useSeoMeta({ title: 'Favorites', robots: 'noindex' })
</script>
