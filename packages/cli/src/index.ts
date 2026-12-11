import { parseArgs, type ParseArgsConfig } from 'node:util'
import * as addCmd from './commands/add'
import * as agentsCmd from './commands/agents'
import * as infoCmd from './commands/info'
import * as listCmd from './commands/list'
import * as loginCmd from './commands/login'
import * as removeCmd from './commands/remove'
import * as searchCmd from './commands/search'
import * as updateCmd from './commands/update'
import { CLI_VERSION, createContext, type Context } from './context'
import { CliError } from './errors'
import { ui } from './ui'

const HELP = `${ui.bold('panha-skills')} ${ui.dim(`v${CLI_VERSION}`)}  Install Agent Skills from the Nheb Panha registry.

Usage
  npx panha-skills <command> [options]

Commands
  search [query]       Search skills (no query lists all)
  info <skill>         Show details about a skill
  add <skill...>       Install skills for your AI agents
  list                 List installed skills
  update [skill...]    Update installed skills
  remove <skill...>    Remove installed skills
  agents               Show supported agents and their skills folders
  login / logout       Sync installs with your nhebpanha.cyou dashboard

Global options
      --repo <owner/repo>  Skills repository (default: panhanheb/myskill, env PANHA_SKILLS_REPO)
      --ref <ref>          Branch or tag (default: main, env PANHA_SKILLS_REF)
      --json               Machine-readable output
  -y, --yes                Don't ask for confirmation
      --verbose            Print debug information
  -h, --help               Help for a command
  -v, --version            Print the version

Docs: https://nhebpanha.cyou/docs`

type Options = NonNullable<ParseArgsConfig['options']>

const COMMON: Options = {
  repo: { type: 'string' },
  ref: { type: 'string' },
  json: { type: 'boolean' },
  yes: { type: 'boolean', short: 'y' },
  verbose: { type: 'boolean' },
  help: { type: 'boolean', short: 'h' },
}
const SCOPE: Options = {
  agent: { type: 'string', short: 'a', multiple: true },
  global: { type: 'boolean', short: 'g' },
  project: { type: 'boolean', short: 'p' },
}

interface Command {
  help: string
  options?: Options
  run: (ctx: Context, positionals: string[], values: Record<string, unknown>) => Promise<number>
}

const COMMANDS: Record<string, Command> = {
  search: {
    help: searchCmd.help,
    options: { category: { type: 'string', short: 'c' }, tag: { type: 'string' } },
    run: (ctx, pos, v) => searchCmd.search(ctx, pos, { category: v.category as string, tag: v.tag as string }),
  },
  info: { help: infoCmd.help, run: (ctx, pos) => infoCmd.info(ctx, pos[0]) },
  add: {
    help: addCmd.help,
    options: { ...SCOPE, force: { type: 'boolean', short: 'f' }, 'dry-run': { type: 'boolean' } },
    run: (ctx, pos, v) => addCmd.add(ctx, pos, { agent: v.agent as string[], global: v.global as boolean, project: v.project as boolean, force: v.force as boolean, dryRun: v['dry-run'] as boolean }),
  },
  list: {
    help: listCmd.help,
    options: { ...SCOPE, outdated: { type: 'boolean' } },
    run: (ctx, _pos, v) => listCmd.list(ctx, { agent: v.agent as string[], global: v.global as boolean, project: v.project as boolean, outdated: v.outdated as boolean }),
  },
  update: {
    help: updateCmd.help,
    options: { ...SCOPE, force: { type: 'boolean', short: 'f' }, 'dry-run': { type: 'boolean' } },
    run: (ctx, pos, v) => updateCmd.update(ctx, pos, { agent: v.agent as string[], global: v.global as boolean, project: v.project as boolean, force: v.force as boolean, dryRun: v['dry-run'] as boolean }),
  },
  remove: {
    help: removeCmd.help,
    options: SCOPE,
    run: (ctx, pos, v) => removeCmd.remove(ctx, pos, { agent: v.agent as string[], global: v.global as boolean, project: v.project as boolean }),
  },
  agents: { help: agentsCmd.help, run: ctx => agentsCmd.agents(ctx) },
  login: { help: loginCmd.loginHelp, options: { token: { type: 'string' } }, run: (ctx, _pos, v) => loginCmd.login(ctx, { token: v.token as string }) },
  logout: { help: loginCmd.logoutHelp, run: ctx => loginCmd.logout(ctx) },
}

const ALIASES: Record<string, string> = { install: 'add', i: 'add', ls: 'list', rm: 'remove', uninstall: 'remove', upgrade: 'update', find: 'search', show: 'info' }

/** Runs the CLI and returns the exit code. Exported for tests and bin/panha-skills.js. */
export async function main(argv: string[], overrides: Partial<Context> = {}): Promise<number> {
  const [first, ...rest] = argv
  if (!first || first === '-h' || first === '--help' || first === 'help') {
    console.log(rest[0] && COMMANDS[ALIASES[rest[0]] ?? rest[0]] ? COMMANDS[ALIASES[rest[0]] ?? rest[0]]!.help : HELP)
    return 0
  }
  if (first === '-v' || first === '--version') {
    console.log(CLI_VERSION)
    return 0
  }
  const name = ALIASES[first] ?? first
  const command = COMMANDS[name]
  if (!command) {
    ui.error(`Unknown command "${first}".`)
    console.error(ui.dim('Run `npx panha-skills --help` to see all commands.'))
    return 1
  }

  let verbose = false
  try {
    const { values, positionals } = parseArgs({
      args: rest,
      options: { ...COMMON, ...command.options },
      allowPositionals: true,
      strict: true,
    })
    verbose = !!values.verbose
    if (values.help) {
      console.log(command.help)
      return 0
    }
    const ctx = createContext(
      { repo: values.repo as string, ref: values.ref as string, json: values.json as boolean, yes: values.yes as boolean, verbose },
      overrides,
    )
    return await command.run(ctx, positionals, values)
  } catch (error) {
    if (error instanceof CliError) {
      if (error.exitCode !== 130) ui.error(error.message)
      if (error.hint) console.error(ui.dim(`  ${error.hint}`))
      return error.exitCode
    }
    const err = error as Error & { code?: string }
    if (err.code?.startsWith('ERR_PARSE_ARGS')) {
      ui.error(err.message)
      console.error(ui.dim(`  Run \`npx panha-skills ${name} --help\` for usage.`))
      return 1
    }
    if (err.code === 'EACCES' || err.code === 'EPERM') {
      ui.error(`Permission denied: ${err.message}`)
      return 1
    }
    ui.error(err.message ?? String(error))
    if (verbose && err.stack) console.error(ui.dim(err.stack))
    return 1
  }
}

// Allow `tsx src/index.ts <args>` during development.
const invokedDirectly = /[\\/]src[\\/]index\.ts$/.test(process.argv[1] ?? '')
if (invokedDirectly) {
  main(process.argv.slice(2)).then((code) => { process.exitCode = code })
}
