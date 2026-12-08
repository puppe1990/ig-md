import assert from 'node:assert/strict'
import test from 'node:test'

import { parseProfile } from '../src/profile.js'

test('parseProfile reads @handle and profile URLs', () => {
  assert.equal(parseProfile('@preta.1961'), 'preta.1961')
  assert.equal(parseProfile('https://www.instagram.com/preta.1961'), 'preta.1961')
  assert.equal(parseProfile('https://www.instagram.com/preta.1961/'), 'preta.1961')
  assert.equal(
    parseProfile('https://www.instagram.com/gabrielabarivieira?hl=pt'),
    'gabrielabarivieira',
  )
})

test('parseProfile ignores reel, post and tv URLs', () => {
  assert.equal(parseProfile('https://www.instagram.com/reels/Dfsg3wupalP/'), null)
  assert.equal(parseProfile('https://www.instagram.com/p/Daswa4xlkmG/'), null)
  assert.equal(parseProfile('https://www.instagram.com/tv/AbCdEfGhIjK/'), null)
  assert.equal(parseProfile('Dfsg3wupalP'), null)
})

test('parseProfile rejects reserved paths and junk', () => {
  assert.equal(parseProfile('https://www.instagram.com/explore/'), null)
  assert.equal(parseProfile('https://www.instagram.com/reels/'), null)
  assert.equal(parseProfile('https://youtube.com/@a16z'), null)
  assert.equal(parseProfile(''), null)
})
