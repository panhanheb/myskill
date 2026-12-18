---
name: calm-portfolio-ui
description: Builds Nuxt 4 + Tailwind CSS websites in the calm visual style of the Nheb Panha portfolio - a neutral palette with one indigo accent, CSS-variable tokens shared by light and dark themes, Inter/Battambang/JetBrains Mono type, section, card, button, form and filter building blocks, subtle motion that respects reduced-motion settings, and optional Khmer support. Ships copy-ready starter files plus a Git workflow with commit checkpoints and CI. Use when the user starts a website, landing page, portfolio or company site that should look like the portfolio, restyles an existing Nuxt project to match it, or adds pages and components that must follow this design system.
license: MIT
compatibility: Nuxt 4 with @nuxtjs/tailwindcss 6 (Tailwind CSS 3), Node.js 20+, npm and git. The design rules apply to any stack; the starter files are Nuxt-specific.
metadata:
  title: "Calm Portfolio UI"
  version: "2.0.0"
  author: "Nheb Panha"
  category: "design"
  tags: "nuxt, tailwind, design-system, ui, portfolio, dark-mode, accessibility, khmer, git"
---

# Calm Portfolio UI

Build sites that look and feel like the Nheb Panha portfolio. The design is three files: tokens and component
classes (`main.css`), the Tailwind config and the motion plugin. Copy them exactly, then compose every page from
the building blocks. Never restyle with one-off colors, shadows or spacing.

## Pick the path

| Situation | Do this |
|---|---|
| New project | Workflow A |
| Existing Nuxt 4 project on Tailwind CSS 3, or without Tailwind | Workflow B |
| Existing project on Tailwind CSS 4, or another framework (Next.js, Astro, SvelteKit) | Port it: "Porting to another stack" in [references/design-system.md](references/design-system.md). Don't install the starter; tell the user what was adapted. |
| Project already uses this skill; add a page, section or component | Follow "Design rules" below and [references/components.md](references/components.md) |

## What is in this skill

| Path | Contents | Use it when |
|---|---|---|
| `assets/starter/` | `nuxt.config.ts`, `tailwind.config.ts` and `app/`: `assets/css/main.css`, `assets/css/khmer.css`, `plugins/motion.ts`, `layouts/default.vue`, `components/` (`SiteHeader`, `SiteFooter`, `ThemeToggle`, `ScrollProgress`, `SectionHeading`), `pages/index.vue`, `app.config.ts`, `app.vue` | setting up a project (Workflow A or B) |
| `assets/git/` | `ci.yml` (GitHub Actions), `pull_request_template.md` | setting up CI and pull requests |
| [references/design-system.md](references/design-system.md) | token values, typography, spacing, shape, icons, rebranding, porting | choosing colors or type, rebranding, porting, reviewing |
| [references/components.md](references/components.md) | markup for cards, rich cards, filters, search, buttons, forms, pills, inner-page headers | building pages |
| [references/motion.md](references/motion.md) | `v-reveal`, `v-tilt`, hero entrance, reduced motion, debugging | adding or debugging motion |
| [references/khmer-bilingual.md](references/khmer-bilingual.md) | Khmer fonts and typography, English/Khmer by domain | the site has Khmer text |
| [references/git-workflow.md](references/git-workflow.md) | repository setup, branches, commit checkpoints, messages, pull requests, CI | every project under Git |

## Workflow A: new project

Copy this checklist into your notes and tick items off as you go:

```
- [ ] 1. Scaffold and install
- [ ] 2. Initialize Git and commit the scaffold
- [ ] 3. Copy the starter, then commit
- [ ] 4. Set the site content, then commit
- [ ] 5. Run it and check both themes
- [ ] 6. Build the pages, committing each section
- [ ] 7. Verify
- [ ] 8. Add CI (and the pull request template)
```

1. **Scaffold and install.** The versions are pinned on purpose: `@nuxtjs/tailwindcss` 6 uses Tailwind CSS 3,
   which this config and `@apply` usage need.
   ```bash
   npx --yes create-nuxt@latest my-site --template=minimal --packageManager=npm --no-gitInit
   cd my-site
   npm i @nuxt/icon @iconify-json/mdi
   npm i -D @nuxtjs/tailwindcss@^6 @tailwindcss/forms@^0.5 @tailwindcss/container-queries@^0.1 typescript vue-tsc
   ```
2. **Initialize Git** with `git init -b main`, check `.gitignore`, and commit (`chore: scaffold Nuxt 4 project`).
   Follow [references/git-workflow.md](references/git-workflow.md) for every commit after this one.
3. **Copy the starter.** Copy everything inside this skill's `assets/starter/` into the project root, replacing
   the scaffolded `nuxt.config.ts` and `app/app.vue`. Don't edit `tailwind.config.ts`, the tokens in `main.css`
   or `plugins/motion.ts`. Commit (`feat(ui): add calm portfolio design tokens, Tailwind config and motion`).
4. **Set the content** in `app/app.config.ts` (name, initials, role, tagline, navigation, CTA, services, social
   links, email, location) and replace the placeholder facts, services and projects in `app/pages/index.vue`.
   Every `nav` hash must match a `<section id>`. If the site has Khmer text, follow
   [references/khmer-bilingual.md](references/khmer-bilingual.md). Commit.
5. **Run it:** `npm run dev`, then open the site and toggle the theme. Fix anything that looks off before going on.
6. **Build the pages** only from the building blocks (see "Design rules" and
   [references/components.md](references/components.md)). Commit after each section or page.
7. **Verify** with the checklist at the end of this file.
8. **Add CI:** copy `assets/git/ci.yml` to `.github/workflows/ci.yml` and `assets/git/pull_request_template.md`
   to `.github/pull_request_template.md`, then commit (`ci: add typecheck and build workflow`). Push or open a
   pull request only when the user asks.

## Workflow B: existing Nuxt 4 project

1. Run `git status`. If the working tree has changes you didn't make, ask the user before continuing.
   Then create a branch: `git switch -c feat/calm-ui`.
2. Check the Tailwind version with `npm ls tailwindcss`. If it shows 4.x, stop and port instead (see "Pick the path").
3. Install whichever of the Workflow A packages are missing, with the same version ranges.
4. Merge, don't overwrite:
   - `nuxt.config.ts`: add the modules, the `css` entry, `tailwindcss: { cssPath: false }`, `icon.serverBundle`, and
     the head links, theme-color meta and inline theme script from the starter config.
   - `tailwind.config.ts`: merge `darkMode`, `theme.extend` and `plugins`.
   - CSS: use the starter `main.css` as the single file with the `@tailwind` directives; move the project's own
     rules below it. Remove any second file that also has `@tailwind` directives.
   - Components and layout: check `app/components/` and `app/layouts/` for name clashes first, then copy.
5. Replace raw colors with tokens. Find them with
   `grep -rnE "(bg|text|border|ring)-(white|black|gray|slate|zinc|neutral|stone)(-[0-9]+)?" app`, and map them
   with the table below (keep the exceptions listed in [references/design-system.md](references/design-system.md)).
6. Verify, then commit in reviewable steps (see [references/git-workflow.md](references/git-workflow.md)).

## Design rules

- **Colors:** one neutral scale and one accent, through tokens only:

  | Class | Use |
  |---|---|
  | `bg-background` | page and card background |
  | `bg-surface` | alternate sections, chips, subtle fills |
  | `border-line` | every border and divider |
  | `text-on-surface` | headings and main text |
  | `text-on-surface-variant` | secondary text, labels, icons |
  | `text-primary`, `bg-primary` | accent: eyebrows, links, primary buttons, active states |
  | `bg-primary-strong` | primary button hover |

  Both themes come from the same classes (`.dark` on `<html>` swaps the variables). Never use `zinc-*`, `slate-*`,
  `gray-*` or `dark:` color overrides for surfaces and text. To rebrand, change only `--accent-rgb` and
  `--accent-strong-rgb` in both themes.
- **Layout:** every section is `section` + `container-page` + `SectionHeading`, with an `id`, alternating plain
  (`border-t border-line`) and `section-alt`. Content max width is 72rem; card grids are
  `mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3`.
- **Shape:** `rounded-lg` controls, `rounded-2xl` cards, `rounded-3xl` feature cards and hero media, and 1px
  `border-line` borders. No shadows on resting elements.
- **Type:** headings are `font-semibold tracking-tight`, body is `leading-relaxed text-on-surface-variant`, and there
  is no gradient text.
- **Buttons:** one `btn-primary` per section (the header CTA is the only extra); `btn-secondary` for everything
  else. Icon-only buttons have an `aria-label`.
- **Icons:** Material Symbols Outlined for UI glyphs (`aria-hidden="true"`); `<Icon name="mdi:...">` from
  `@nuxt/icon` for brand and tech logos.
- **Motion:** only the effects in [references/motion.md](references/motion.md): `v-reveal`, `v-tilt`, `hero-in`, the
  button shine and the hero's ambient animations. Animate only `opacity` and `transform`, and nothing may move
  under `prefers-reduced-motion`.
- **Accessibility:** keep the skip link, the focus ring, real `<a href>`/`<NuxtLink>` for navigation, `<button>` for
  actions, labelled form fields, `alt` text, and `width`/`height` (or an aspect box) on images.

## Verify before calling it done

```bash
npx nuxt typecheck
npm run build
```

- [ ] Both commands pass with no errors.
- [ ] Only token colors are used for surfaces, text and borders (rerun the grep from Workflow B step 5).
- [ ] Light and dark both look right, and a reload in dark mode doesn't flash light.
- [ ] Desktop and 375px mobile both work: the menu opens and closes (including with Escape), and nothing overflows sideways.
- [ ] Keyboard: Tab reaches the skip link first, the focus ring is visible everywhere, and the menu and theme toggle work.
- [ ] With reduced motion emulated in devtools, nothing animates and all content is visible.
- [ ] Every page sets `useSeoMeta({ title, description })`, and every nav link points to an existing section.
- [ ] Khmer pages, if any, pass the checklist in [references/khmer-bilingual.md](references/khmer-bilingual.md).
- [ ] Work is committed at the checkpoints, with no secrets or build output in Git.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `Cannot read properties of undefined (reading 'getSSRProps')` | The motion plugin must be the universal `app/plugins/motion.ts` from the starter, not `*.client.ts`. |
| Tailwind styles emitted twice, or base styles override components | Set `tailwindcss: { cssPath: false }`; only `main.css` may contain `@tailwind` directives. |
| `The 'btn' class does not exist` (or any `@apply` error) | Tailwind 4 was installed: `npm ls tailwindcss` must show 3.x; reinstall with the pinned versions. |
| Light flash on load in dark mode | The inline theme script is missing from `app.head.script`; restore it from the starter config. |
| Icons render as words (`arrow_forward`) | The Material Symbols stylesheet link is missing from `app.head.link`. |
| Footer or social icons missing | Install `@iconify-json/mdi` and keep `icon.serverBundle.collections: ['mdi']`. |
