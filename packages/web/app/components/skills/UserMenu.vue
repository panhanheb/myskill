<template>
  <div ref="root" class="relative">
    <button v-if="!loggedIn" type="button" class="btn-secondary !px-3.5 !py-2" @click="signIn()">
      <Icon name="mdi:github" class="h-4 w-4" aria-hidden="true" />
      Sign in
    </button>

    <template v-else-if="inline">
      <div class="flex items-center gap-3 px-3 pb-2">
        <SkillsAvatar :user="user" />
        <span class="text-sm font-medium text-on-surface">@{{ user?.login }}</span>
      </div>
      <NuxtLink v-for="item in items" :key="item.to" :to="item.to" class="block rounded-lg px-3 py-2.5 text-sm text-on-surface hover:bg-surface">{{ item.label }}</NuxtLink>
      <button type="button" class="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-on-surface-variant hover:bg-surface" @click="signOut">Sign out</button>
    </template>

    <template v-else>
      <button
        type="button"
        class="flex h-9 items-center gap-2 rounded-lg border border-line pl-1 pr-2 transition-colors hover:border-on-surface-variant/40"
        :aria-expanded="menu"
        aria-haspopup="menu"
        :aria-label="`Account menu for ${user?.login}`"
        @click="menu = !menu"
      >
        <SkillsAvatar :user="user" />
        <span class="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">expand_more</span>
      </button>
      <div
        v-if="menu"
        role="menu"
        class="sk-glass absolute right-0 top-11 w-56 overflow-hidden rounded-xl border border-line p-1.5 shadow-xl"
        @keydown.esc="menu = false"
      >
        <p class="px-3 py-2 text-xs text-on-surface-variant">Signed in as <span class="font-semibold text-on-surface">@{{ user?.login }}</span></p>
        <NuxtLink
          v-for="item in items"
          :key="item.to"
          role="menuitem"
          :to="item.to"
          class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-on-surface hover:bg-surface"
          @click="menu = false"
        >
          <span class="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">{{ item.icon }}</span>
          {{ item.label }}
        </NuxtLink>
        <button type="button" role="menuitem" class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-on-surface-variant hover:bg-surface" @click="signOut">
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">logout</span>
          Sign out
        </button>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
defineProps<{ inline?: boolean }>()
const { loggedIn, user, isAdmin, signIn, signOut } = useSkillsAuth()
const menu = ref(false)
const root = ref<HTMLElement | null>(null)

const items = computed(() => [
  { to: '/dashboard', label: 'Dashboard', icon: 'space_dashboard' },
  { to: '/dashboard/installed', label: 'Installed skills', icon: 'download_done' },
  { to: '/dashboard/favorites', label: 'Favorites', icon: 'star' },
  ...(isAdmin.value ? [{ to: '/admin', label: 'Admin', icon: 'admin_panel_settings' }] : []),
])

function onDocClick(e: MouseEvent) {
  if (menu.value && root.value && !root.value.contains(e.target as Node)) menu.value = false
}
onMounted(() => document.addEventListener('click', onDocClick))
onBeforeUnmount(() => document.removeEventListener('click', onDocClick))
</script>
