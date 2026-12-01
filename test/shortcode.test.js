import assert from 'node:assert/strict'
import test from 'node:test'

import { canonicalUrl, parseShortcode, profileUrl, shortcodeToMediaId } from '../src/shortcode.js'

test('parseShortcode accepts reel, reels, p, tv and a bare shortcode', () => {
  assert.equal(parseShortcode('https://www.instagram.com/reels/Dfsg3wupalP/'), 'Dfsg3wupalP')
  assert.equal(parseShortcode('https://www.instagram.com/reel/Dfsg3wupalP'), 'Dfsg3wupalP')
  assert.equal(parseShortcode('https://www.instagram.com/p/ABCDefghijk/'), 'ABCDefghijk')
  assert.equal(parseShortcode('https://www.instagram.com/tv/AbCdEfGhIjK/'), 'AbCdEfGhIjK')
  assert.equal(parseShortcode('Dfsg3wupalP'), 'Dfsg3wupalP')
})

test('parseShortcode throws the expected form for junk', async () => {
  await assert.rejects(
    async () => parseShortcode('https://youtube.com/watch?v=TtOoLanFzGw'),
    (error) => /shortcode inválido/.test(error.message),
  )
})

test('shortcodeToMediaId maps the captured reel alphabet', () => {
  assert.equal(shortcodeToMediaId('Dfsg3wupalP'), '4029740335971543375')
})

test('canonicalUrl and profileUrl are instagram.com paths', () => {
  assert.equal(canonicalUrl('Dfsg3wupalP'), 'https://www.instagram.com/reels/Dfsg3wupalP/')
  assert.equal(profileUrl('studio.on'), 'https://www.instagram.com/studio.on/')
})
