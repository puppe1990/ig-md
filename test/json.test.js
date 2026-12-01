import assert from 'node:assert/strict'
import test from 'node:test'

import { renderJson } from '../src/json.js'

const now = new Date('2026-12-01T23:00:00.000Z')

const thread = {
  meta: {
    url: 'https://www.instagram.com/reels/Dfsg3wupalP/',
    shortcode: 'Dfsg3wupalP',
    mediaId: '4029740335971543375',
    title: 'studio.on Instagram: "reel"',
  },
  comments: [
    {
      id: '111',
      username: 'alice',
      createdAt: 1733000000,
      likes: 3,
      text: 'primeiro',
      replies: [
        {
          id: '222',
          username: 'bob',
          createdAt: 1733000100,
          likes: 0,
          text: 'resposta',
        },
      ],
    },
  ],
  declaredCount: 42,
  truncated: false,
}

test('renderJson matches the yt-md comments document shape', () => {
  const doc = renderJson(thread, { now })
  assert.equal(doc.url, thread.meta.url)
  assert.equal(doc.shortcode, 'Dfsg3wupalP')
  assert.equal(doc.mediaId, '4029740335971543375')
  assert.equal(doc.collectedAt, now.toISOString())
  assert.equal(doc.mode, 'api')
  assert.equal(doc.truncated, false)
  assert.equal(doc.totalThreads, 1)
  assert.equal(doc.totalReplies, 1)
  assert.equal(doc.visibleCommentCount, null)
  assert.equal(doc.expectedCommentCount, 42)
  const item = doc.data[0]
  assert.equal(item.index, 1)
  assert.equal(item.author, '@alice')
  assert.equal(item.authorChannelUrl, 'https://www.instagram.com/alice/')
  assert.equal(item.likes, '3')
  assert.equal(item.isReply, false)
  assert.equal(item.repliesCount, 1)
  const reply = item.replies[0]
  assert.equal(reply.author, '@bob')
  assert.equal(reply.likes, '0')
  assert.equal(reply.parentCommentId, '111')
  assert.equal(reply.parentAuthor, '@alice')
  assert.equal(reply.parentContentPreview, 'primeiro')
  assert.equal(reply.replyIndex, 1)
  assert.equal(reply.isReply, true)
})

test('renderJson cuts parentContentPreview at 179 UTF-16 units', () => {
  const long = 'á'.repeat(200)
  const doc = renderJson(
    {
      ...thread,
      comments: [
        {
          id: '1',
          username: 'alice',
          createdAt: 1,
          likes: 0,
          text: long,
          replies: [{ id: '2', username: 'bob', createdAt: 2, likes: 0, text: 'ok' }],
        },
      ],
    },
    { now },
  )
  const preview = doc.data[0].replies[0].parentContentPreview
  assert.equal(preview.endsWith('...'), true)
  assert.equal(Buffer.from(preview.slice(0, -3), 'utf16le').length / 2, 179)
})
