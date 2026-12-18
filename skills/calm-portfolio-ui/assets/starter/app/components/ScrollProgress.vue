<template>
  <div class="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px]" aria-hidden="true">
    <div ref="bar" class="scroll-progress h-full origin-left" style="transform: scaleX(0)" />
  </div>
</template>

<script setup lang="ts">
const bar = ref<HTMLElement | null>(null)
let frame = 0

// Updated once per animation frame, and only `transform` changes (no layout work).
function update() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    const max = document.documentElement.scrollHeight - window.innerHeight
    const progress = max > 0 ? Math.min(1, window.scrollY / max) : 0
    if (bar.value) bar.value.style.transform = `scaleX(${progress})`
  })
}

onMounted(() => {
  update()
  window.addEventListener('scroll', update, { passive: true })
  window.addEventListener('resize', update, { passive: true })
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  window.removeEventListener('scroll', update)
  window.removeEventListener('resize', update)
})
</script>

<style scoped>
.scroll-progress {
  background: linear-gradient(90deg, rgb(var(--accent-rgb) / 0.6), rgb(var(--accent-rgb)));
}
</style>
