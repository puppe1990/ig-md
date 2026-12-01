import assert from 'node:assert/strict'
import test from 'node:test'

import { IgHttpError, igGraphql, loadIgPage, wrapNetwork } from '../src/client.js'
import { SESSION_EXPIRED_MESSAGE } from '../src/constants.js'
import { htmlResponse, igFetchFake, jsonResponse, reelHtml, writeIgConfig } from './factories.js'

test('loadIgPage returns tokens from the reel HTML', async () => {
  const configPath = await writeIgConfig({ cookie: 'csrftoken=pagecsrf; sessionid=s' })
  const fetchImpl = igFetchFake({ html: reelHtml({ csrf: 'pagecsrf', dtsg: 'AQzTok' }) })
  const session = await loadIgPage('https://www.instagram.com/reels/Dfsg3wupalP/', {
    fetchImpl,
    configPath,
    env: {},
  })
  assert.equal(session.csrf, 'pagecsrf')
  assert.equal(session.dtsg, 'AQzTok')
  assert.equal(session.channel, 'studio.on')
})

test('loadIgPage maps login HTML to the session expired message', async () => {
  const configPath = await writeIgConfig({ cookie: 'csrftoken=x; sessionid=s' })
  const fetchImpl = async () =>
    htmlResponse('<html></html>', {
      url: 'https://www.instagram.com/accounts/login/',
    })
  await assert.rejects(
    () =>
      loadIgPage('https://www.instagram.com/reels/Dfsg3wupalP/', {
        fetchImpl,
        configPath,
        env: {},
      }),
    (error) => error.message === SESSION_EXPIRED_MESSAGE,
  )
})

test('igGraphql strips the for (;;); prefix and returns data', async () => {
  const configPath = await writeIgConfig({ cookie: 'csrftoken=x; sessionid=s' })
  const fetchImpl = igFetchFake({
    html: reelHtml(),
    popover: `for (;;);${JSON.stringify({ data: { fetch__XDTMediaDict: { comment_count: 12 } } })}`,
  })
  const session = await loadIgPage('https://www.instagram.com/reels/Dfsg3wupalP/', {
    fetchImpl,
    configPath,
    env: {},
  })
  const json = await igGraphql('popover', { media_id: '1' }, session, {
    fetchImpl,
    configPath,
    env: {},
  })
  assert.equal(json.data.fetch__XDTMediaDict.comment_count, 12)
})

test('igGraphql throws HTTP status path on a failed GraphQL POST', async () => {
  const configPath = await writeIgConfig({ cookie: 'csrftoken=x; sessionid=s' })
  const fetchImpl = igFetchFake({
    html: reelHtml(),
    popover: jsonResponse({ data: {} }, 500),
  })
  const session = await loadIgPage('https://www.instagram.com/reels/Dfsg3wupalP/', {
    fetchImpl,
    configPath,
    env: {},
  })
  await assert.rejects(
    () => igGraphql('popover', { media_id: '1' }, session, { fetchImpl, configPath, env: {} }),
    (error) => error instanceof IgHttpError && error.message === 'HTTP 500 /api/graphql',
  )
})

test('wrapNetwork maps fetch TypeError to Instagram indisponível', () => {
  assert.throws(
    () => wrapNetwork(new TypeError('fetch failed'), 'https://www.instagram.com/reels/x/'),
    (error) => error.message === 'Instagram indisponível em https://www.instagram.com/reels/x/',
  )
})
