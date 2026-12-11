import type { Context } from '../context'
import { CliError } from '../errors'
import { whoami } from '../services/api'
import { clearConfig, readConfig, writeConfig } from '../services/config'
import { password, ui } from '../ui'

export const loginHelp = `Connect the CLI to your account on nhebpanha.cyou, so the
"Installed skills" dashboard stays in sync with what you install.

Usage
  panha-skills login [--token <token>]

Create a token at https://nhebpanha.cyou/dashboard. In CI, set
PANHA_SKILLS_TOKEN instead of logging in.`

export const logoutHelp = `Forget the saved token.

Usage
  panha-skills logout`

const TOKEN = /^psk_[A-Za-z0-9]{32,64}$/

export async function login(ctx: Context, opts: { token?: string }): Promise<number> {
  let token = opts.token ?? ctx.env.PANHA_SKILLS_TOKEN
  if (!token) {
    if (!ctx.interactive) throw new CliError('No token given.', 'Use --token <token> or set PANHA_SKILLS_TOKEN.')
    ui.info(`Create a token at ${ui.bold(`${ctx.apiBase}/dashboard`)} and paste it here.`)
    token = (await password('API token')).trim()
  }
  if (!TOKEN.test(token)) throw new CliError('That does not look like a panha-skills token (it starts with "psk_").')
  const me = await whoami(ctx, token)
  if (!me) throw new CliError('The token was rejected.', 'Check that it is copied completely and has not been revoked.')
  await writeConfig(ctx, { ...(await readConfig(ctx)), token, login: me.login })
  ui.success(`Logged in as ${ui.bold(`@${me.login}`)}. Installs will now sync to your dashboard.`)
  return 0
}

export async function logout(ctx: Context): Promise<number> {
  await clearConfig(ctx)
  ui.success('Logged out. The token is still valid until you revoke it in the dashboard.')
  return 0
}
