/**
 * Admin pages: definePageMeta({ middleware: 'skills-admin' }). This only
 * hides the UI; every admin API call is authorized again on the server.
 */
export default defineNuxtRouteMiddleware((to) => {
  const { loggedIn, user } = useUserSession()
  if (!loggedIn.value) return navigateTo({ path: '/dashboard/sign-in', query: { redirect: to.fullPath } })
  if (!user.value?.admin) {
    return abortNavigation(createError({ statusCode: 403, statusMessage: 'This page is for registry admins.' }))
  }
})
