import { SESSION_EXPIRED_MESSAGE } from './constants.js'

function firstMatch(html, patterns) {
  for (const pattern of patterns) {
    const match = html.match(pattern)
    if (match) return match[1]
  }
  return null
}

function decodeEntities(text) {
  return String(text)
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
}

export function jazoestFromDtsg(token) {
  let sum = 0
  for (const ch of String(token)) sum += ch.charCodeAt(0)
  return `2${sum}`
}

function channelFromTitle(title) {
  const match =
    title.match(/^(.+?) on Instagram/i) ||
    title.match(/^(.+?) no Instagram/i) ||
    title.match(/^Reel by ([^\s•]+)/i)
  return match ? match[1].trim() : ''
}

/** Tokens + og meta from a logged-in reel HTML page.
 * @example parsePageTokens(html)
 */
export function parsePageTokens(html) {
  const csrf = firstMatch(html, [/"csrf_token":"([^"]+)"/])
  const lsd = firstMatch(html, [/"LSD",\[\],\{"token":"([^"]+)"/, /"lsd":"([^"]+)"/])
  const dtsg = firstMatch(html, [
    /"DTSGInitialData",\[\],\{"token":"([^"]+)"/,
    /"dtsg":\{"token":"([^"]+)"/,
  ])
  const ogTitle = firstMatch(html, [/property="og:title" content="([^"]+)"/])
  const title = ogTitle ? decodeEntities(ogTitle) : ''
  const username = firstMatch(html, [
    /"owner":\{[^{}]*"username":"([^"]+)"/,
    /"username":"([^"]+)"/,
  ])
  return {
    csrf,
    lsd,
    dtsg,
    jazoest: dtsg ? jazoestFromDtsg(dtsg) : null,
    title,
    channel: username || channelFromTitle(title),
  }
}

export function assertLoggedInPage(html, finalUrl) {
  const href = String(finalUrl || '')
  if (/\/accounts\/login/i.test(href)) throw new Error(SESSION_EXPIRED_MESSAGE)
  if (/"require_login"\s*:\s*true/i.test(html)) throw new Error(SESSION_EXPIRED_MESSAGE)
}
