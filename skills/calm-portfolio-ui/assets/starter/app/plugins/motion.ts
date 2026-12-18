import type { Directive } from 'vue'

/**
 * Calm Portfolio UI motion: copy exactly.
 *
 *   v-reveal          fade up when scrolled into view; optional delay in ms (v-reveal="i * 70", capped at 400)
 *   v-tilt            3D tilt with a cursor spotlight, mouse and pen only; optional max angle (v-tilt="4", default 6)
 *
 * This plugin is universal on purpose (no `.client` suffix): the directives are
 * registered during server rendering too, with a no-op getSSRProps, so SSR does
 * not crash on unknown directives. Nothing is hidden in the server HTML, elements
 * already on screen at page load are left alone (no flash), and nothing moves
 * when the user prefers reduced motion.
 */
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

type RevealEl = HTMLElement & { __reveal?: IntersectionObserver }
const reveal: Directive<RevealEl, number | string | undefined> = {
  getSSRProps: () => ({}),
  mounted(el, binding) {
    if (reducedMotion()) return
    const rect = el.getBoundingClientRect()
    if (rect.top < window.innerHeight && rect.bottom > 0) return // already visible: don't hide it
    el.classList.add('motion-reveal')
    const delay = Math.min(Number(binding.value) || 0, 400)
    if (delay) el.style.setProperty('--reveal-delay', `${delay}ms`)
    const io = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting)) {
        el.classList.add('is-revealed')
        io.disconnect()
      }
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' })
    io.observe(el)
    el.__reveal = io
  },
  beforeUnmount(el) {
    el.__reveal?.disconnect()
  },
}

type TiltHandlers = { enter: (e: PointerEvent) => void; move: (e: PointerEvent) => void; leave: () => void }
type TiltEl = HTMLElement & { __tilt?: TiltHandlers }
const tilt: Directive<TiltEl, number | undefined> = {
  getSSRProps: () => ({}),
  mounted(el, binding) {
    if (reducedMotion()) return
    const max = binding.value ?? 6
    el.classList.add('tilt-card')
    let frame = 0
    const enter = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      el.style.transitionDelay = '0ms' // don't inherit a v-reveal stagger delay
      el.style.transition = 'transform 0.18s ease-out, border-color 0.2s, box-shadow 0.3s'
      el.style.willChange = 'transform'
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect()
        const x = (e.clientX - r.left) / r.width
        const y = (e.clientY - r.top) / r.height
        el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`)
        el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`)
        el.style.transform = `perspective(900px) rotateX(${((0.5 - y) * max).toFixed(2)}deg) rotateY(${((x - 0.5) * max).toFixed(2)}deg) translateY(-4px)`
      })
    }
    const leave = () => {
      cancelAnimationFrame(frame)
      el.style.transition = 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s, box-shadow 0.3s'
      el.style.transform = ''
      el.style.willChange = ''
    }
    el.__tilt = { enter, move, leave }
    el.addEventListener('pointerenter', enter)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
  },
  beforeUnmount(el) {
    if (!el.__tilt) return
    el.removeEventListener('pointerenter', el.__tilt.enter)
    el.removeEventListener('pointermove', el.__tilt.move)
    el.removeEventListener('pointerleave', el.__tilt.leave)
  },
}

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.directive('reveal', reveal)
  nuxtApp.vueApp.directive('tilt', tilt)
})
