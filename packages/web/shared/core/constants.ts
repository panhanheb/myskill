/** Limits and allow-lists enforced by the registry builder, the website and the CLI. */

export const SKILL_NAME_MAX = 64
export const DESCRIPTION_MAX = 1024
export const COMPATIBILITY_MAX = 500
/** The spec recommends keeping SKILL.md under 500 lines. */
export const SKILL_MD_RECOMMENDED_LINES = 500
export const FRONTMATTER_MAX_BYTES = 16 * 1024

export const MAX_FILE_BYTES = 1024 * 1024 // 1 MiB per file
export const MAX_SKILL_BYTES = 5 * 1024 * 1024 // 5 MiB per skill
export const MAX_SKILL_FILES = 200
export const MAX_PATH_LENGTH = 200
export const MAX_PATH_DEPTH = 8

/** Name of the marker file the CLI writes into every skill directory it manages. */
export const INSTALL_MARKER = '.panha-skills.json'

/**
 * File types a skill may contain. Anything else is rejected by the registry
 * builder and refused by the CLI. Scripts are allowed (the spec has scripts/)
 * but are never executed by panha-skills.
 */
export const ALLOWED_EXTENSIONS = new Set([
  // docs and data
  'md', 'mdx', 'txt', 'json', 'jsonc', 'yaml', 'yml', 'toml', 'csv', 'tsv', 'xml', 'ini',
  // code samples and scripts
  'ts', 'tsx', 'js', 'mjs', 'cjs', 'jsx', 'vue', 'svelte', 'css', 'scss', 'html',
  'py', 'sh', 'bash', 'ps1', 'rb', 'go', 'rs', 'java', 'kt', 'swift', 'dart',
  'c', 'h', 'cc', 'cpp', 'hpp', 'cmake', 'sql', 'graphql', 'proto',
  // assets
  'svg', 'png', 'jpg', 'jpeg', 'gif', 'webp', 'ico',
])

/** Extension-less files that are allowed. */
export const ALLOWED_BARE_FILES = new Set(['LICENSE', 'NOTICE', 'Makefile', 'Dockerfile', 'CMakeLists.txt'])

/** Windows device names cannot be used as file or folder names on any platform we install to. */
export const WINDOWS_RESERVED = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\..*)?$/i

export const DEFAULT_CATEGORY = 'general'
export const DEFAULT_VERSION = '0.0.0'
