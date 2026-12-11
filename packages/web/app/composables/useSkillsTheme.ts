/**
 * Light/dark toggle. Uses the same `theme` localStorage key and `.dark` class
 * as the portfolio, so the choice carries across the whole site.
 */
export function useSkillsTheme() {
  const dark = useState('skills-theme-dark', () => false)

  function sync() {
    if (import.meta.client) dark.value = document.documentElement.classList.contains('dark')
  }

  function toggle() {
    const next = !document.documentElement.classList.contains('dark')
    document.documentElement.classList.toggle('dark', next)
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light')
    } catch { /* private mode */ }
    dark.value = next
  }

  return { dark, sync, toggle }
}
