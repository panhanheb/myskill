<template>
  <!-- .skills-app scopes the registry's electric-blue accent and styles; the portfolio layout is untouched. -->
  <div class="skills-app flex min-h-screen flex-col">
    <a
      href="#skills-main"
      class="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
    >Skip to content</a>
    <SkillsHeader />
    <main id="skills-main" class="flex-1">
      <slot />
    </main>
    <SkillsFooter />
    <SkillsToaster />
  </div>
</template>

<script setup lang="ts">
const route = useRoute()

// "/" jumps to search from anywhere in the registry (unless typing in a field).
function onKey(e: KeyboardEvent) {
  if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
  const t = e.target as HTMLElement | null
  if (t && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))) return
  e.preventDefault()
  const box = document.querySelector<HTMLInputElement>('[data-skills-search]')
  if (box) box.focus()
  else navigateTo('/search')
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

// Read config during setup: unhead resolves the computed later, outside the Nuxt context.
const siteUrl = useRuntimeConfig().public.skills.siteUrl
useHead({
  titleTemplate: (title?: string) => (title ? `${title} · Nheb Panha Skills` : 'Nheb Panha Skills'),
  link: [{ rel: 'canonical', href: computed(() => `${siteUrl}${route.path}`) }],
})
</script>
