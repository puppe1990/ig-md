#!/usr/bin/env node

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { pathToFileURL } from 'node:url'
import { z } from 'zod'

import { igComments, igProfilePosts } from './tools.js'

export function buildTools(deps = {}) {
  const opts = () => ({
    fetchImpl: deps.fetchImpl,
    configPath: deps.configPath,
    env: deps.env,
  })
  return [
    {
      name: 'ig_comments',
      description:
        'Comentários de um reel/post do Instagram. format markdown (padrão) ou json no estilo yt-md.',
      schema: {
        url: z.string().describe('URL instagram.com/reel(s)|/p/|/tv/ ou shortcode'),
        format: z
          .enum(['markdown', 'json'])
          .optional()
          .describe('markdown padrão; json estilo yt-md'),
        sort: z.enum(['top', 'newest']).optional().describe('top (principais) ou newest'),
        limit: z.number().int().positive().optional().describe('para a paginação após N threads'),
        replies: z.boolean().optional().describe('buscar respostas; padrão true'),
      },
      run: async (args) => igComments(args, opts()),
    },
    {
      name: 'ig_profile_posts',
      description:
        'Lista os posts do grid de um perfil Instagram (@usuario ou URL instagram.com/{usuario}).',
      schema: {
        url: z.string().describe('URL instagram.com/{usuario} ou @usuario'),
        limit: z.number().int().positive().optional().describe('para a grade após N posts'),
      },
      run: async (args) => igProfilePosts(args, opts()),
    },
  ]
}

export const TOOLS = buildTools()

function asToolResult(data) {
  return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] }
}

function asToolError(error) {
  return { content: [{ type: 'text', text: error.message }], isError: true }
}

function registerIgTool(server, tool) {
  server.tool(tool.name, tool.description, tool.schema, async (args) => {
    try {
      return asToolResult(await tool.run(args))
    } catch (error) {
      return asToolError(error)
    }
  })
}

/** Stdio MCP with ig_comments and ig_profile_posts. Inject fetchImpl in tests.
 * @example createServer({ fetchImpl, configPath, env: {} })
 */
export function createServer(deps = {}) {
  const server = new McpServer({ name: 'ig-md', version: '1.0.0' })
  for (const tool of buildTools(deps)) registerIgTool(server, tool)
  return server
}

async function main() {
  const server = createServer()
  const transport = new StdioServerTransport()
  await server.connect(transport)
  console.error('ig-md MCP Server running on stdio')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(console.error)
}
