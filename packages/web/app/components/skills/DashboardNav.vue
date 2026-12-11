<template>
  <nav class="flex gap-1 overflow-x-auto border-b border-line" aria-label="Dashboard">
    <NuxtLink
      v-for="tab in tabs"
      :key="tab.to"
      :to="tab.to"
      :class="[
        '-mb-px inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-3 pb-3 pt-1 text-sm font-medium transition-colors',
        route.path === tab.to ? 'border-primary text-on-surface' : 'border-transparent text-on-surface-variant hover:text-on-surface',
      ]"
      :aria-current="route.path === tab.to ? 'page' : undefined"
    >
      <span class="material-symbols-outlined text-[18px]" aria-hidden="true">{{ tab.icon }}</span>
      {{ tab.label }}
    </NuxtLink>
  </nav>
</template>

<script setup lang="ts">
const route = useRoute()
const tabs = [
  { to: '/dashboard', label: 'Overview', icon: 'space_dashboard' },
  { to: '/dashboard/installed', label: 'Installed', icon: 'download_done' },
  { to: '/dashboard/favorites', label: 'Favorites', icon: 'star' },
]
</script>
