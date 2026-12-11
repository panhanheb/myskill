/**
 * The signed-in user's favorite skill names, shared across the app.
 * Toggling is optimistic and rolls back on error.
 */
export function useSkillsFavorites() {
  const { loggedIn, signIn } = useSkillsAuth()
  const names = useState<string[] | null>('skills-favorite-names', () => null)
  const { push } = useSkillsToast()

  async function load(force = false) {
    if (!loggedIn.value) {
      names.value = []
      return
    }
    if (names.value && !force) return
    try {
      const rows = await $fetch<{ skill: { name: string } }[]>('/api/registry/me/favorites')
      names.value = rows.map(r => r.skill.name)
    } catch {
      names.value = []
    }
  }

  const isFavorite = (name: string) => !!names.value?.includes(name)

  async function toggle(name: string) {
    if (!loggedIn.value) {
      push('Sign in with GitHub to save favorites.', 'info')
      return signIn()
    }
    const was = isFavorite(name)
    const before = names.value ?? []
    names.value = was ? before.filter(n => n !== name) : [...before, name]
    try {
      if (was) await $fetch(`/api/registry/me/favorites/${name}`, { method: 'DELETE' })
      else await $fetch('/api/registry/me/favorites', { method: 'POST', body: { skill: name } })
      push(was ? 'Removed from favorites' : 'Added to favorites')
    } catch (error) {
      names.value = before
      push(skillsErrorMessage(error), 'error')
    }
  }

  return { names, load, isFavorite, toggle }
}
