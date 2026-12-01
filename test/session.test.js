import assert from 'node:assert/strict'
import test from 'node:test'

import { SESSION_EXPIRED_MESSAGE } from '../src/constants.js'
import { assertLoggedInPage, jazoestFromDtsg, parsePageTokens } from '../src/session.js'
import { reelHtml } from './factories.js'

test('jazoestFromDtsg is 2 plus the sum of char codes', () => {
  const token = 'AQz'
  const sum = [...token].reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
  assert.equal(jazoestFromDtsg(token), `2${sum}`)
})

test('parsePageTokens pulls csrf lsd dtsg title and owner username', () => {
  const html = reelHtml({
    csrf: 'pagecsrf',
    lsd: 'pagelsd',
    dtsg: 'AQzTok',
    title: 'studio.on Instagram: &quot;hello&quot;',
    username: 'studio.on',
  })
  const tokens = parsePageTokens(html)
  assert.equal(tokens.csrf, 'pagecsrf')
  assert.equal(tokens.lsd, 'pagelsd')
  assert.equal(tokens.dtsg, 'AQzTok')
  assert.equal(tokens.jazoest, jazoestFromDtsg('AQzTok'))
  assert.equal(tokens.title, 'studio.on Instagram: "hello"')
  assert.equal(tokens.channel, 'studio.on')
})

test('assertLoggedInPage throws on login redirect and require_login', () => {
  assert.throws(
    () =>
      assertLoggedInPage(
        '<html></html>',
        'https://www.instagram.com/accounts/login/?next=/reels/x/',
      ),
    (error) => error.message === SESSION_EXPIRED_MESSAGE,
  )
  assert.throws(
    () => assertLoggedInPage('{"require_login": true}', 'https://www.instagram.com/reels/x/'),
    (error) => error.message === SESSION_EXPIRED_MESSAGE,
  )
})
