# Design system

The tokens, type and layout rules behind the Calm Portfolio UI. The values here are the
source of truth; `assets/starter/app/assets/css/main.css` implements them.

## Contents

- Principles
- Color tokens
- Typography
- Layout and spacing
- Shape, borders and elevation
- Icons
- Rebranding the accent
- Porting to another stack
- Do and don't

## Principles

- **Calm and readable:** one neutral scale plus one accent (indigo). No gradient text, no rainbow palettes, no heavy shadows.
- **Two themes, one markup:** light and dark share every class name. Colors come from CSS variables; `.dark` on `<html>` swaps them.
- **Whitespace over decoration:** generous section padding, a 72rem content width, thin borders instead of shadows.
- **Accessible by default:** visible focus ring, skip link, semantic HTML, labelled controls, text contrast of at least 4.5:1.

## Color tokens

Each token is an `R G B` triple, so Tailwind's opacity modifier works (`bg-primary/10`, `border-primary/40`).

| CSS variable | Tailwind class | Light | Dark | Use |
|---|---|---|---|---|
| `--bg-rgb` | `bg-background` | `255 255 255` | `9 9 11` | page and card background |
| `--surface-rgb` | `bg-surface` | `248 250 252` | `20 20 23` | alternate sections, chips, subtle fills |
| `--border-rgb` | `border-line` | `226 232 240` | `39 39 42` | every border and divider |
| `--text-rgb` | `text-on-surface` | `15 23 42` | `244 244 245` | headings, main text |
| `--muted-rgb` | `text-on-surface-variant` | `71 85 105` | `161 161 170` | secondary text, labels, idle icons |
| `--accent-rgb` | `text-primary`, `bg-primary` | `79 70 229` (indigo-600) | `129 140 248` (indigo-400) | eyebrows, links, primary buttons, active states |
| `--accent-strong-rgb` | `bg-primary-strong` | `67 56 202` (indigo-700) | `165 180 252` (indigo-300) | primary button hover |

Text on `bg-primary` is `text-white` in light and `dark:text-zinc-950` in dark (the dark accent is light).

Allowed raw colors, and only for these: `bg-emerald-500` for the "available" dot, `bg-white` plus
`ring-black/5 dark:ring-white/10` for logo tiles, `dark:text-zinc-950` on accent fills.

## Typography

| Role | Classes |
|---|---|
| Hero name (`h1`) | `text-5xl sm:text-6xl font-bold tracking-tight text-on-surface` |
| Hero role line | `text-xl sm:text-2xl text-on-surface-variant` |
| Eyebrow | `.eyebrow` (xs, semibold, uppercase, `tracking-[0.14em]`, accent) |
| Section title (`h2`) | `.section-title` (3xl → 4xl, semibold, tight) |
| Section lead | `.section-lead` (base → lg, relaxed, muted, `max-w-2xl`) |
| Card title (`h3`) | `text-lg font-semibold text-on-surface` (rich cards: `text-xl tracking-tight`) |
| Body | `text-sm leading-relaxed text-on-surface-variant` in cards, `md:text-lg` for intros |
| Labels and meta | `text-xs uppercase tracking-wider text-on-surface-variant` |
| Code | `font-mono` (JetBrains Mono) |

Fonts: Inter (Latin), Battambang (Khmer, only through `unicode-range`), JetBrains Mono (code).
Headings get `letter-spacing: -0.02em`. Khmer text never gets negative tracking: see `khmer-bilingual.md`.

## Layout and spacing

- Page width: `.container-page` (`max-w-page` = 72rem, `px-5 sm:px-8`).
- Section rhythm: `.section` (`py-20 md:py-28`). Alternate plain sections (`border-t border-line`) with `.section-alt`.
- Heading to content: `mt-12`. Card grids: `grid gap-5 md:grid-cols-2 lg:grid-cols-3`.
- Hero: `pt-32 pb-20 md:pt-40 md:pb-28`, 12 columns (text `lg:col-span-7`, media `lg:col-span-5`).
- Fixed header is 64px (`h-16`); `scroll-padding-top: 80px` keeps anchored sections clear of it.
- Every section has an `id`, used by the nav and by `scroll-padding-top`.

## Shape, borders and elevation

| Element | Radius | Border | Elevation |
|---|---|---|---|
| Buttons, inputs, icon buttons | `rounded-lg` | 1px `border-line` (secondary) | none |
| Chips | `rounded-md` | 1px `border-line` | none |
| Pills and filters | `rounded-full` | 1px | none |
| Cards | `rounded-2xl` | 1px `border-line`, `hover:border-primary/40` | accent shadow only on tilt hover |
| Feature cards, hero media | `rounded-3xl` | 1px `border-line` | none (glow behind hero media) |

## Icons

- UI glyphs: Material Symbols Outlined, e.g. `<span class="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_forward</span>`.
- Brand and tech logos: `@nuxt/icon` with Iconify names, e.g. `<Icon name="mdi:github" size="18" />`, `devicon:flutter`.
  Install the collection (`@iconify-json/mdi`, `@iconify-json/devicon`) and list it in `icon.serverBundle.collections`.
- Decorative icons get `aria-hidden="true"`; icon-only controls get an `aria-label`.

## Rebranding the accent

Change only `--accent-rgb` and `--accent-strong-rgb`, in both `:root` and `.dark`:

- Light theme: the 600 shade as accent, the 700 shade as strong.
- Dark theme: the 400 shade as accent, the 300 shade as strong.
- Check contrast: accent text on the page background must be at least 4.5:1 in both themes, and so must the button
  text on the accent fill (white in light, `zinc-950` in dark). Very light hues (yellow, lime) fail as text in light
  mode; pick a deeper shade or keep indigo.

Never add a second accent. Status colors (success, warning, error) appear only inside small pills and messages.

## Porting to another stack

The CSS variables, the color table and the component classes are framework-independent.

- **Tailwind CSS 4:** don't install the starter's Tailwind config or `@nuxtjs/tailwindcss` 6. Keep the `:root`
  and `.dark` variables, map them with `@theme inline { --color-primary: rgb(var(--accent-rgb)); --color-background: rgb(var(--bg-rgb)); ... }`
  (`inline`, because the values reference other variables), declare `@custom-variant dark (&:where(.dark, .dark *));`,
  and turn component classes that `@apply` other component classes (such as `.btn-primary`) into `@utility` blocks.
  Check `bg-primary/10` and `border-primary/40` render in both themes after porting.
- **Next.js, Astro, SvelteKit or plain Vue:** copy the tokens and component classes, port `SiteHeader`,
  `ThemeToggle` and the motion directives to the framework's components, and keep the inline theme script in `<head>`.

Tell the user which parts were ported rather than copied.

## Do and don't

| Do | Don't |
|---|---|
| `bg-background`, `bg-surface`, `text-on-surface-variant` | `bg-white`, `bg-zinc-900`, `text-gray-500`, `dark:bg-slate-800` for surfaces or text |
| One accent, used sparingly | A second brand color, gradient text, colored section backgrounds |
| `border border-line` to separate | Drop shadows on resting cards |
| `.section` + `.container-page` + `SectionHeading` | Custom padding and widths per section |
| `btn-primary` once per section | Several competing primary buttons |
