function sortLabel(sort) {
  return sort === 'newest' ? 'mais recentes' : 'principais'
}

function countLabel(thread) {
  const collected = thread.comments.length
  if (thread.declaredCount != null && thread.truncated) {
    return `${collected} (Instagram informa ${thread.declaredCount})`
  }
  return String(thread.declaredCount ?? collected)
}

function byline(comment) {
  const parts = [`@${comment.username}`]
  if (comment.createdAt) {
    parts.push(`· ${new Date(comment.createdAt * 1000).toISOString()}`)
  }
  if (comment.likes != null) parts.push(`· ${comment.likes} likes`)
  return parts.join(' ')
}

function quote(text) {
  return String(text)
    .split('\n')
    .map((line) => `> ${line}`)
    .join('\n')
}

function commentBlock(comment) {
  const lines = [`### ${byline(comment)}`, '', comment.text]
  for (const reply of comment.replies || []) {
    lines.push('', `**${byline(reply)}**`, '', quote(reply.text))
  }
  return lines.join('\n')
}

/** Markdown comments document with a Portuguese header.
 * @example renderMarkdown(thread)
 */
export function renderMarkdown(thread) {
  const heading = `# ${thread.meta.title} — comentários`
  const source = [
    `- Canal: ${thread.meta.channel || thread.meta.shortcode}`,
    `- Fonte: ${thread.meta.url}`,
    `- Ordem: ${sortLabel(thread.sort)}`,
    `- Comentários: ${countLabel(thread)}`,
  ].join('\n')
  const body = thread.comments.map(commentBlock).join('\n\n')
  return `${heading}\n\n${source}\n\n${body}\n`
}
