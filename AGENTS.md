# commit-town

Type a GitHub username, see that user's last year of contributions grown into a pixel town. A public, MIT-licensed web tool.

Read `GLOSSARY.md` for the project's vocabulary and `docs/adr/` for decisions already made before changing anything.

## Working rules

- Code changes go through pull requests. Only documentation (`docs/`, `GLOSSARY.md`, `AGENTS.md`, `CLAUDE.md`) may be pushed straight to `main`.
- One ticket, one PR. The PR body is written in Chinese first, then English, and contains `Closes #<ticket>`.
- Agents never merge PRs. The owner decides.
- Work test-first at the agreed seams (see the spec issue): the town module (Contribution Calendar → Town Layout → SVG) and the Contribution Source.
- TypeScript is `strict`. Don't silence the type checker with `any`, `as` casts or `@ts-ignore` to get green.
- The GitHub token lives only in server-side environment variables. Never send it to the browser, log it, or commit it.

## Commands

Node.js 24.15 or a later 24.x, npm, and a committed `package-lock.json`. CI uses the latest 24.x via `.nvmrc`. `engines.node` in `package.json` is a caret range on that same major, so Vercel deploys the latest 24.x too; a test fails if the two drift apart. Install with `npm ci`.

- `npm run dev`: start the local dev server at http://localhost:3000.
- `npm run build`: production build.
- `npm start`: serve the production build.
- `npm run lint`: ESLint.
- `npm run typecheck`: generate Next.js route types, then `tsc --noEmit`.
- `npm test`: run the Vitest suite once.
- `npm run icons`: redraw `app/icon.svg`, `app/favicon.ico` and `app/apple-icon.png` from the town module's icon grid (`renderIconSvg`, `iconPixels`). A test fails if the committed files drift from it.

CI (`.github/workflows/ci.yml`) runs lint, typecheck, test and build on every pull request and on pushes to `main`.

## Agent skills

### Issue tracker

Issues and specs live in this repo's GitHub Issues (`Torres7707/commit-town`), driven with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
