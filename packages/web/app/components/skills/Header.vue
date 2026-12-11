<template>
  <header
    :class="[
      'fixed inset-x-0 top-0 z-50 h-16 transition-colors duration-300',
      scrolled || open ? 'sk-glass border-b border-line' : 'border-b border-transparent',
    ]"
  >
    <nav class="container-page flex h-full items-center gap-6" aria-label="Skills registry">
      <NuxtLink to="/skills" class="flex shrink-0 items-center gap-2.5" aria-label="Nheb Panha Skills home">
        <span class="relative grid h-8 w-8 place-items-center rounded-lg bg-on-surface font-mono text-[13px] font-bold text-background">
          &gt;_
          <span class="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-background" />
        </span>
        <span class="text-sm font-semibold tracking-tight text-on-surface">
          Nheb Panha <span class="text-on-surface-variant">Skills</span>
        </span>
      </NuxtLink>

      <ul class="hidden items-center gap-1 lg:flex">
        <li v-for="link in links" :key="link.to">
          <NuxtLink
            :to="link.to"
            :class="[
              'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
              isActive(link.to) ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface',
            ]"
            :aria-current="isActive(link.to) ? 'page' : undefined"
          >
            {{ link.label }}
          </NuxtLink>
        </li>
      </ul>

      <div class="ml-auto flex items-center gap-2">
        <NuxtLink
          to="/search"
          class="hidden h-9 items-center gap-2 rounded-lg border border-line bg-background/60 pl-3 pr-1.5 text-sm text-on-surface-variant transition-colors hover:border-on-surface-variant/40 hover:text-on-surface md:flex"
        >
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">search</span>
          <span class="pr-6">Search skills</span>
          <kbd class="sk-kbd">/</kbd>
        </NuxtLink>
        <NuxtLink to="/search" class="btn-secondary !px-2.5 !py-2 md:hidden" aria-label="Search skills">
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">search</span>
        </NuxtLink>

        <button
          type="button"
          class="grid h-9 w-9 place-items-center rounded-lg border border-line text-on-surface-variant transition-colors hover:text-on-surface"
          :aria-label="dark ? 'Switch to light theme' : 'Switch to dark theme'"
          @click="toggle"
        >
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">{{ dark ? 'light_mode' : 'dark_mode' }}</span>
        </button>

        <SkillsUserMenu class="hidden sm:block" />

        <button
          type="button"
          class="grid h-9 w-9 place-items-center rounded-lg border border-line text-on-surface lg:hidden"
          :aria-expanded="open"
          aria-controls="skills-mobile-nav"
          :aria-label="open ? 'Close menu' : 'Open menu'"
          @click="open = !open"
        >
          <span class="material-symbols-outlined text-[20px]" aria-hidden="true">{{ open ? 'close' : 'menu' }}</span>
        </button>
      </div>
    </nav>

    <div v-if="open" id="skills-mobile-nav" class="sk-glass border-b border-line lg:hidden">
      <ul class="container-page flex flex-col gap-1 py-4">
        <li v-for="link in links" :key="link.to">
          <NuxtLink :to="link.to" class="block rounded-lg px-3 py-2.5 text-sm font-medium text-on-surface hover:bg-surface">{{ link.label }}</NuxtLink>
        </li>
        <li class="mt-2 border-t border-line pt-3 sm:hidden">
          <SkillsUserMenu inline />
        </li>
      </ul>
    </div>
  </header>
</template>

<script setup lang="ts">
const links = [
  { to: '/skills', label: 'Skills' },
  { to: '/categories', label: 'Categories' },
  { to: '/docs', label: 'Docs' },
  { to: '/about', label: 'About' },
  { to: '/dashboard', label: 'Dashboard' },
]

const route = useRoute()
const open = ref(false)
const scrolled = ref(false)
const { dark, sync, toggle } = useSkillsTheme()

const isActive = (to: string) => route.path === to || (to !== '/' && route.path.startsWith(`${to}/`))

watch(() => route.fullPath, () => (open.value = false))

let ticking = false
function onScroll() {
  if (ticking) return
  ticking = true
  requestAnimationFrame(() => {
    scrolled.value = window.scrollY > 8
    ticking = false
  })
}
onMounted(() => {
  sync()
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))
</script>
