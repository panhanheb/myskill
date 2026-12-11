/**
 * Hashing with Web Crypto, so the same code runs in Node >= 20, browsers and
 * Cloudflare Workers.
 */

const encoder = new TextEncoder()

export function toBytes(input: string | Uint8Array): Uint8Array {
  return typeof input === 'string' ? encoder.encode(input) : input
}

function hex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), b => b.toString(16).padStart(2, '0')).join('')
}

function subtle(): SubtleCrypto {
  const c = globalThis.crypto
  if (!c?.subtle) throw new Error('Web Crypto is not available in this runtime.')
  return c.subtle
}

export async function sha256Hex(input: string | Uint8Array): Promise<string> {
  return hex(await subtle().digest('SHA-256', toBytes(input) as BufferSource))
}

/** Git's blob id: sha1("blob <size>\0" + content). Matches the SHA in GitHub's tree API. */
export async function gitBlobSha(input: string | Uint8Array): Promise<string> {
  const content = toBytes(input)
  const header = encoder.encode(`blob ${content.byteLength}\0`)
  const all = new Uint8Array(header.byteLength + content.byteLength)
  all.set(header, 0)
  all.set(content, header.byteLength)
  return hex(await subtle().digest('SHA-1', all as BufferSource))
}

/** Constant-time string comparison for secrets such as webhook signatures. */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}
