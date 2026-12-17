# commit-town

Type a GitHub username, see that GitHub User's last year of contributions grown into a pixel Town. MIT-licensed.

## Run it locally

Node.js 24.15 or a later 24.x.

```sh
npm ci
npm run dev   # http://localhost:3000
```

Without a token, `npm run dev` uses made-up demo calendars and each Town page says so. These usernames show each failure page without GitHub: `fake-not-found`, `fake-rate-limited`, `fake-upstream-error`.

## `GITHUB_TOKEN`

Real Towns come from the GitHub GraphQL API, which refuses anonymous calls. The server reads a token from the `GITHUB_TOKEN` environment variable and uses it only in the `Authorization` header of its own requests to GitHub. The browser never sees it (ADR-0001).

The token needs no access beyond reading public data:

- **Fine-grained personal access token** (recommended): at <https://github.com/settings/personal-access-tokens/new>, choose *Public repositories* (read-only) and add no permissions.
- **Classic personal access token**: select no scopes.

Locally, copy `.env.example` to `.env.local` (git-ignored) and set `GITHUB_TOKEN=` there. On Vercel, add `GITHUB_TOKEN` as an environment variable. Never prefix it with `NEXT_PUBLIC_`, and never commit it.

Which Contribution Source the server uses:

| `GITHUB_TOKEN` | Development and tests | Production |
| -------------- | --------------------- | ---------- |
| set            | GitHub                | GitHub     |
| unset or empty | demo data, labelled   | error: the page fails rather than show made-up data |

Calendars are cached on the server for about an hour, so one token's GraphQL rate limit (5,000 points an hour) lasts. Failures are not cached.

## Checks

```sh
npm run lint
npm run typecheck
npm test
npm run build
```
