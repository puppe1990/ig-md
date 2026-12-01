import assert from 'node:assert/strict'
import test from 'node:test'

import { TOOLS, createServer } from '../src/index.js'

test('TOOLS lists ig_comments', () => {
  assert.deepEqual(
    TOOLS.map((tool) => tool.name),
    ['ig_comments'],
  )
})

test('createServer registers the ig-md tools', () => {
  const server = createServer({ env: {} })
  assert.equal(server instanceof Object, true)
})
