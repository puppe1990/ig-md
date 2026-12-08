import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { faker } from '@faker-js/faker'

import { FRIENDLY } from '../src/constants.js'

faker.seed(20261201)

export async function writeIgConfig(payload) {
  const dir = await mkdtemp(join(tmpdir(), 'ig-md-'))
  const configPath = join(dir, 'config.json')
  await writeFile(configPath, `${JSON.stringify(payload)}\n`, { mode: 0o600 })
  return configPath
}

export function fakeUsername() {
  return (
    faker.internet
      .username()
      .toLowerCase()
      .replace(/[^a-z0-9._]/g, '')
      .slice(0, 20) || 'iguser'
  )
}

export function commentNode(overrides = {}) {
  const username = overrides.username ?? fakeUsername()
  const userId = overrides.userId ?? String(faker.number.int({ min: 1e6, max: 9e8 }))
  const pk = overrides.pk ?? String(faker.number.int({ min: 1e9, max: 9e12 }))
  return {
    pk,
    id: overrides.id ?? pk,
    text: overrides.text ?? faker.lorem.sentence(),
    created_at: overrides.created_at ?? 1733000000,
    comment_like_count: overrides.comment_like_count ?? faker.number.int({ min: 0, max: 40 }),
    child_comment_count: overrides.child_comment_count ?? 0,
    parent_comment_id: overrides.parent_comment_id ?? null,
    user: {
      username,
      id: userId,
      pk: userId,
    },
  }
}

export function feedNode(overrides = {}) {
  const code = overrides.code ?? faker.string.alphanumeric({ length: 11 })
  const pk = overrides.pk ?? String(faker.number.int({ min: 1e12, max: 9e15 }))
  return {
    code,
    pk,
    id: overrides.id ?? `${pk}_1`,
    caption: { text: overrides.caption ?? faker.lorem.sentence() },
    taken_at: overrides.taken_at ?? 1775685601,
    product_type: overrides.product_type ?? 'feed',
    media_type: overrides.media_type ?? 1,
    comment_count: overrides.comment_count ?? 0,
    like_count: overrides.like_count ?? 0,
    user: {
      pk: overrides.userId ?? '529026681',
      username: overrides.username ?? 'preta.1961',
    },
  }
}

export function feedPayload(nodes, { cursor = null, hasNext = false } = {}) {
  return {
    data: {
      xdt_api__v1__feed__user_timeline_graphql_connection: {
        edges: nodes.map((node) => ({ node })),
        page_info: {
          end_cursor: cursor,
          has_next_page: hasNext,
          has_previous_page: false,
          start_cursor: null,
        },
      },
    },
  }
}

export function connectionPayload(nodes, { cursor = null, hasNext = false, kind = 'parent' } = {}) {
  const connection = {
    edges: nodes.map((node) => ({ node })),
    page_info: { end_cursor: cursor, has_next_page: hasNext },
  }
  if (kind === 'child') {
    return { data: { fetch__XIGComment: { child_comments_connection: connection } } }
  }
  return { data: { comments_media: { comments_connection: connection } } }
}

export function popoverPayload(count) {
  return { data: { fetch__XDTMediaDict: { comment_count: count } } }
}

export function reelHtml({
  csrf = 'testcsrf',
  lsd = 'testlsd',
  dtsg = 'AQzTestToken',
  title = 'studio.on Instagram: &quot;reel title&quot;',
  username = 'studio.on',
} = {}) {
  return `<!doctype html>
<html>
<head>
<meta property="og:title" content="${title}">
</head>
<body>
<script>
({"csrf_token":"${csrf}"});
({"LSD",[],{"token":"${lsd}"}});
({"DTSGInitialData",[],{"token":"${dtsg}"}});
({"owner":{"id":"294859606","username":"${username}"}});
</script>
</body>
</html>`
}

export function jsonResponse(body, status = 200) {
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

export function htmlResponse(html, { status = 200, url } = {}) {
  const response = new Response(html, { status, headers: { 'content-type': 'text/html' } })
  if (url) Object.defineProperty(response, 'url', { value: url })
  return response
}

function payloadFor(kind, routes, ctx) {
  const value = routes[kind]
  if (typeof value === 'function') return value(ctx)
  return value
}

/** Fake Instagram web GraphQL. Routes by GET HTML vs friendly_name.
 * @example igFetchFake({ html, popover, container, child })
 */
export function igFetchFake(routes = {}) {
  const calls = []
  const fetchImpl = async (url, init = {}) => {
    const parsed = new URL(String(url))
    const method = (init.method || 'GET').toUpperCase()
    const params = new URLSearchParams(init.body || '')
    const friendly = params.get('fb_api_req_friendly_name')
    const variables = params.get('variables') ? JSON.parse(params.get('variables')) : {}
    const ctx = { method, parsed, init, friendly, variables, params }
    calls.push(ctx)
    if (method === 'GET') {
      if (routes.htmlResponse) return routes.htmlResponse(ctx)
      return htmlResponse(routes.html ?? reelHtml(), { url: String(url) })
    }
    if (parsed.pathname === '/api/graphql') {
      const kind = Object.keys(FRIENDLY).find((key) => FRIENDLY[key] === friendly)
      const payload = payloadFor(kind, routes, ctx)
      if (payload == null) return jsonResponse({ error: `unexpected ${friendly}` }, 599)
      if (payload instanceof Response) return payload
      const raw = typeof payload === 'string' ? payload : JSON.stringify(payload)
      return jsonResponse(raw)
    }
    return jsonResponse({ error: `unexpected ${method} ${parsed.pathname}` }, 599)
  }
  fetchImpl.calls = calls
  return fetchImpl
}

export function threadOpts(fetchImpl, configPath) {
  return { fetchImpl, configPath, env: {} }
}
