<template>
  <header
    :class="[
      'fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300',
      solid ? 'border-line bg-background/85 backdrop-blur-md' : 'border-transparent',
    ]"
  >
    <nav class="container-page flex h-16 items-center justify-between gap-4" aria-label="Main">
      <a href="/" class="flex items-center gap-2.5 font-semibold tracking-tight text-on-surface">
        <span class="grid h-8 w-8 place-items-center rounded-lg bg-primary text-xs font-bold text-white dark:text-zinc-950" aria-hidden="true">{{ site.initials }}</span>
        <span>{{ site.name }}</span>
      </a>

      <ul class="hidden items-center gap-7 xl:flex">
        <li v-for="link in site.nav" :key="link.href">
          <a
            :href="link.href"
            :aria-current="active === link.href ? 'location' : undefined"
            :class="['text-sm font-medium transition-colors', active === link.href ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface']"
          >{{ link.label }}</a>
        </li>
      </ul>

      <div class="flex items-center gap-2">
        <ThemeToggle />
        <a :href="site.cta.href" class="btn-primary group hidden sm:inline-flex">
          {{ site.cta.label }}
          <span class="material-symbols-outlined text-[18px] transition-transform group-hover:translate-x-0.5" aria-hidden="true">arrow_forward</span>
        </a>
        <button
          type="button"
          class="grid h-9 w-9 place-items-center rounded-lg border border-line text-on-surface-variant transition-colors hover:bg-surface hover:text-on-surface xl:hidden"
          :aria-label="open ? 'Close menu' : 'Open menu'"
          :aria-expanded="open"
          aria-controls="mobile-menu"
          @click="open = !open"
        >
          <span class="material-symbols-outlined text-[20px]" aria-hidden="true">{{ open ? 'close' : 'menu' }}</span>
        </button>
      </div>
    </nav>

    <div v-show="open" id="mobile-menu" class="border-t border-line xl:hidden">
      <ul class="container-page flex flex-col gap-1 py-4">
        <li v-for="link in site.nav" :key="link.href">
          <a
            :href="link.href"
            class="block rounded-lg px-3 py-2.5 text-sm font-medium text-on-surface-variant transition-colors hover:bg-surface hover:text-on-surface"
            @click="open = false"
          >{{ link.label }}</a>
        </li>
        <li class="mt-2 sm:hidden">
          <a :href="site.cta.href" class="btn-primary w-full" @click="open = false">{{ site.cta.label }}</a>
        </li>
      </ul>
    </div>
  </header>
</template>

<script setup lang="ts">
const site = useAppConfig().site

const open = ref(false)
const scrolled = ref(false)
const active = ref('')
// Transparent over the hero; solid after 8px of scroll or while the mobile menu is open.
const solid = computed(() => scrolled.value || open.value)

let frame = 0
function onScroll() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    scrolled.value = window.scrollY > 8
  })
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') open.value = false
}

// Highlights the link of the section crossing the middle of the screen. An observer
// does the measuring, so nothing runs on every scroll event.
let observer: IntersectionObserver | undefined
function observeSections() {
  observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      active.value = site.nav.find(link => link.href.endsWith(`#${entry.target.id}`))?.href ?? ''
    }
  }, { rootMargin: '-45% 0px -50% 0px' })
  for (const link of site.nav) {
    const id = link.href.split('#')[1]
    const section = id ? document.getElementById(id) : null
    if (section) observer.observe(section)
  }
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('keydown', onKeydown)
  observeSections()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('keydown', onKeydown)
  observer?.disconnect()
})
</script>
