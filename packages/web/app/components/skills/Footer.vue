<template>
  <footer class="mt-24 border-t border-line bg-surface">
    <div class="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <NuxtLink to="/skills" class="flex items-center gap-2.5">
          <span class="grid h-8 w-8 place-items-center rounded-lg bg-on-surface font-mono text-[13px] font-bold text-background">&gt;_</span>
          <span class="text-sm font-semibold text-on-surface">Nheb Panha Skills</span>
        </NuxtLink>
        <p class="mt-4 max-w-xs text-sm leading-relaxed text-on-surface-variant">
          Open Agent Skills for AI coding agents, published on GitHub and installed with one command.
        </p>
        <div class="mt-5 flex gap-2">
          <a :href="`https://github.com/${cfg.repo}`" class="btn-secondary !px-2.5 !py-2" aria-label="Skills repository on GitHub" target="_blank" rel="noopener">
            <Icon name="mdi:github" class="h-4 w-4" aria-hidden="true" />
          </a>
          <a :href="cfg.npmUrl" class="btn-secondary !px-2.5 !py-2" aria-label="panha-skills on npm" target="_blank" rel="noopener">
            <Icon name="mdi:npm" class="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>
      <nav v-for="col in columns" :key="col.title" :aria-label="col.title">
        <h2 class="text-xs font-semibold uppercase tracking-[0.14em] text-on-surface-variant">{{ col.title }}</h2>
        <ul class="mt-4 space-y-2.5">
          <li v-for="link in col.links" :key="link.label">
            <NuxtLink :to="link.to" :target="link.external ? '_blank' : undefined" class="text-sm text-on-surface-variant transition-colors hover:text-on-surface">
              {{ link.label }}
            </NuxtLink>
          </li>
        </ul>
      </nav>
    </div>
    <div class="border-t border-line">
      <div class="container-page flex flex-col gap-2 py-6 text-xs text-on-surface-variant sm:flex-row sm:items-center sm:justify-between">
        <p>© {{ year }} Nheb Panha. Skills are MIT licensed unless noted.</p>
        <NuxtLink to="/" class="inline-flex items-center gap-1 hover:text-on-surface">
          <span class="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_back</span>
          Back to the portfolio
        </NuxtLink>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
const cfg = useRuntimeConfig().public.skills
const year = new Date().getUTCFullYear()
const columns = [
  { title: 'Registry', links: [{ label: 'All skills', to: '/skills' }, { label: 'Categories', to: '/categories' }, { label: 'Search', to: '/search' }] },
  { title: 'Developers', links: [{ label: 'Documentation', to: '/docs' }, { label: 'CLI reference', to: '/docs#cli' }, { label: 'Publish a skill', to: '/docs#publish' }, { label: 'Registry API', to: '/docs#api' }] },
  { title: 'Account', links: [{ label: 'Dashboard', to: '/dashboard' }, { label: 'Favorites', to: '/dashboard/favorites' }, { label: 'About', to: '/about' }] },
]
</script>
