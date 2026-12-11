/** Sign-in state for the registry (nuxt-auth-utils session). */
export function useSkillsAuth() {
  const { loggedIn, user, clear, fetch } = useUserSession()
  const route = useRoute()

  /**
   * Full-page navigation to GitHub OAuth, returning to `redirect` afterwards.
   * `dev` uses the development-only login (404 in production builds).
   */
  function signIn(redirect = route.fullPath, provider: 'github' | 'dev' = 'github') {
    const target = redirect.startsWith('/dashboard/sign-in') ? '/dashboard' : redirect
    return navigateTo(`/api/registry/auth/${provider}?redirect=${encodeURIComponent(target)}`, { external: true })
  }

  async function signOut() {
    await clear()
    await navigateTo('/skills')
  }

  const isAdmin = computed(() => !!user.value?.admin)
  return { loggedIn, user, isAdmin, signIn, signOut, refresh: fetch }
}
