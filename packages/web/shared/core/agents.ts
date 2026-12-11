/**
 * Where each AI coding agent reads Agent Skills from. This table is the single
 * source of truth for the CLI installer and the /docs page.
 *
 * Paths are taken from each agent's documentation (checked December 2026);
 * see `docsUrl`. Agents do NOT share one path. Most read the cross-agent
 * `.agents/skills` folder, but Claude Code reads only `.claude/skills`.
 *
 * Paths use forward slashes and are relative to:
 *   - project: the project root (current directory)
 *   - global:  `base` (home, XDG config dir, or Claude's config dir)
 */

export type GlobalBase = 'home' | 'xdg-config' | 'claude-config'

export interface AgentDefinition {
  id: string
  name: string
  /** Skills folder relative to the project root. */
  projectDir: string
  /** Skills folder for all projects of the current user. */
  globalDir: { base: GlobalBase; path: string }
  /** Signals that the agent is used on this machine or in this project. */
  detect: { home?: string[]; xdgConfig?: string[]; project?: string[]; env?: string[] }
  /** Other folders the agent also reads, for the docs. */
  alsoReads?: string[]
  docsUrl: string
  note?: string
}

export const AGENTS: AgentDefinition[] = [
  {
    id: 'claude-code',
    name: 'Claude Code',
    projectDir: '.claude/skills',
    globalDir: { base: 'claude-config', path: 'skills' },
    detect: { home: ['.claude'], project: ['.claude', 'CLAUDE.md'], env: ['CLAUDE_CONFIG_DIR'] },
    docsUrl: 'https://code.claude.com/docs/en/skills',
    note: 'Global folder honours CLAUDE_CONFIG_DIR (default ~/.claude).',
  },
  {
    id: 'cursor',
    name: 'Cursor',
    projectDir: '.cursor/skills',
    globalDir: { base: 'home', path: '.cursor/skills' },
    detect: { home: ['.cursor'], project: ['.cursor'] },
    alsoReads: ['.agents/skills', '.claude/skills', '.codex/skills'],
    docsUrl: 'https://docs.grok.com/build/agents-window/skills',
  },
  {
    id: 'codex',
    name: 'OpenAI Codex',
    projectDir: '.agents/skills',
    globalDir: { base: 'home', path: '.agents/skills' },
    detect: { home: ['.codex'], env: ['CODEX_HOME'] },
    docsUrl: 'https://learn.chatgpt.com/docs/build-skills',
    note: 'Codex reads .agents/skills from the working directory up to the repository root.',
  },
  {
    id: 'opencode',
    name: 'OpenCode',
    projectDir: '.opencode/skills',
    globalDir: { base: 'xdg-config', path: 'opencode/skills' },
    detect: { xdgConfig: ['opencode'], project: ['.opencode', 'opencode.json'] },
    alsoReads: ['.agents/skills', '.claude/skills'],
    docsUrl: 'https://opencode.ai/docs/skills',
    note: 'Global folder honours XDG_CONFIG_HOME (default ~/.config).',
  },
  {
    id: 'github-copilot',
    name: 'GitHub Copilot',
    projectDir: '.github/skills',
    globalDir: { base: 'home', path: '.copilot/skills' },
    detect: { home: ['.copilot'], project: ['.github/copilot-instructions.md'] },
    alsoReads: ['.agents/skills', '.claude/skills'],
    docsUrl: 'https://docs.github.com/en/copilot/concepts/agents/about-agent-skills',
  },
  {
    id: 'gemini-cli',
    name: 'Gemini CLI',
    projectDir: '.gemini/skills',
    globalDir: { base: 'home', path: '.gemini/skills' },
    detect: { home: ['.gemini'], project: ['.gemini', 'GEMINI.md'] },
    alsoReads: ['.agents/skills'],
    docsUrl: 'https://geminicli.com/docs/cli/skills/',
  },
  {
    id: 'universal',
    name: 'Other agents (.agents)',
    projectDir: '.agents/skills',
    globalDir: { base: 'home', path: '.agents/skills' },
    detect: { home: ['.agents'], project: ['.agents'] },
    docsUrl: 'https://agentskills.io/',
    note: 'The cross-agent folder read by Codex, Cursor, GitHub Copilot, Gemini CLI, OpenCode, Devin/Windsurf and other Agent Skills tools.',
  },
]

export const AGENT_IDS = AGENTS.map(a => a.id)

export function findAgent(id: string): AgentDefinition | undefined {
  const key = id.toLowerCase()
  const aliases: Record<string, string> = { claude: 'claude-code', copilot: 'github-copilot', gemini: 'gemini-cli', agents: 'universal', windsurf: 'universal', devin: 'universal' }
  return AGENTS.find(a => a.id === (aliases[key] ?? key))
}

/** Human-readable global path, e.g. "~/.claude/skills". */
export function displayGlobalDir(agent: AgentDefinition): string {
  const base = agent.globalDir.base === 'xdg-config' ? '~/.config' : agent.globalDir.base === 'claude-config' ? '~/.claude' : '~'
  return `${base}/${agent.globalDir.path}`
}
