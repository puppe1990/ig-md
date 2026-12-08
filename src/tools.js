import { fetchCommentThread } from './comments.js'
import { renderJson, renderJsonText } from './json.js'
import { renderMarkdown } from './markdown.js'
import { fetchProfilePosts } from './posts.js'

function optionsFromArgs(args, opts) {
  return {
    fetchImpl: opts.fetchImpl,
    configPath: opts.configPath,
    env: opts.env,
    sort: args.sort,
    limit: args.limit,
    replies: args.replies,
  }
}

/** Comments for one reel/post. format markdown (default) or json.
 * @example await igComments({ url, format: 'json' }, opts)
 */
export async function igComments(args, opts = {}) {
  const thread = await fetchCommentThread(args.url, optionsFromArgs(args, opts))
  if (args.format === 'json') return renderJson(thread)
  return { format: 'markdown', markdown: renderMarkdown(thread) }
}

export function renderThread(thread, format) {
  if (format === 'json') return renderJsonText(thread)
  return renderMarkdown(thread)
}

/** Profile grid posts. limit cuts the timeline.
 * @example await igProfilePosts({ url: '@preta.1961' }, opts)
 */
export async function igProfilePosts(args, opts = {}) {
  return fetchProfilePosts(args.url, {
    fetchImpl: opts.fetchImpl,
    configPath: opts.configPath,
    env: opts.env,
    limit: args.limit,
  })
}
