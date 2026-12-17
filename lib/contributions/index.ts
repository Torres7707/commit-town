/**
 * The Contribution Source seam: username → Contribution Calendar or a typed
 * failure. The rest of the app depends only on this interface (ADR-0001).
 */
export type { ContributionFailureReason, ContributionResult, ContributionSource } from "./source";
export type { SelectedContributionSource } from "./select";
export { parseUsername } from "./username";
export { createFakeContributionSource } from "./fake";
export { createGitHubContributionSource } from "./github";
export { selectContributionSource } from "./select";

import { withServerCache } from "./cache";
import { selectContributionSource, type SelectedContributionSource } from "./select";

/**
 * The Contribution Source the app uses, chosen from the server's environment
 * (see `selectContributionSource`). GitHub calendars go through the server
 * cache; the fake source's are made up on the spot.
 *
 * Server-only: it reads `GITHUB_TOKEN`, which must never reach the browser.
 */
export function getContributionSource(): SelectedContributionSource {
  const selected = selectContributionSource(process.env);
  return selected.kind === "github"
    ? { kind: "github", source: withServerCache(selected.source) }
    : selected;
}
