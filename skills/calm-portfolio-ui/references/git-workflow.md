# Git workflow

How to version a project built with this skill: repository setup, branches, commit checkpoints,
pull requests and CI.

## Contents

- Ground rules
- Set up the repository
- Branches
- Commit checkpoints
- Commit messages
- Before every commit
- Pull requests
- CI
- Releases

## Ground rules

- Commit locally at the checkpoints below. Push, create a remote, open a pull request or tag a release only
  when the user asks.
- Never force-push, rewrite pushed history, or commit straight to `main` in a repository that already has a remote
  and other contributors; work on a branch.
- Never commit secrets (`.env`, API keys, tokens), build output (`.nuxt/`, `.output/`, `dist/`) or `node_modules/`.
- Stage files by name or review `git status` first; don't blindly `git add -A` in a repository you didn't create.
- Keep every commit buildable: `npm run build` should pass at each checkpoint.

## Set up the repository

New project (after scaffolding):

```bash
git rev-parse --is-inside-work-tree 2>/dev/null || git init -b main
git status --short
```

The Nuxt scaffold's `.gitignore` already ignores `.output`, `.data`, `.nuxt`, `.nitro`, `.cache`, `dist`,
`node_modules`, logs and `.env*` (except `.env.example`). If the project has none, create one with those entries.
Commit `package-lock.json`: CI installs with `npm ci`.

Existing project: run `git status` first. If there are uncommitted changes you didn't make, stop and ask the user
how to handle them before switching branches.

## Branches

- `main` is always deployable.
- Work on short-lived branches named `<type>/<short-description>`:
  `feat/home-hero`, `feat/projects-page`, `fix/mobile-menu-focus`, `chore/upgrade-nuxt`, `docs/readme`.
- For the initial build of a new repository, committing the checkpoints directly on `main` is fine; switch to
  branches once the project has a remote or a second contributor.

```bash
git switch -c feat/calm-ui        # existing project: restyle on a branch
```

## Commit checkpoints

Commit at each step of the skill's workflow, so every step can be reviewed and reverted on its own:

| Step | Example commit message |
|---|---|
| Scaffold | `chore: scaffold Nuxt 4 project` |
| Starter copied | `feat(ui): add calm portfolio design tokens, Tailwind config and motion` |
| Site content | `feat(content): set site name, navigation and contact details` |
| Each section or page | `feat(home): add services section`, `feat(projects): add projects page with filters` |
| Khmer support | `feat(i18n): add Khmer fonts and typography` |
| CI and templates | `ci: add typecheck and build workflow` |
| Fixes after review | `fix(header): close mobile menu on Escape` |

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<optional scope>): <summary in the imperative, max 72 characters>

<optional body: what changed and why, wrapped at 72 characters>
```

- Types: `feat`, `fix`, `style` (formatting only), `refactor`, `perf`, `docs`, `test`, `build`, `ci`, `chore`.
- Scopes are areas of the site: `ui`, `header`, `footer`, `home`, `projects`, `content`, `i18n`, `seo`.
- Breaking changes: add `!` after the type (`feat(ui)!: rename SiteHeader props`) and explain in the body.
- Follow the repository's existing convention if it already has one.

## Before every commit

```bash
git status --short          # nothing unexpected staged or untracked
git diff --staged           # review exactly what is going in
npx nuxt typecheck          # types
npm run build               # the site builds
```

Check that no file under `.env*`, `.output/` or `.nuxt/` is staged.

## Pull requests

When the user asks for a pull request:

1. Copy `assets/git/pull_request_template.md` to `.github/pull_request_template.md` (once per repository).
2. Push the branch: `git push -u origin <branch>`.
3. Open the PR (`gh pr create --fill`, or the hosting UI) with a title in Conventional Commits form.
4. Fill in the template: what and why, light and dark screenshots, and the checklist.
5. Keep PRs small: one section, page or fix each. Squash-merge so `main` reads as one commit per change.

## CI

Copy `assets/git/ci.yml` to `.github/workflows/ci.yml`. On every pull request and every push to `main`, it
installs with `npm ci`, runs `npx nuxt typecheck` and `npm run build` on Node 22. It needs `typescript` and
`vue-tsc` in `devDependencies` (the install step of Workflow A adds them) and a committed `package-lock.json`.

Protect `main` in the repository settings (require the CI check and a pull request) when the user wants it;
this needs repository admin rights, so ask rather than assume.

## Releases

Optional, for sites that track releases: tag deployable states on `main` with semantic versions and short notes.

```bash
git tag -a v1.0.0 -m "First public version"
git push origin v1.0.0       # only when the user asks
```
