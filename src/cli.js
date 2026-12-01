#!/usr/bin/env node

import { writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

import { fetchCommentThread } from './comments.js'
import { renderThread } from './tools.js'

const HELP = `ig-md — comentários de reel/post do Instagram em markdown ou JSON

Uso:
  ig-md <url|shortcode> [--json] [-o FILE] [--sort top|newest] [--limit N] [--no-replies]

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

export async function runCli(
  argv,
  {
    fetchImpl,
    env = process.env,
    configPath,
    stdout = process.stdout,
    stderr = process.stderr,
  } = {},
) {
  try {
    const { args, flags } = parseIgArgv(argv)
    if (flags.help || args.length === 0) {
      stderr.write(HELP)
      return flags.help || args.length === 0 ? 0 : 1
    }
    const thread = await fetchCommentThread(args[0], {
      fetchImpl,
      env,
      configPath,
      sort: parseSort(flags.sort),
      limit: parseLimit(flags.limit),
      replies: flags.replies,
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
