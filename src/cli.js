#!/usr/bin/env node

import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { fetchCommentThread } from './comments.js'
import { fetchProfilePosts } from './posts.js'
import { parseProfile } from './profile.js'
import { renderThread } from './tools.js'

const HELP = `ig-md — comentários de reel/post do Instagram em markdown ou JSON

Uso:
  ig-md <url|shortcode|@usuario> [--json] [-o FILE|DIR] [--sort top|newest] [--limit N] [--sleep S] [--no-replies]

Auth: IG_COOKIE ou ~/.config/instagram/config.json (0600).
`

export function parseIgArgv(argv) {
  const args = []
  const flags = { json: false, replies: true }
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i]
    if (token === '--help' || token === '-h') {
      flags.help = true
      continue
    }
    if (token === '--json') {
      flags.json = true
      continue
    }
    if (token === '--no-replies') {
      flags.replies = false
      continue
    }
    if (token === '-o' || token === '--output') {
      flags.output = argv[i + 1]
      i += 1
      continue
    }
    if (token === '--sort') {
      flags.sort = argv[i + 1]
      i += 1
      continue
    }
    if (token === '--limit') {
      flags.limit = argv[i + 1]
      i += 1
      continue
    }
    if (token === '--sleep') {
      flags.sleep = argv[i + 1]
      i += 1
      continue
    }
    if (token.startsWith('-')) {
      throw new Error(`flag desconhecida: ${token}`)
    }
    args.push(token)
  }
  return { args, flags }
}

function parseLimit(raw) {
  if (raw == null || raw === '') return undefined
  if (!/^[1-9]\d*$/.test(String(raw))) {
    throw new Error(`limit inválido: ${raw} (esperado inteiro positivo)`)
  }
  return Number(raw)
}

function parseSort(raw) {
  if (raw == null || raw === '') return 'top'
  if (raw !== 'top' && raw !== 'newest') {
    throw new Error(`sort inválido: ${raw} (esperado top ou newest)`)
  }
  return raw
}

function parseSleep(raw) {
  if (raw == null || raw === '') return 0
  if (!/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(String(raw))) {
    throw new Error(`sleep inválido: ${raw} (esperado segundos)`)
  }
  return Number(raw)
}

function delay(seconds, sleeper) {
  if (!(seconds > 0)) return undefined
  if (sleeper) return sleeper(seconds)
  return new Promise((resolve) => setTimeout(resolve, seconds * 1000))
}

function commentOpts(flags, io) {
  return {
    fetchImpl: io.fetchImpl,
    env: io.env,
    configPath: io.configPath,
    sort: parseSort(flags.sort),
    replies: flags.replies,
  }
}

async function dumpOnePost(post, index, total, dir, flags, opts, io) {
  const ext = flags.json ? '.json' : '.md'
  const path = join(dir, `${post.shortcode}${ext}`)
  const label = `${index + 1}/${total} ${post.shortcode}`
  if (existsSync(path)) {
    io.stdout.write(`pulo ${label} já existe\n`)
    return
  }
  const thread = await fetchCommentThread(post.shortcode, opts)
  await writeFile(path, renderThread(thread, flags.json ? 'json' : 'markdown'))
  io.stdout.write(`ok ${label}\n`)
}

async function dumpProfile(input, flags, io) {
  const listed = await fetchProfilePosts(input, {
    fetchImpl: io.fetchImpl,
    env: io.env,
    configPath: io.configPath,
    limit: parseLimit(flags.limit),
  })
  const dir = flags.output || listed.username
  await mkdir(dir, { recursive: true })
  io.stdout.write(`listados ${listed.posts.length} posts de @${listed.username}\n`)
  const opts = commentOpts(flags, io)
  const total = listed.posts.length
  const pause = parseSleep(flags.sleep)
  for (let i = 0; i < total; i += 1) {
    await dumpOnePost(listed.posts[i], i, total, dir, flags, opts, io)
    await delay(pause, io.sleeper)
  }
}

export async function runCli(
  argv,
  {
    fetchImpl,
    env = process.env,
    configPath,
    stdout = process.stdout,
    stderr = process.stderr,
    sleeper,
  } = {},
) {
  try {
    const { args, flags } = parseIgArgv(argv)
    if (flags.help || args.length === 0) {
      stderr.write(HELP)
      return flags.help || args.length === 0 ? 0 : 1
    }
    const io = { fetchImpl, env, configPath, stdout, sleeper }
    if (parseProfile(args[0])) {
      await dumpProfile(args[0], flags, io)
      return 0
    }
    const thread = await fetchCommentThread(args[0], {
      ...commentOpts(flags, io),
      limit: parseLimit(flags.limit),
    })
    const body = renderThread(thread, flags.json ? 'json' : 'markdown')
    if (flags.output) {
      await writeFile(flags.output, body)
    } else {
      stdout.write(body)
    }
    return 0
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    stderr.write(`${message}\n`)
    if (message.startsWith('flag desconhecida') || message === 'comando desconhecido') {
      stderr.write(HELP)
    }
    return 1
  }
}

async function main() {
  const code = await runCli(process.argv.slice(2))
  process.exit(code)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main()
}
