<template>
  <div class="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[min(92vw,22rem)] flex-col gap-2" aria-live="polite" aria-atomic="false">
    <TransitionGroup
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-2 opacity-0"
      leave-active-class="transition duration-150 ease-in"
      leave-to-class="opacity-0"
    >
      <div
        v-for="t in toasts"
        :key="t.id"
        :role="t.tone === 'error' ? 'alert' : 'status'"
        class="sk-glass pointer-events-auto flex items-start gap-3 rounded-xl border border-line px-4 py-3 text-sm text-on-surface shadow-lg"
      >
        <span
          class="material-symbols-outlined mt-px text-[18px]"
          :class="t.tone === 'error' ? 'text-red-500' : t.tone === 'info' ? 'text-on-surface-variant' : 'text-primary'"
          aria-hidden="true"
        >{{ t.tone === 'error' ? 'error' : t.tone === 'info' ? 'info' : 'check_circle' }}</span>
        <p class="flex-1">{{ t.message }}</p>
        <button type="button" class="text-on-surface-variant hover:text-on-surface" aria-label="Dismiss" @click="dismiss(t.id)">
          <span class="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<script setup lang="ts">
const { toasts, dismiss } = useSkillsToast()
</script>
