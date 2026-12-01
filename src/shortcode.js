const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const URL_RE = /instagram\.com\/(?:[^/]+\/)?(?:reels?|p|tv)\/([A-Za-z0-9_-]+)/i
const BARE_RE = /^[A-Za-z0-9_-]{8,15}$/

export function invalidShortcode(value) {
  return new Error(`shortcode inválido: ${value} (esperado URL /reel(s)|/p/|/tv/ ou shortcode)`)
}

/** Parse a reel/post URL or a bare shortcode.
 * @example parseShortcode('https://www.instagram.com/reels/Dfsg3wupalP/')
 */
export function parseShortcode(input) {
  const raw = String(input ?? '').trim()
  if (!raw) throw invalidShortcode(raw)
  const fromUrl = raw.match(URL_RE)
  if (fromUrl) return fromUrl[1]
  if (BARE_RE.test(raw) && !/^https?:/i.test(raw)) return raw
  throw invalidShortcode(raw)
}

/** Instagram shortcode alphabet is URL-safe base64.
 * @example shortcodeToMediaId('Dfsg3wupalP')
 */
export function shortcodeToMediaId(shortcode) {
  let n = 0n
  for (const ch of shortcode) {
    const index = ALPHABET.indexOf(ch)
    if (index < 0) throw invalidShortcode(shortcode)
    n = n * 64n + BigInt(index)
  }
  return n.toString()
}

export function canonicalUrl(shortcode) {
  return `https://www.instagram.com/reels/${shortcode}/`
}

export function profileUrl(username) {
  return `https://www.instagram.com/${username}/`
}
