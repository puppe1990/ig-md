import assert from 'node:assert/strict'
import test from 'node:test'

import { fetchProfilePosts } from '../src/posts.js'
import {
  feedNode,
  feedPayload,
  igFetchFake,
  reelHtml,
  threadOpts,
  writeIgConfig,
} from './factories.js'

async function authed(fetchImpl) {
  const configPath = await writeIgConfig({ cookie: 'csrftoken=testcsrf; sessionid=s' })
  return threadOpts(fetchImpl, configPath)
}

test('fetchProfilePosts maps the first grid page from PolarisProfilePostsQuery', async () => {
  const photo = feedNode({
    code: 'DW4vveRluEo',
    pk: '3871053850233725224',
    caption: 'Atualizando 2026',
    product_type: 'feed',
    comment_count: 8,
    like_count: 70,
    taken_at: 1775685601,
  })
  const reel = feedNode({
    code: 'DNYHBPERM5J',
    pk: '2',
    caption: 'clip',
    product_type: 'clips',
    comment_count: 0,
    like_count: 3,
    taken_at: 1775000000,
  })
  const fetchImpl = igFetchFake({
    html: reelHtml({ username: 'preta.1961' }),
    posts: feedPayload([photo, reel]),
  })
  const result = await fetchProfilePosts('@preta.1961', await authed(fetchImpl))
  assert.equal(result.username, 'preta.1961')
  assert.equal(result.truncated, false)
  assert.equal(result.posts.length, 2)
  assert.equal(result.posts[0].shortcode, 'DW4vveRluEo')
  assert.equal(result.posts[0].url, 'https://www.instagram.com/p/DW4vveRluEo/')
  assert.equal(result.posts[0].caption, 'Atualizando 2026')
  assert.equal(result.posts[0].commentCount, 8)
  assert.equal(result.posts[1].url, 'https://www.instagram.com/reels/DNYHBPERM5J/')
  const first = fetchImpl.calls.find((call) => call.friendly === 'PolarisProfilePostsQuery')
  assert.equal(first.variables.username, 'preta.1961')
  assert.equal(first.variables.data.count, 12)
})

test('fetchProfilePosts paginates with PolarisProfilePostsTabContentQuery_connection', async () => {
  const first = feedNode({ code: 'FirstPost12a' })
  const second = feedNode({ code: 'SecondPost12' })
  const third = feedNode({ code: 'ThirdPost12x' })
  const fetchImpl = igFetchFake({
    html: reelHtml({ username: 'preta.1961' }),
    posts: feedPayload([first], { cursor: 'CURSOR', hasNext: true }),
    postsPage: feedPayload([second, third], { hasNext: false }),
  })
  const result = await fetchProfilePosts('https://www.instagram.com/preta.1961/', {
    ...(await authed(fetchImpl)),
    limit: 2,
  })
  assert.equal(result.posts.length, 2)
  assert.equal(result.posts[0].shortcode, 'FirstPost12a')
  assert.equal(result.posts[1].shortcode, 'SecondPost12')
  assert.equal(result.truncated, true)
  const page = fetchImpl.calls.find(
    (call) => call.friendly === 'PolarisProfilePostsTabContentQuery_connection',
  )
  assert.equal(page.variables.after, 'CURSOR')
  assert.equal(page.variables.username, 'preta.1961')
  assert.equal(page.variables.first, 12)
})
