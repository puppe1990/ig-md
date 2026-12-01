import { profileUrl } from './shortcode.js'

const MODE = 'api'
const PREVIEW_LIMIT = 179
const WHITESPACE = /[\s\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+/g

function flatten(text) {
  return String(text).replace(WHITESPACE, ' ').trim()
}

function utf16Length(text) {
  return Buffer.from(text, 'utf16le').length / 2
}

function utf16Slice(text, limit) {
  const buf = Buffer.from(text, 'utf16le').subarray(0, limit * 2)
  return buf.toString('utf16le')
}

function preview(text) {
  if (utf16Length(text) <= PREVIEW_LIMIT) return text
  return `${utf16Slice(text, PREVIEW_LIMIT)}...`
}

function likeCount(likes) {
  if (likes == null || String(likes).trim() === '') return '0'
  return String(likes)
}

function publishedIso(createdAt) {
  if (createdAt == null) return null
  return new Date(Number(createdAt) * 1000).toISOString()
}

function authorHandle(username) {
  if (!username) return ''
  return username.startsWith('@') ? username : `@${username}`
}

function replyHash(reply, parent, replyIndex) {
  const content = flatten(reply.text)
  return {
    commentId: reply.id,
    author: authorHandle(reply.username),
    authorChannelUrl: reply.username ? profileUrl(reply.username) : null,
    content,
    published: publishedIso(reply.createdAt),
    likes: likeCount(reply.likes),
    parentCommentId: parent.id,
    parentAuthor: authorHandle(parent.username),
    parentContentPreview: preview(flatten(parent.text)),
    replyIndex,
    isReply: true,
  }
}

function threadHash(comment, index) {
  const replies = comment.replies || []
  return {
    index,
    commentId: comment.id,
    author: authorHandle(comment.username),
    authorChannelUrl: comment.username ? profileUrl(comment.username) : null,
    content: flatten(comment.text),
    published: publishedIso(comment.createdAt),
    likes: likeCount(comment.likes),
    isReply: false,
    repliesCount: replies.length,
    replies: replies.map((reply, position) => replyHash(reply, comment, position + 1)),
  }
}

/** JSON comments document in the yt-md capture shape.
 * @example renderJson(thread)
 */
export function renderJson(thread, { now = new Date() } = {}) {
  return {
    url: thread.meta.url,
    shortcode: thread.meta.shortcode,
    mediaId: thread.meta.mediaId,
    title: thread.meta.title,
    collectedAt: now.toISOString(),
    mode: MODE,
    truncated: thread.truncated === true,
    totalThreads: thread.comments.length,
    totalReplies: thread.comments.reduce((sum, comment) => sum + (comment.replies || []).length, 0),
    visibleCommentCount: null,
    expectedCommentCount: thread.declaredCount,
    data: thread.comments.map((comment, index) => threadHash(comment, index + 1)),
  }
}

export function renderJsonText(thread, opts) {
  return `${JSON.stringify(renderJson(thread, opts), null, 2)}\n`
}
