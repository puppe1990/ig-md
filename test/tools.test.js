import assert from 'node:assert/strict'
import test from 'node:test'

import { igComments, igProfilePosts } from '../src/tools.js'
import {
  commentNode,
  connectionPayload,
  feedNode,
  feedPayload,
  igFetchFake,
  popoverPayload,
  reelHtml,
  writeIgConfig,
} from './factories.js'

async function deps() {
  const fetchImpl = igFetchFake({
    html: reelHtml({ username: 'studio.on' }),
    popover: popoverPayload(1),
    container: connectionPayload([
      commentNode({ pk: '1', username: 'alice', text: 'oi', child_comment_count: 0 }),
    ]),
  })
  const configPath = await writeIgConfig({ cookie: 'csrftoken=x; sessionid=s' })
  return { fetchImpl, configPath, env: {} }
}

test('igComments defaults to a markdown envelope', async () => {
  const result = await igComments({ url: 'Dfsg3wupalP' }, await deps())
  assert.equal(result.format, 'markdown')
  assert.match(result.markdown, /— comentários/)
})

test('igComments format json returns the yt-md document', async () => {
  const result = await igComments({ url: 'Dfsg3wupalP', format: 'json' }, await deps())
  assert.equal(result.mode, 'api')
  assert.equal(result.data[0].author, '@alice')
  assert.equal(result.shortcode, 'Dfsg3wupalP')
})

test('igProfilePosts lists the profile grid', async () => {
  const fetchImpl = igFetchFake({
    html: reelHtml({ username: 'preta.1961' }),
    posts: feedPayload([
      feedNode({ code: 'DW4vveRluEo', product_type: 'feed' }),
      feedNode({ code: 'DNYHBPERM5J', product_type: 'clips' }),
    ]),
  })
  const configPath = await writeIgConfig({ cookie: 'csrftoken=x; sessionid=s' })
  const result = await igProfilePosts({ url: '@preta.1961' }, { fetchImpl, configPath, env: {} })
  assert.equal(result.username, 'preta.1961')
  assert.equal(result.truncated, false)
  assert.equal(result.posts.length, 2)
  assert.equal(result.posts[0].shortcode, 'DW4vveRluEo')
  assert.equal(result.posts[1].url, 'https://www.instagram.com/reels/DNYHBPERM5J/')
})
