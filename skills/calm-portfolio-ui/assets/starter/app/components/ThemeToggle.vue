<template>
  <!--
    The icons switch with the `.dark` class, so the server HTML is right in both themes
    (no hydration mismatch). The inline script in nuxt.config applies the saved theme before first paint.
  -->
  <button
    type="button"
    class="grid h-9 w-9 place-items-center rounded-lg border border-line text-on-surface-variant transition-colors hover:bg-surface hover:text-on-surface"
    aria-label="Dark theme"
    :aria-pressed="dark"
    @click="toggle"
  >
    <span class="material-symbols-outlined text-[20px] dark:hidden" aria-hidden="true">dark_mode</span>
    <span class="material-symbols-outlined hidden text-[20px] dark:inline" aria-hidden="true">light_mode</span>
  </button>
</template>

<script setup lang="ts">
const dark = ref(false)

onMounted(() => {
  dark.value = document.documentElement.classList.contains('dark')
})

function toggle() {
  dark.value = !dark.value
  document.documentElement.classList.toggle('dark', dark.value)
  try {
    localStorage.setItem('theme', dark.value ? 'dark' : 'light')
  }
  catch { /* storage blocked: the choice lasts for this page view */ }
}
</script>
