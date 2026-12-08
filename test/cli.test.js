import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import { parseIgArgv, runCli } from '../src/cli.js'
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

function io() {
  const chunks = []
  const errors = []
  return {
    chunks,
    errors,
    stdout: { write: (chunk) => chunks.push(chunk) },
    stderr: { write: (chunk) => errors.push(chunk) },
  }
}

test('parseIgArgv collects json output sort limit sleep and no-replies', () => {
  const parsed = parseIgArgv([
    'Dfsg3wupalP',
    '--json',
    '-o',
    'out.json',
    '--sort',
    'newest',
    '--limit',
    '5',
    '--sleep',
    '0.4',
    '--no-replies',
  ])
  assert.deepEqual(parsed.args, ['Dfsg3wupalP'])
  assert.equal(parsed.flags.json, true)
  assert.equal(parsed.flags.output, 'out.json')
  assert.equal(parsed.flags.sort, 'newest')
  assert.equal(parsed.flags.limit, '5')
  assert.equal(parsed.flags.sleep, '0.4')
  assert.equal(parsed.flags.replies, false)
})

test('runCli prints markdown by default and JSON with --json', async () => {
  const parent = commentNode({ pk: '1', username: 'alice', text: 'oi', child_comment_count: 0 })
  const fetchImpl = igFetchFake({
    html: reelHtml({ username: 'studio.on' }),
    popover: popoverPayload(1),
    container: connectionPayload([parent]),
  })
  const configPath = await writeIgConfig({ cookie: 'csrftoken=x; sessionid=s' })
  const md = io()
  const mdCode = await runCli(['Dfsg3wupalP'], {
    fetchImpl,
    configPath,
    env: {},
    ...md,
  })
  assert.equal(mdCode, 0)
  assert.match(md.chunks.join(''), /— comentários/)
  const jsonIo = io()
  const jsonCode = await runCli(['Dfsg3wupalP', '--json'], {
    fetchImpl,
    configPath,
    env: {},
    ...jsonIo,
  })
  assert.equal(jsonCode, 0)
  const doc = JSON.parse(jsonIo.chunks.join(''))
  assert.equal(doc.mode, 'api')
  assert.equal(doc.data[0].author, '@alice')
})

test('runCli -o writes the file instead of stdout', async () => {
  const fetchImpl = igFetchFake({
    html: reelHtml(),
    popover: popoverPayload(1),
    container: connectionPayload([commentNode({ pk: '1', username: 'alice', text: 'oi' })]),
  })
  const configPath = await writeIgConfig({ cookie: 'csrftoken=x; sessionid=s' })
  const dir = await mkdtemp(join(tmpdir(), 'ig-md-out-'))
  const output = join(dir, 'comments.md')
  const streams = io()
  const code = await runCli(['Dfsg3wupalP', '-o', output], {
    fetchImpl,
    configPath,
    env: {},
    ...streams,
  })
  assert.equal(code, 0)
  assert.equal(streams.chunks.join(''), '')
  const body = await readFile(output, 'utf8')
  assert.match(body, /@alice/)
})

test('runCli unknown flag exits 1 with help on stderr', async () => {
  const streams = io()
  const code = await runCli(['Dfsg3wupalP', '--nope'], { env: {}, ...streams })
  assert.equal(code, 1)
  assert.match(streams.errors.join(''), /flag desconhecida/)
  assert.match(streams.errors.join(''), /ig-md <url\|shortcode\|@usuario>/)
})

function profileDumpFake() {
  return igFetchFake({
    html: reelHtml({ username: 'preta.1961' }),
    posts: feedPayload([
      feedNode({ code: 'DW4vveRluEo', product_type: 'feed' }),
      feedNode({ code: 'DNYHBPERM5J', product_type: 'clips' }),
    ]),
    popover: popoverPayload(1),
    container: connectionPayload([
      commentNode({ pk: '1', username: 'alice', text: 'oi', child_comment_count: 0 }),
    ]),
  })
}

test('runCli dumps one comments file per profile post', async () => {
  const fetchImpl = profileDumpFake()
  const configPath = await writeIgConfig({ cookie: 'csrftoken=x; sessionid=s' })
  const dir = await mkdtemp(join(tmpdir(), 'ig-md-profile-'))
  const streams = io()
  const code = await runCli(['@preta.1961', '-o', dir], {
    fetchImpl,
    configPath,
    env: {},
    ...streams,
  })
  assert.equal(code, 0)
  const log = streams.chunks.join('')
  assert.match(log, /listados 2 posts de @preta\.1961/)
  assert.match(log, /ok 1\/2 DW4vveRluEo/)
  assert.match(log, /ok 2\/2 DNYHBPERM5J/)
  const first = await readFile(join(dir, 'DW4vveRluEo.md'), 'utf8')
  const second = await readFile(join(dir, 'DNYHBPERM5J.md'), 'utf8')
  assert.match(first, /@alice/)
  assert.match(second, /@alice/)
})

test('runCli profile dump skips an existing markdown file', async () => {
  const fetchImpl = profileDumpFake()
  const configPath = await writeIgConfig({ cookie: 'csrftoken=x; sessionid=s' })
  const dir = await mkdtemp(join(tmpdir(), 'ig-md-profile-skip-'))
  await writeFile(join(dir, 'DW4vveRluEo.md'), 'kept\n')
  const streams = io()
  const code = await runCli(['@preta.1961', '-o', dir], {
    fetchImpl,
    configPath,
    env: {},
    ...streams,
  })
  assert.equal(code, 0)
  assert.match(streams.chunks.join(''), /pulo 1\/2 DW4vveRluEo já existe/)
  assert.equal(await readFile(join(dir, 'DW4vveRluEo.md'), 'utf8'), 'kept\n')
  assert.match(await readFile(join(dir, 'DNYHBPERM5J.md'), 'utf8'), /@alice/)
})
