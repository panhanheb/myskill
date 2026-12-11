/** Pages that need a signed-in user: definePageMeta({ middleware: 'skills-auth' }). */
export default defineNuxtRouteMiddleware((to) => {
  const { loggedIn } = useUserSession()
  if (!loggedIn.value) return navigateTo({ path: '/dashboard/sign-in', query: { redirect: to.fullPath } })
})
