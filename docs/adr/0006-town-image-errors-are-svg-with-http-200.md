# Town Image errors are small SVGs sent with HTTP 200

The Town Image (`/u/<username>/town.svg`) is meant to be embedded in GitHub READMEs, where every image goes through GitHub's image proxy, Camo. Camo shows only responses with an image `Content-Type`, and in practice it does not pass on image responses with a 4xx status: the reader sees a broken-image icon instead of our message. So when the Town Image can't show a Town (invalid username, unknown GitHub User, rate limit, GitHub unreachable, or a server misconfiguration), it answers HTTP 200 with a small SVG that says what went wrong, never an HTML page and never a 4xx/5xx status. The failure reason travels in a `X-Commit-Town-Error` response header (`invalid-username`, `not-found`, `rate-limited`, `upstream-error`) for anyone checking with `curl`.

We rejected matching the Share Link page's statuses (404 for an unknown GitHub User): correct HTTP, but invisible in the one place the Town Image is for.

## Consequences

- Monitoring can't count Town Image failures by status code; it has to read the header.
- Error SVGs must not be cached as if they were Towns. Rate-limit and upstream errors are not cached at all, so a README recovers as soon as GitHub does; invalid-username and not-found errors may be cached briefly.
- This applies only to the Town Image. The Share Link page keeps its 404 for an unknown GitHub User.
- The error picture's language follows the reader. Spec #14 assumed Camo sends no language, so README readers would always see English. Measured after launch (2026-12-17) by requesting the same `camo.githubusercontent.com` address of `/u/-bad-/town.svg`: with `Accept-Language: zh-CN` the picture was in Chinese, with `en-US` or no header in English. So Camo forwards the reader's `Accept-Language`, and the `Vary: Accept-Language, Cookie` on error responses is what keeps one language from being cached for everyone.
- Vercel rejects a path with broken percent-encoding (`/u/%E0%A4%A/town.svg`) at its edge with a plain-text 400 before the app runs, so the app's `proxy.ts` only answers such paths in local `next start`. Accepted (2026-12-17): it only affects mistyped addresses.
