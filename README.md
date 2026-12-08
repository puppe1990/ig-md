# ig-md

CLI and stdio MCP that pulls Instagram reel/post comments and writes markdown
or JSON, in the same shape as [yt-md](https://github.com/puppe1990/yt-md)
comments. A profile argument (`@user` or `instagram.com/user`) dumps one
comments file per grid post, like yt-md's channel dump.

[![CI](https://github.com/puppe1990/ig-md/actions/workflows/ci.yml/badge.svg)](https://github.com/puppe1990/ig-md/actions/workflows/ci.yml)

It talks to logged-in `www.instagram.com` GraphQL (`PolarisPostComments*`
and `PolarisProfilePosts*` RelayModern queries) with a session cookie.
Node 22+.

## Install

```bash
git clone https://github.com/puppe1990/ig-md.git
cd ig-md
npm ci
node src/cli.js --help
```

## Auth

Cookie of a logged-in `www.instagram.com` session:

- env `IG_COOKIE` (optional `IG_CSRF`), or
- `~/.config/instagram/config.json` (`cookie`, optional `csrf`, mode `0600`)

Env wins per field when it is non-empty. `csrftoken` is read from the cookie
when `csrf` is omitted. Do not commit the file. Do not put the cookie in
`config.toml` / `mcp.json`.

```json
{
  "cookie": "csrftoken=…; sessionid=…; ds_user_id=…"
}
```

## One reel or post

Accepts `/reel`, `/reels`, `/p/`, `/tv/` URLs and a bare shortcode.

```bash
node src/cli.js https://www.instagram.com/reels/Dfsg3wupalP/
node src/cli.js Dfsg3wupalP -o comments.md
node src/cli.js Dfsg3wupalP --sort newest --limit 50
node src/cli.js Dfsg3wupalP --no-replies
```

Without `-o`, the markdown goes to stdout.

## Profile dump

Accepts `@username` and `https://www.instagram.com/username/`. Lists the
grid (`PolarisProfilePostsQuery`, then
`PolarisProfilePostsTabContentQuery_connection`) and writes one comments
file per post. Resume skips an existing `{shortcode}.md` (or `.json` with
`--json`). `--limit` caps posts. `--sleep` pauses between posts.

```bash
node src/cli.js @preta.1961 -o preta.1961
node src/cli.js https://www.instagram.com/preta.1961/ --limit 12 --sleep 0.4
```

Without `-o`, files go into a folder named after the username. Logs:

```
listados 2 posts de @preta.1961
ok 1/2 DW4vveRluEo
pulo 2/2 DNYHBPERM5J já existe
```

## JSON

`--json` swaps the Portuguese markdown for a single document with header
metrics and a `data` list of threads carrying nested `replies`:

```bash
node src/cli.js Dfsg3wupalP --json -o comments.json
```

```json
{
  "url": "https://www.instagram.com/reels/Dfsg3wupalP/",
  "shortcode": "Dfsg3wupalP",
  "mediaId": "4029740335971543375",
  "title": "studio.on Instagram: \"reel\"",
  "collectedAt": "2026-12-01T23:00:00.000Z",
  "mode": "api",
  "truncated": false,
  "totalThreads": 1,
  "totalReplies": 1,
  "visibleCommentCount": null,
  "expectedCommentCount": 42,
  "data": [
    {
      "index": 1,
      "commentId": "111",
      "author": "@alice",
      "authorChannelUrl": "https://www.instagram.com/alice/",
      "content": "primeiro",
      "published": "2024-12-01T00:53:20.000Z",
      "likes": "3",
      "isReply": false,
      "repliesCount": 1,
      "replies": [
        {
          "commentId": "222",
          "author": "@bob",
          "authorChannelUrl": "https://www.instagram.com/bob/",
          "content": "resposta",
          "published": "2024-12-01T00:55:00.000Z",
          "likes": "0",
          "parentCommentId": "111",
          "parentAuthor": "@alice",
          "parentContentPreview": "primeiro",
          "replyIndex": 1,
          "isReply": true
        }
      ]
    }
  ]
}
```

`likes` stay strings. A comment with no likes comes back `"0"`.
`parentContentPreview` flattens whitespace and cuts at 179 UTF-16 units with
`...`. `published` is ISO-8601 from Instagram's epoch `created_at`.

## Markdown

```markdown
# studio.on Instagram: "reel" — comentários

- Canal: studio.on
- Fonte: https://www.instagram.com/reels/Dfsg3wupalP/
- Ordem: principais
- Comentários: 42

### @alice · 2024-12-01T00:53:20.000Z · 3 likes

primeiro

**@bob · 2024-12-01T00:55:00.000Z · 1 likes**

> resposta
```

With `--limit`, the header shows how many Instagram declared when the capture
stopped early.

## Flags

| Flag             | Default | Effect                                      |
| ---------------- | ------- | ------------------------------------------- |
| `-o`, `--output` | stdout  | Write the file (or DIR on a profile dump)   |
| `--json`         | off     | JSON document instead of markdown           |
| `--sort ORDER`   | `top`   | `top` (principais) or `newest`              |
| `--limit N`      | all     | Parent threads (or posts on a profile dump) |
| `--sleep S`      | `0`     | Pause in seconds between profile posts      |
| `--no-replies`   | off     | Skip child-comment GraphQL                  |

## MCP

Stdio server name `ig-md`, tools `ig_comments` and `ig_profile_posts`.

`ig_comments`:

| Arg       | Default    | Notes                                  |
| --------- | ---------- | -------------------------------------- |
| `url`     | required   | URL or shortcode                       |
| `format`  | `markdown` | `markdown` envelope or `json` document |
| `sort`    | `top`      | `top` or `newest`                      |
| `limit`   | all        | Parent threads                         |
| `replies` | `true`     | Child comments                         |

`ig_profile_posts`:

| Arg     | Default  | Notes                                   |
| ------- | -------- | --------------------------------------- |
| `url`   | required | `@usuario` or `instagram.com/{usuario}` |
| `limit` | all      | Grid posts                              |

Grok:

```toml
[mcp_servers.ig-md]
command = "node"
args = ["/ABS/PATH/ig-md/src/index.js"]
enabled = true
```

## Tests

```bash
npm test
npm run ci
```

HTTP is injected. Tests never call live Instagram.

## License

MIT
