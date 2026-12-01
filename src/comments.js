import { igGraphql, loadIgPage, wrapNetwork } from './client.js'
import { PAGE_SIZE, RELAY_FLAGS } from './constants.js'
import { canonicalUrl, parseShortcode, shortcodeToMediaId } from './shortcode.js'

function mapNode(node) {
  const user = node?.user || {}
  return {
    id: String(node?.pk || node?.id || ''),
    text: node?.text || '',
    createdAt: node?.created_at ?? null,
    likes: node?.comment_like_count ?? 0,
    childCount: node?.child_comment_count || 0,
    parentId: node?.parent_comment_id || null,
    username: user.username || '',
    userId: user.id || user.pk || '',
    replies: [],
  }
}

function connectionOf(payload, kind) {
  if (kind === 'child') {
    return payload?.data?.fetch__XIGComment?.child_comments_connection
  }
  return payload?.data?.comments_media?.comments_connection
}

function edgesOf(connection) {
  return (connection?.edges || []).map((edge) => mapNode(edge.node))
}

async function collectParents(session, mediaId, sortOrder, limit, opts) {
  const first = await igGraphql('container', { media_id: mediaId, ...RELAY_FLAGS }, session, opts)
  let connection = connectionOf(first, 'container')
  const comments = edgesOf(connection)
  let cursor = connection?.page_info?.end_cursor
  let hasNext = connection?.page_info?.has_next_page === true

  while (comments.length < limit && hasNext && cursor) {
    const page = await igGraphql(
      'pagination',
      {
        after: cursor,
        first: PAGE_SIZE,
        is_mobile_web: false,
        liked_by_author_badge_enabled: false,
        media_id: mediaId,
        sort_order: sortOrder,
        ...RELAY_FLAGS,
      },
      session,
      opts,
    )
    connection = connectionOf(page, 'pagination')
    comments.push(...edgesOf(connection))
    cursor = connection?.page_info?.end_cursor
    hasNext = connection?.page_info?.has_next_page === true
  }

  return { comments, hasNext }
}

async function collectReplies(session, parentId, opts) {
  const replies = []
  let cursor = null
  let hasNext = true
  let first = true
  while (hasNext) {
    const page = await igGraphql(
      'child',
      {
        after: cursor,
        before: null,
        parent_comment_id: parentId,
        first: first ? null : PAGE_SIZE,
        last: null,
        ...RELAY_FLAGS,
      },
      session,
      opts,
    )
    first = false
    const connection = connectionOf(page, 'child')
    replies.push(...edgesOf(connection))
    cursor = connection?.page_info?.end_cursor || null
    hasNext = connection?.page_info?.has_next_page === true && Boolean(cursor)
  }
  return replies
}

async function attachReplies(session, comments, opts) {
  for (const comment of comments) {
    if (comment.childCount > 0) {
      comment.replies = await collectReplies(session, comment.id, opts)
    }
  }
}

/** Fetch comment threads for a reel/post.
 * @example await fetchCommentThread(url, { fetchImpl, configPath, env: {} })
 */
export async function fetchCommentThread(input, opts = {}) {
  const shortcode = parseShortcode(input)
  const mediaId = shortcodeToMediaId(shortcode)
  const url = canonicalUrl(shortcode)
  const sortOrder = opts.sort === 'newest' ? 'recent' : 'popular'
  const limit = opts.limit == null ? Number.POSITIVE_INFINITY : Number(opts.limit)
  const withReplies = opts.replies !== false

  try {
    const session = await loadIgPage(url, opts)
    const popover = await igGraphql(
      'popover',
      {
        media_id: mediaId,
        __relay_internal__pv__PolarisThreadsStyleCommentsEnabledrelayprovider: false,
      },
      session,
      opts,
    )
    const expected = popover?.data?.fetch__XDTMediaDict?.comment_count ?? null
    const { comments, hasNext } = await collectParents(session, mediaId, sortOrder, limit, opts)
    const truncated = comments.length > limit || hasNext
    const collected = comments.slice(0, Number.isFinite(limit) ? limit : comments.length)
    if (withReplies) await attachReplies(session, collected, opts)
    return {
      meta: {
        url,
        shortcode,
        mediaId,
        title: session.title || shortcode,
        channel: session.channel || '',
      },
      comments: collected,
      declaredCount: expected,
      truncated,
      sort: opts.sort === 'newest' ? 'newest' : 'top',
    }
  } catch (error) {
    wrapNetwork(error, url)
  }
}
