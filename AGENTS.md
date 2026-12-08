# ig-md — regras pra agentes

CLI + MCP stdio que puxa comentários de reel/post do Instagram (web GraphQL Polaris) e grava markdown ou JSON no estilo yt-md. Dump de perfil (`@usuario`) lista o grid e grava um arquivo por post. Skill `/ig-md`. Sem postar, sem cookie no log.

## Comandos

```bash
npm ci
npm test            # node --test + @faker-js/faker
npm run lint
npm run format:check
npm run ci          # prettier + lint + test
npm start           # stdio MCP
node src/cli.js <url|shortcode|@usuario> [--json] [-o FILE|DIR] [--sleep S]
```

Pre-commit: lint-staged + `npm test`. CI GitHub Actions = `npm run ci`.

## Code style

- Functions: 4–20 lines. Files: alvo 200–300, teto 500.
- One thing per function, one responsibility per module.
- Names greppable. Evite `data`, `handler`, `Manager`, `util`.
- JS sem TypeScript. JSDoc nos exports públicos: intent + um exemplo.
- Sem duplicação. Early returns. Max 2 níveis de indentação no fluxo.
- Erro inclui valor recebido e forma esperada.

## Comments

- WHY / proveniência. Não apague intent comments no refactor.
- Sem comentário que restabelece o óbvio.

## Tests

- Um comando: `npm test`. TDD com faker. Sem www.instagram.com ao vivo.
- Factories em `test/factories.js` (`faker.seed(20261201)`).
- Espelho: `src/foo.js` ↔ `test/foo.test.js`.
- Cada função nova ganha teste. Bugfix ganha regressão.
- `fetchImpl` injetado. `writeIgConfig` grava tmp 0600.

## Dependencies

- `fetchImpl` injetado em client/comments/tools. Default: `fetch`.
- Cookie só em `src/config.js` (`loadIgConfig` / `requireIgAuth`).
- Não logar cookie, csrf, `fb_dtsg`, `lsd`, `sessionid`.
- `doc_id` em `src/constants.js` (comentários 2026-12-01, grade 2026-12-08; eles rotacionam).

## Structure

```
src/shortcode.js  URL /reel(s)|/p/|/tv/ e media_id
src/profile.js    @usuario / instagram.com/{usuario}
src/config.js     IG_COOKIE / ~/.config/instagram/config.json
src/session.js    csrf/lsd/dtsg/jazoest + og:title
src/client.js     GET HTML + POST /api/graphql
src/comments.js   popover → container → pagination → child
src/posts.js      PolarisProfilePostsQuery + connection
src/markdown.js   cabeçalho PT-BR
src/json.js       documento estilo yt-md
src/tools.js      ig_comments, ig_profile_posts
src/index.js      stdio MCP name ig-md
src/cli.js        bin ig-md (post único ou dump de perfil)
test/             node:test
```

## Formatting

- Prettier + ESLint. Não discuta estilo. `npm run format` / `npm run lint:fix`.

## Logging

- Stdio MCP: JSON nas tools. `console.error` só no boot. Sem cookie no log.

## Defensive

- Timeout 20s.
- 401/403/login → `sessão Instagram expirada — recarregue o cookie`.
- Outro HTTP → `HTTP {status} {path}` sem body.
- Sem retry loop. Sem circuit breaker.
