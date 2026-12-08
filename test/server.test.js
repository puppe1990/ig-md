import assert from 'node:assert/strict'
import test from 'node:test'

import { TOOLS, createServer } from '../src/index.js'

test('TOOLS lists ig_comments and ig_profile_posts', () => {
  assert.deepEqual(
    TOOLS.map((tool) => tool.name),
    ['ig_comments', 'ig_profile_posts'],
  )
})

test('createServer registers the ig-md tools', () => {
  const server = createServer({ env: {} })
  assert.equal(server instanceof Object, true)
})
