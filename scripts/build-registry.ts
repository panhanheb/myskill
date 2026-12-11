/**
 * Builds registry/skills.json from skills/<name>/SKILL.md.
 *
 *   npm run registry:build      validate every skill and write the index
 *   npm run registry:validate   validate only (used in CI on pull requests)
 *
 * Options (env): REGISTRY_REPO=owner/repo, REGISTRY_BRANCH=main
 */
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isValidRepo, type RegistryIndex } from '../packages/web/shared/core/index'
import { scanSkillsDir, skillsSourceCommit } from '../packages/web/shared/node/scan-skills'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const validateOnly = process.argv.includes('--validate')

function detectRepo(): string {
  if (process.env.REGISTRY_REPO) return process.env.REGISTRY_REPO
  if (process.env.GITHUB_REPOSITORY) return process.env.GITHUB_REPOSITORY
  try {
    const url = execFileSync('git', ['remote', 'get-url', 'origin'], { cwd: root, encoding: 'utf8' }).trim()
    const m = /github\.com[:/]([^/]+\/[^/.]+?)(?:\.git)?$/.exec(url)
    if (m) return m[1]!
  } catch { /* no git remote */ }
  return 'panhanheb/myskill'
}

const color = (code: number) => (s: string) => (process.stdout.isTTY ? `\x1b[${code}m${s}\x1b[0m` : s)
const red = color(31)
const yellow = color(33)
const green = color(32)
const dim = color(2)

async function main() {
  const repository = detectRepo()
  if (!isValidRepo(repository)) throw new Error(`Invalid repository "${repository}". Set REGISTRY_REPO=owner/repo.`)
  const branch = process.env.REGISTRY_BRANCH || 'main'

  const scan = await scanSkillsDir(root)

  for (const { dir, issues } of scan.warnings) {
    for (const w of issues) console.log(`${yellow('warn')}  ${dir}: ${w.message}${w.line ? dim(` (line ${w.line})`) : ''}`)
  }
  for (const { dir, errors } of scan.failures) {
    for (const e of errors) console.log(`${red('error')} ${dir}: ${e.message}${e.line ? dim(` (line ${e.line})`) : ''}`)
  }
  for (const skill of scan.skills) {
    console.log(`${green('ok')}    ${skill.name}@${skill.version} ${dim(`${skill.category}, ${skill.files.length} file(s)`)}`)
  }

  if (scan.failures.length) {
    console.error(red(`\n${scan.failures.length} skill(s) failed validation.`))
    process.exit(1)
  }
  if (validateOnly) {
    console.log(green(`\nAll ${scan.skills.length} skills are valid.`))
    return
  }

  const source = await skillsSourceCommit(root)
  const index: RegistryIndex = {
    schemaVersion: 1,
    name: 'nhebpanha-skills',
    repository,
    branch,
    sourceCommit: source.commit,
    generatedAt: source.date ?? new Date().toISOString(),
    skills: scan.skills,
  }
  const out = join(root, 'registry', 'skills.json')
  const json = `${JSON.stringify(index, null, 2)}\n`
  let previous = ''
  try { previous = await readFile(out, 'utf8') } catch { /* first build */ }
  if (previous === json) {
    console.log(dim('\nregistry/skills.json is already up to date.'))
    return
  }
  await mkdir(dirname(out), { recursive: true })
  await writeFile(out, json)
  console.log(green(`\nWrote registry/skills.json (${scan.skills.length} skills, source ${source.commit?.slice(0, 7) ?? 'uncommitted'}).`))
  if (!source.commit) console.log(yellow('skills/ has uncommitted changes, so sourceCommit is null. CI rebuilds the index after you push.'))
}

main().catch((error) => {
  console.error(red(error instanceof Error ? error.message : String(error)))
  process.exit(1)
})
