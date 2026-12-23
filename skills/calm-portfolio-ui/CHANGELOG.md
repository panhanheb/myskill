# Changelog

All notable changes to this skill are documented here.

## [2.0.0] - 2026-12-18

Restructured as a full Agent Skill with progressive disclosure: a short SKILL.md, detail in `references/`
and copy-ready files in `assets/`.

### Added

- `assets/starter/`: a complete, buildable starter (config, tokens CSS, motion plugin, layout, `SiteHeader`,
  `SiteFooter`, `ThemeToggle`, `ScrollProgress`, `SectionHeading`, home page and `app.config.ts` for site content).
- Git workflow: `references/git-workflow.md` (repository setup, branches, commit checkpoints, Conventional
  Commits, pull requests), plus `assets/git/ci.yml` (typecheck and build on GitHub Actions) and a pull request template.
- Workflow B for restyling an existing Nuxt project, guidance for porting to Tailwind CSS 4 and other
  frameworks, a verification checklist and a troubleshooting table.
- References for the design system, building blocks (filters, search, forms, inner-page headers), motion and
  Khmer support.

### Fixed

- Server rendering crash: the motion plugin is now universal with a no-op `getSSRProps`, instead of
  `motion.client.ts`.
- Tailwind CSS was emitted twice; the config now sets `tailwindcss: { cssPath: false }`.
- Section headings were invisible until JavaScript ran, and content already on screen flashed on load. Hidden
  start states now apply only after the motion plugin opts an element in.
- The layout now has a single root element, as Nuxt layouts require.
- Install commands pin `@nuxtjs/tailwindcss` 6 (Tailwind CSS 3), so a Tailwind 4 install can't break the config.
- `theme-color` now matches the page background in each theme.

### Changed

- The header and footer components are now `SiteHeader` and `SiteFooter`, configured from `app.config.ts`.
- The Khmer fonts and typography rules moved to an optional `khmer.css`, so English-only sites ship no missing font files.
- Scaffolding uses `create-nuxt` with non-interactive flags (`nuxi init` moved to create-nuxt).

## [1.0.0] - 2026-12-11

- First release in the registry: tokens, Tailwind config, components, motion and the bilingual (English/Khmer) setup.
