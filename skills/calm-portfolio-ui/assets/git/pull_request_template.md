<!-- Copy to .github/pull_request_template.md in the project. -->

## What changed

<!-- One or two sentences. Link the issue if there is one: Closes #123 -->

## Why

## Screenshots

| Light | Dark |
|---|---|
| <!-- paste --> | <!-- paste --> |

<!-- Add a mobile screenshot (375px wide) for layout changes. -->

## Checklist

- [ ] Only token colors (`background`, `surface`, `line`, `on-surface*`, `primary*`); no raw grays for surfaces or text
- [ ] Checked in light and dark theme, desktop and mobile
- [ ] Sections use `section` + `container-page` + `SectionHeading`
- [ ] Icon-only buttons have `aria-label`; keyboard focus is visible
- [ ] Nothing moves with reduced motion enabled
- [ ] `npx nuxt typecheck` and `npm run build` pass
