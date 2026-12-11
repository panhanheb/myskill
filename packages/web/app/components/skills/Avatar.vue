<template>
  <img
    v-if="user?.avatarUrl"
    :src="user.avatarUrl"
    :alt="`@${user.login}`"
    :width="size"
    :height="size"
    :style="{ width: `${size}px`, height: `${size}px` }"
    class="rounded-md border border-line object-cover"
    referrerpolicy="no-referrer"
  >
  <span
    v-else
    :style="{ width: `${size}px`, height: `${size}px` }"
    class="grid place-items-center rounded-md bg-primary/15 text-xs font-semibold uppercase text-primary"
    aria-hidden="true"
  >{{ user?.login?.slice(0, 1) ?? '?' }}</span>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ user?: { login: string; avatarUrl: string | null } | null; size?: number }>(), { size: 28 })
</script>
