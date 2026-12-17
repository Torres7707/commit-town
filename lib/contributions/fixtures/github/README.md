# GitHub GraphQL fixtures

Response bodies for the GitHub Contribution Source tests (`../../github.test.ts`).

Recorded from `https://api.github.com/graphql` on 2026-12-17 with the source's own query:

- `user-torvalds.json`: a busy public user, asked for as `TorValds` (GitHub answers with the canonical login `torvalds`). 369 days from 2025-12-14 to 2026-12-17, 3,922 contributions, partial first and last weeks.
- `user-octocat-no-contributions.json`: a public user with no contributions in the past year.
- `user-not-found.json`: a login no GitHub User has.

Written from GitHub's documented shapes, because a real one can't be recorded on demand:

- `rate-limited.json`: the GraphQL body when the primary rate limit is used up (HTTP 200, `x-ratelimit-remaining: 0`).
- `secondary-rate-limit.json`: the body of an HTTP 403 secondary rate limit.

See <https://docs.github.com/en/graphql/overview/rate-limits-and-query-limits-for-the-graphql-api#exceeding-the-rate-limit>.
