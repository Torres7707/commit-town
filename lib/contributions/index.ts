/**
 * The Contribution Source seam: username → Contribution Calendar or a typed
 * failure. The rest of the app depends only on this interface (ADR-0001).
 */
export type { ContributionFailureReason, ContributionResult, ContributionSource } from "./source";
export { parseUsername } from "./username";
export { createFakeContributionSource } from "./fake";

import { createFakeContributionSource } from "./fake";
import type { ContributionSource } from "./source";

/**
 * The Contribution Source the app uses. Until the GitHub source exists (#4),
 * this is always the fake one, and the page says the Town is made up.
 */
export function getContributionSource(): ContributionSource {
  return createFakeContributionSource();
}
