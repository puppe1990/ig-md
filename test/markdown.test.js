import assert from 'node:assert/strict'
import test from 'node:test'

import { renderMarkdown } from '../src/markdown.js'

const thread = {
  meta: {
    title: 'studio.on Instagram: "reel"',
    channel: 'studio.on',
    url: 'https://www.instagram.com/reels/Dfsg3wupalP/',
    shortcode: 'Dfsg3wupalP',
  },
  comments: [
    {
      username: 'alice',
      createdAt: 1733000000,
      likes: 3,
      text: 'primeiro',
      replies: [{ username: 'bob', createdAt: 1733000100, likes: 1, text: 'resposta' }],
    },
  ],
  declaredCount: 42,
  truncated: false,
  sort: 'top',
}

test('renderMarkdown writes the Portuguese header and quoted replies', () => {
  const md = renderMarkdown(thread)
  assert.match(md, /^# studio.on Instagram: "reel" — comentários/)
  assert.match(md, /- Canal: studio.on/)
  assert.match(md, /- Fonte: https:\/\/www.instagram.com\/reels\/Dfsg3wupalP\//)
  assert.match(md, /- Ordem: principais/)
  assert.match(md, /- Comentários: 42/)
  assert.match(md, /### @alice/)
  assert.match(md, /primeiro/)
  assert.match(md, /\*\*@bob/)
  assert.match(md, /> resposta/)
})

test('renderMarkdown marks a truncated capture with the declared total', () => {
  const md = renderMarkdown({ ...thread, truncated: true, comments: thread.comments })
  assert.match(md, /Comentários: 1 \(Instagram informa 42\)/)
})
