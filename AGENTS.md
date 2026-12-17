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

## Agent skills

### Issue tracker

Issues and specs live in this repo's GitHub Issues (`Torres7707/commit-town`), driven with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
