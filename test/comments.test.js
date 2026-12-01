import assert from 'node:assert/strict'
import test from 'node:test'

import { fetchCommentThread } from '../src/comments.js'
import { MISSING_CONFIG_MESSAGE } from '../src/config.js'
import {
  commentNode,
  connectionPayload,
  igFetchFake,
  popoverPayload,
  reelHtml,
  threadOpts,
  writeIgConfig,
} from './factories.js'

const URL = 'https://www.instagram.com/reels/Dfsg3wupalP/'

async function authed(fetchImpl) {
  const configPath = await writeIgConfig({ cookie: 'csrftoken=testcsrf; sessionid=s' })
  return threadOpts(fetchImpl, configPath)
}

test('fetchCommentThread maps parents and nested replies from GraphQL', async () => {
  const parent = commentNode({
    pk: '111',
    username: 'alice',
    text: 'primeiro',
    comment_like_count: 3,
    child_comment_count: 1,
  })
  const reply = commentNode({
    pk: '222',
    username: 'bob',
    text: 'resposta',
    parent_comment_id: '111',
    comment_like_count: 1,
  })
  const fetchImpl = igFetchFake({
    html: reelHtml({ username: 'studio.on', title: 'studio.on Instagram: &quot;reel&quot;' }),
    popover: popoverPayload(42),
    container: connectionPayload([parent]),
    child: connectionPayload([reply], { kind: 'child' }),
  })
  const thread = await fetchCommentThread(URL, await authed(fetchImpl))
  assert.equal(thread.meta.shortcode, 'Dfsg3wupalP')
  assert.equal(thread.meta.mediaId, '4029740335971543375')
  assert.equal(thread.meta.channel, 'studio.on')
  assert.equal(thread.declaredCount, 42)
  assert.equal(thread.truncated, false)
  assert.equal(thread.comments.length, 1)
  assert.equal(thread.comments[0].username, 'alice')
  assert.equal(thread.comments[0].replies[0].username, 'bob')
  assert.equal(thread.comments[0].replies[0].text, 'resposta')
})

test('fetchCommentThread paginates parents and honors limit', async () => {
  const first = commentNode({ pk: '1', username: 'one', text: 'a' })
  const second = commentNode({ pk: '2', username: 'two', text: 'b' })
  const third = commentNode({ pk: '3', username: 'three', text: 'c' })
  const fetchImpl = igFetchFake({
    html: reelHtml(),
    popover: popoverPayload(9),
    container: connectionPayload([first], { cursor: 'CURSOR', hasNext: true }),
    pagination: connectionPayload([second, third], { hasNext: true }),
  })
  const thread = await fetchCommentThread(URL, {
    ...(await authed(fetchImpl)),
    limit: 2,
    replies: false,
  })
  assert.equal(thread.comments.length, 2)
  assert.equal(thread.comments[0].username, 'one')
  assert.equal(thread.comments[1].username, 'two')
  assert.equal(thread.truncated, true)
  const pagination = fetchImpl.calls.find(
    (call) => call.friendly === 'PolarisPostCommentsPaginationQuery',
  )
  assert.equal(pagination.variables.sort_order, 'popular')
  assert.equal(pagination.variables.after, 'CURSOR')
})

test('fetchCommentThread newest sends sort_order recent on pagination', async () => {
  const fetchImpl = igFetchFake({
    html: reelHtml(),
    popover: popoverPayload(3),
    container: connectionPayload([commentNode({ pk: '1' })], { cursor: 'C', hasNext: true }),
    pagination: connectionPayload([commentNode({ pk: '2' })]),
  })
  const thread = await fetchCommentThread(URL, {
    ...(await authed(fetchImpl)),
    sort: 'newest',
    replies: false,
  })
  assert.equal(thread.sort, 'newest')
  const pagination = fetchImpl.calls.find(
    (call) => call.friendly === 'PolarisPostCommentsPaginationQuery',
  )
  assert.equal(pagination.variables.sort_order, 'recent')
})

test('fetchCommentThread --no-replies skips the child GraphQL', async () => {
  const parent = commentNode({ pk: '9', child_comment_count: 4, username: 'alice' })
  const fetchImpl = igFetchFake({
    html: reelHtml(),
    popover: popoverPayload(1),
    container: connectionPayload([parent]),
  })
  const thread = await fetchCommentThread(URL, {
    ...(await authed(fetchImpl)),
    replies: false,
  })
  assert.equal(thread.comments[0].replies.length, 0)
  assert.equal(
    fetchImpl.calls.some((call) => call.friendly === 'PolarisPostChildCommentsQuery'),
    false,
  )
})

test('fetchCommentThread throws the configure message without a cookie', async () => {
  await assert.rejects(
    () => fetchCommentThread(URL, { env: {}, configPath: '/tmp/ig-md-missing-config.json' }),
    (error) => error.message === MISSING_CONFIG_MESSAGE,
  )
})
