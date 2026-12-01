import { requireIgAuth } from './config.js'
import {
  CHROME_UA,
  DOC_IDS,
  FRIENDLY,
  IG_APP_ID,
  IG_ASBD_ID,
  IG_ORIGIN,
  SESSION_EXPIRED_MESSAGE,
} from './constants.js'
import { assertLoggedInPage, parsePageTokens } from './session.js'

export class IgHttpError extends Error {
  constructor(status, path) {
    super(`HTTP ${status} ${path}`)
    this.name = 'IgHttpError'
    this.status = status
    this.path = path
  }
}

const DEFAULT_TIMEOUT_MS = 20000

function requestPath(url) {
  try {
    return new URL(String(url)).pathname
  } catch {
    return String(url)
  }
}

function isNetworkError(error) {
  if (error?.name === 'AbortError') return true
  if (error instanceof TypeError) return true
  return /fetch failed|ECONNREFUSED|ENOTFOUND/i.test(String(error?.message || ''))
}

async function timedFetch(fetchImpl, url, init, timeoutMs) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

function baseHeaders(auth, extra = {}) {
  return {
    accept: '*/*',
    origin: IG_ORIGIN,
    'user-agent': CHROME_UA,
    cookie: auth.cookie,
    'x-csrftoken': auth.csrf || extra['x-csrftoken'] || '',
    'x-ig-app-id': IG_APP_ID,
    'x-asbd-id': IG_ASBD_ID,
    ...extra,
  }
}

function throwIfExpired(response, body) {
  const href = String(response.url || '')
  if (response.status === 401 || response.status === 403) {
    throw new Error(SESSION_EXPIRED_MESSAGE)
  }
  if (/\/accounts\/login/i.test(href)) throw new Error(SESSION_EXPIRED_MESSAGE)
  if (typeof body === 'string' && /"require_login"\s*:\s*true/i.test(body)) {
    throw new Error(SESSION_EXPIRED_MESSAGE)
  }
}

function parseGraphqlJson(raw) {
  const text = String(raw || '').replace(/^for \(;;\);/, '')
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

/** GET the reel HTML and pull LSD/DTSG/csrf.
 * @example await loadIgPage(url, { fetchImpl, configPath, env: {} })
 */
export async function loadIgPage(url, opts = {}) {
  const auth = await requireIgAuth(opts)
  const fetchImpl = opts.fetchImpl || fetch
  const response = await timedFetch(
    fetchImpl,
    url,
    { method: 'GET', headers: baseHeaders(auth, { accept: 'text/html', referer: IG_ORIGIN }) },
    opts.timeoutMs ?? DEFAULT_TIMEOUT_MS,
  )
  const html = await response.text()
  throwIfExpired(response, html)
  assertLoggedInPage(html, response.url)
  if (!response.ok) throw new IgHttpError(response.status, requestPath(url))
  const tokens = parsePageTokens(html)
  return {
    ...tokens,
    csrf: tokens.csrf || auth.csrf,
    cookie: auth.cookie,
    url,
  }
}

function graphqlBody(session, friendlyName, docId, variables) {
  const params = new URLSearchParams()
  params.set('fb_dtsg', session.dtsg || '')
  params.set('lsd', session.lsd || '')
  params.set('jazoest', session.jazoest || '')
  params.set('fb_api_caller_class', 'RelayModern')
  params.set('fb_api_req_friendly_name', friendlyName)
  params.set('server_timestamps', 'true')
  params.set('variables', JSON.stringify(variables))
  params.set('doc_id', docId)
  return params.toString()
}

/** POST www.instagram.com/api/graphql as Polaris.
 * @example await igGraphql('container', { media_id }, session, opts)
 */
export async function igGraphql(kind, variables, session, opts = {}) {
  const auth = await requireIgAuth(opts)
  const fetchImpl = opts.fetchImpl || fetch
  const friendlyName = FRIENDLY[kind]
  const docId = DOC_IDS[kind]
  if (!friendlyName || !docId) {
    throw new Error(`operação GraphQL desconhecida: ${kind}`)
  }
  const referer = session.url || `${IG_ORIGIN}/`
  const response = await timedFetch(
    fetchImpl,
    `${IG_ORIGIN}/api/graphql`,
    {
      method: 'POST',
      headers: baseHeaders(auth, {
        'content-type': 'application/x-www-form-urlencoded',
        referer,
        'x-csrftoken': session.csrf || auth.csrf || '',
        'x-fb-friendly-name': friendlyName,
        'x-fb-lsd': session.lsd || '',
      }),
      body: graphqlBody(session, friendlyName, docId, variables),
    },
    opts.timeoutMs ?? DEFAULT_TIMEOUT_MS,
  )
  const raw = await response.text()
  throwIfExpired(response, raw)
  const json = parseGraphqlJson(raw)
  if (!response.ok) throw new IgHttpError(response.status, '/api/graphql')
  if (!json) throw new Error('resposta GraphQL inválida')
  if (Array.isArray(json.errors) && json.errors.length && !json.data) {
    const message = json.errors[0]?.message || 'erro GraphQL'
    throw new Error(message)
  }
  return json
}

export function wrapNetwork(error, url) {
  if (error instanceof IgHttpError) throw error
  if (error?.message === SESSION_EXPIRED_MESSAGE) throw error
  if (error instanceof Error && error.message && !isNetworkError(error)) throw error
  if (isNetworkError(error)) {
    throw new Error(`Instagram indisponível em ${url}`, { cause: error })
  }
  throw error
}
