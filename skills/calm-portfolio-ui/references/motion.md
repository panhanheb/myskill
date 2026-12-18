# Motion

Motion is subtle, optional and never required to read the page. Everything here is already in the
starter: `app/plugins/motion.ts` (directives), `main.css` (classes) and the hero styles in `pages/index.vue`.

## The full vocabulary

Use only these. Don't add other animations or libraries.

| Effect | How | Where |
|---|---|---|
| Fade up on scroll | `v-reveal`, or `v-reveal="i * 70"` for a stagger (capped at 400ms) | section headings (built into `SectionHeading`), cards, content blocks |
| Heading cascade | `heading-motion` class with `v-reveal` (built into `SectionHeading`) | section headings only |
| Card tilt and spotlight | `v-tilt`, or `v-tilt="4"` for large cards (default max angle 6°) | interactive cards; mouse and pen only |
| Hero entrance | `hero-in` with `style="--d: 0ms"`, `60ms`, `120ms`... | hero lines, once per page |
| Button shine | automatic on `.btn-primary` hover | primary buttons |
| Ambient | `ping-soft` (availability dot), `float-soft` (hero media), `glow-pulse` (halo behind hero media) | hero only |
| Header | color transition when it turns solid | `SiteHeader` |

## Rules

- Animate only `opacity` and `transform`. Never animate `width`, `height`, `top`, `margin` or `filter`.
- Keep durations between 150ms and 800ms with the house easing `cubic-bezier(0.22, 1, 0.36, 1)`.
- Stagger at most about 5 items (`i * 70`); later items appear together.
- No `filter: blur()` on large or scrolling elements; the only blur is the small hero halo and the header backdrop.
- Respect `prefers-reduced-motion`: the directives do nothing, and a global rule in `main.css` reduces every
  CSS animation and transition to an instant change. Don't override that rule with `!important` animations.
- Content must be readable without JavaScript and without motion.

## Why the plugin is written this way

- **Universal, not `.client`:** templates use `v-reveal` and `v-tilt` during server rendering. A client-only plugin
  leaves them unresolved on the server, which fails with
  `Cannot read properties of undefined (reading 'getSSRProps')`. Each directive declares a no-op `getSSRProps`.
- **Hidden only after mount:** `.motion-reveal` (the hidden start state) is added by the directive in the browser,
  so the server HTML is visible. CSS for `.heading-motion` only hides children when `.motion-reveal` is present.
- **No flash above the fold:** elements already in the viewport at mount are left as they are. The hero has its
  own CSS entrance (`hero-in`), which also runs without JavaScript.
- **Touch is ignored for tilt:** `pointerType === 'touch'` returns early, so scrolling on phones never tilts cards.

## Adding motion to a new component

1. Prefer the existing directives: put `v-reveal` on the block, `v-tilt` on interactive cards.
2. For a one-off effect, add a CSS class to `main.css` that animates `opacity`/`transform`, and check it is
   neutralized by the reduced-motion rule.
3. Test with "Emulate CSS media feature prefers-reduced-motion: reduce" in the browser devtools Rendering panel.

## Debugging

| Symptom | Cause | Fix |
|---|---|---|
| `Cannot read properties of undefined (reading 'getSSRProps')` | motion plugin named `*.client.ts`, or missing | use `app/plugins/motion.ts` from the starter |
| `Failed to resolve directive: reveal` | plugin not loaded (wrong folder or name) | the file must be in `app/plugins/` |
| Headings invisible until scrolled, or with JS off | old CSS that hides `.heading-motion > *` unconditionally | use the starter `main.css` |
| Cards jump when tilting after a reveal | reveal delay still applied | keep `transitionDelay = '0ms'` in the tilt `enter` handler |
| Jank while scrolling | blur or box-shadow animating on many elements | remove the effect; keep shadow only on `.tilt-card:hover` |
