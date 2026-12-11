/**
 * Current time for relative dates. Null during SSR and hydration, so
 * "3 days ago" text never causes a hydration mismatch; set after mount.
 */
export function useSkillsNow() {
  const now = useState<number | null>('skills-now', () => null)
  onMounted(() => {
    now.value = Date.now()
  })
  return now
}
