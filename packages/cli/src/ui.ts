import * as p from '@clack/prompts'
import pc from 'picocolors'
import type { Context } from './context'
import { CliError } from './errors'

/**
 * Output helpers. Human output goes to stderr for progress/status and stdout
 * for results, so `--json` output on stdout stays machine-readable.
 */
export const ui = {
  info: (msg: string) => console.error(`${pc.cyan('i')} ${msg}`),
  success: (msg: string) => console.error(`${pc.green('✔')} ${msg}`),
  warn: (msg: string) => console.error(`${pc.yellow('!')} ${msg}`),
  error: (msg: string) => console.error(`${pc.red('✖')} ${msg}`),
  step: (msg: string) => console.error(`${pc.dim('›')} ${msg}`),
  dim: pc.dim,
  bold: pc.bold,
  cyan: pc.cyan,
  green: pc.green,
  yellow: pc.yellow,
  red: pc.red,
  blue: pc.blue,
}

export function debug(ctx: Context, msg: string) {
  if (ctx.verbose) console.error(pc.dim(`debug ${msg}`))
}

export function printJson(value: unknown) {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`)
}

/** Strips ANSI codes to measure visible width. */
const visible = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, '')

function truncate(s: string, width: number): string {
  if (visible(s).length <= width) return s
  return `${visible(s).slice(0, Math.max(0, width - 1))}…`
}

/** Prints an aligned table; the last column is truncated to the terminal width. */
export function table(rows: string[][], header?: string[]) {
  const all = header ? [header.map(h => pc.dim(h)), ...rows] : rows
  if (!all.length) return
  const cols = all[0]!.length
  const widths = Array.from({ length: cols }, (_, i) => Math.max(...all.map(r => visible(r[i] ?? '').length)))
  const termWidth = process.stdout.columns || 100
  const fixed = widths.slice(0, -1).reduce((a, b) => a + b + 2, 0)
  widths[cols - 1] = Math.max(20, Math.min(widths[cols - 1]!, termWidth - fixed - 1))
  for (const row of all) {
    const line = row.map((cell, i) => {
      const text = i === cols - 1 ? truncate(cell ?? '', widths[i]!) : cell ?? ''
      return text + ' '.repeat(Math.max(0, widths[i]! - visible(text).length))
    }).join('  ')
    process.stdout.write(`${line.trimEnd()}\n`)
  }
}

function unwrap<T>(value: T): Exclude<T, symbol> {
  if (p.isCancel(value)) {
    p.cancel('Cancelled.')
    throw new CliError('Cancelled.', undefined, 130)
  }
  return value as Exclude<T, symbol>
}

export async function confirm(ctx: Context, message: string, initial = false): Promise<boolean> {
  if (ctx.yes) return true
  if (!ctx.interactive) return false
  return unwrap(await p.confirm({ message, initialValue: initial }))
}

export async function select<T extends string>(message: string, options: { value: T; label: string; hint?: string }[], initial?: T): Promise<T> {
  // Clack's option type is a conditional type over T; the cast keeps this generic helper simple.
  return unwrap(await p.select({ message, options: options as never, initialValue: initial })) as T
}

export async function multiselect<T extends string>(message: string, options: { value: T; label: string; hint?: string }[], initial: T[]): Promise<T[]> {
  return unwrap(await p.multiselect({ message, options: options as never, initialValues: initial, required: true })) as T[]
}

export async function password(message: string): Promise<string> {
  return unwrap(await p.password({ message }))
}

export async function withSpinner<T>(ctx: Context, label: string, task: () => Promise<T>): Promise<T> {
  if (!ctx.interactive) return task()
  const s = p.spinner()
  s.start(label)
  try {
    const result = await task()
    s.stop(label)
    return result
  } catch (error) {
    s.stop(`${label} ${pc.red('failed')}`)
    throw error
  }
}
