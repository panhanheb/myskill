<template>
  <div class="container-page grid min-h-[70vh] place-items-center pt-28">
    <div class="card w-full max-w-md p-8 text-center">
      <span class="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-on-surface font-mono text-base font-bold text-background">&gt;_</span>
      <h1 class="mt-5 text-2xl font-semibold tracking-tight text-on-surface">Sign in to Nheb Panha Skills</h1>
      <p class="mt-2 text-sm leading-relaxed text-on-surface-variant">
        Save favorites, see the skills you installed with the CLI, and get update reminders. Only your public GitHub profile is read.
      </p>
      <p v-if="failed" class="mt-4 rounded-lg border border-red-500/30 bg-red-500/5 px-3 py-2 text-sm text-on-surface" role="alert">
        GitHub sign-in did not complete. Please try again.
      </p>
      <button type="button" class="btn-primary mt-6 w-full" @click="signIn(redirect)">
        <Icon name="mdi:github" class="h-5 w-5" aria-hidden="true" />
        Continue with GitHub
      </button>
      <button v-if="isDev" type="button" class="btn-secondary mt-2 w-full" @click="signIn(redirect, 'dev')">
        Development sign-in
      </button>
      <p class="mt-6 text-xs text-on-surface-variant">
        Browsing and installing skills never needs an account.
        <NuxtLink to="/skills" class="text-primary hover:underline">Back to skills</NuxtLink>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'skills' })
const route = useRoute()
const { loggedIn, signIn } = useSkillsAuth()
const redirect = computed(() => (typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/') && !route.query.redirect.startsWith('//') ? route.query.redirect : '/dashboard'))
const failed = computed(() => route.query.login === 'failed')
const isDev = import.meta.dev

if (loggedIn.value) await navigateTo(redirect.value, { replace: true })
useSeoMeta({ title: 'Sign in', robots: 'noindex' })
</script>
