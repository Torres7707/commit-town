# Town Image errors are small SVGs sent with HTTP 200

The Town Image (`/u/<username>/town.svg`) is meant to be embedded in GitHub READMEs, where every image goes through GitHub's image proxy, Camo. Camo shows only responses with an image `Content-Type`, and in practice it does not pass on image responses with a 4xx status: the reader sees a broken-image icon instead of our message. So when the Town Image can't show a Town (invalid username, unknown GitHub User, rate limit, GitHub unreachable, or a server misconfiguration), it answers HTTP 200 with a small SVG that says what went wrong, never an HTML page and never a 4xx/5xx status. The failure reason travels in a `X-Commit-Town-Error` response header (`invalid-username`, `not-found`, `rate-limited`, `upstream-error`) for anyone checking with `curl`.

We rejected matching the Share Link page's statuses (404 for an unknown GitHub User): correct HTTP, but invisible in the one place the Town Image is for.

## Consequences

- Monitoring can't count Town Image failures by status code; it has to read the header.
- Error SVGs must not be cached as if they were Towns. Rate-limit and upstream errors are not cached at all, so a README recovers as soon as GitHub does; invalid-username and not-found errors may be cached briefly.
- This applies only to the Town Image. The Share Link page keeps its 404 for an unknown GitHub User.
