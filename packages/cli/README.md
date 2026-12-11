# panha-skills

Install [Agent Skills](https://agentskills.io) from the [Nheb Panha Skills](https://nhebpanha.cyou/skills) registry into Claude Code, Cursor, OpenAI Codex, OpenCode, GitHub Copilot, Gemini CLI and any agent that reads `.agents/skills`.

```bash
npx panha-skills add flutter-development
```

Requires Node.js 20 or newer. Works on Windows, macOS and Linux.

## Commands

| Command | What it does |
| --- | --- |
| `search [query]` | Search the registry (`--category`, `--tag`). |
| `info <skill>` | Version, author, files and install commands for one skill. |
| `add <skill...>` | Install skills. Aliases: `install`, `i`. |
| `list` | Skills installed for your agents. `--outdated` shows only those with updates. |
| `update [skill...]` | Update installed skills (all when no name is given). |
| `remove <skill...>` | Remove installed skills. Aliases: `rm`, `uninstall`. |
| `agents` | Supported agents, their folders on this machine, and which are detected. |
| `login` / `logout` | Save or delete a personal token so installs show on your dashboard. |

Options: `-a, --agent <ids|all>`, `-p, --project`, `-g, --global`, `-f, --force`, `--dry-run`, `-y, --yes`, `--json`, `--repo <owner/name>`, `--ref <branch|tag|sha>`.

```bash
# Two skills for Claude Code and Cursor, in this project
npx panha-skills add nuxt-development portfolio-development -a claude-code,cursor -p

# Every detected agent, for all projects, no prompts
npx panha-skills add image-processing --agent all --global --yes

# What would change, then update
npx panha-skills update --dry-run && npx panha-skills update
```

## Where skills go

Each agent reads its own documented folder. When agents share a folder, the skill is written once.

| Agent | `--agent` | Project | Global |
| --- | --- | --- | --- |
| Claude Code | `claude-code` | `.claude/skills` | `~/.claude/skills` (honours `CLAUDE_CONFIG_DIR`) |
| Cursor | `cursor` | `.cursor/skills` | `~/.cursor/skills` |
| OpenAI Codex | `codex` | `.agents/skills` | `~/.agents/skills` |
| OpenCode | `opencode` | `.opencode/skills` | `~/.config/opencode/skills` |
| GitHub Copilot | `github-copilot` | `.github/skills` | `~/.copilot/skills` |
| Gemini CLI | `gemini-cli` | `.gemini/skills` | `~/.gemini/skills` |
| Other agents | `universal` | `.agents/skills` | `~/.agents/skills` |

## Safety

- Names and every file path in the registry are validated: nothing can be written outside the skill folder.
- Each file is checked against the SHA-256 recorded in the registry, and `SKILL.md` must declare the requested name. Any mismatch aborts the install before anything is written.
- Files are staged in a temporary folder and swapped in at the end; symlinks are replaced, never followed.
- A folder you edited, or one another tool created, is never overwritten unless you confirm or pass `--force`. `--yes` does not imply `--force`.
- Nothing downloaded is ever executed. Skills that include scripts are flagged.
- `GITHUB_TOKEN` (optional, for rate limits) is sent to GitHub hosts only.

## Environment

| Variable | Meaning |
| --- | --- |
| `PANHA_SKILLS_REPO` / `PANHA_SKILLS_REF` | Registry repository and ref (default `panhanheb/myskill`, `main`). |
| `PANHA_SKILLS_TOKEN` | Token for install sync (overrides `login`). |
| `GITHUB_TOKEN` | Optional, raises GitHub rate limits. |
| `PANHA_SKILLS_TELEMETRY=0` or `DO_NOT_TRACK=1` | Disable anonymous install counts. |
| `NO_COLOR` | Disable colours. |

After a successful install the CLI sends the skill name, version, agent ids and CLI version so the site can show install counts. No paths, user names or machine identifiers are sent.

## Exit codes

`0` success · `1` error · `2` some targets were skipped (e.g. local changes) · `130` cancelled.

## License

MIT © Nheb Panha
