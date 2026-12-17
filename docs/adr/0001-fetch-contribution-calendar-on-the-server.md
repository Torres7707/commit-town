# Fetch the Contribution Calendar on the server and keep the token there

GitHub exposes the Contribution Calendar only through its GraphQL API, and that API refuses anonymous calls. We fetch it from a server-side route of the Next.js app with a read-only token held in a server environment variable, so the browser never sees the token and visitors don't need to sign in. Scraping the public profile page needs no token, but its HTML is undocumented and can change without notice, so we rejected it. Asking each visitor to sign in with GitHub OAuth would protect our rate limit, but it gets in the way of "type any username and look", so we rejected that too.

## Consequences

- Every lookup spends the one shared token's GraphQL rate limit. The server caches calendars for a while, and the app shows a "rate limited, try later" state instead of failing.
- The server checks the username against GitHub's username rules before calling GitHub, and tells apart: user not found, rate limited, and network or upstream failure.
- The rest of the app depends on a Contribution Source interface that returns our own Contribution Calendar type, not GitHub's response shape. A fake Contribution Source can replace GitHub in tests and local development.
- The deploy target is Vercel, so the token is set there as an environment variable. It is never prefixed `NEXT_PUBLIC_`.
