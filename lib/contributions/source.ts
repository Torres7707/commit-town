import type { ContributionCalendar } from "@/lib/town";

/** Why a Contribution Source could not give a Contribution Calendar. */
export type ContributionFailureReason =
  | "invalid-username"
  | "not-found"
  | "rate-limited"
  | "upstream-error";

/** A Contribution Calendar, or a typed failure. */
export type ContributionResult =
  | { readonly ok: true; readonly calendar: ContributionCalendar }
  | { readonly ok: false; readonly reason: ContributionFailureReason };

/** Where a Contribution Calendar comes from: GitHub itself, or a stand-in. */
export type ContributionSource = {
  /** `fake` sources return made-up calendars; the page says so. */
  readonly kind: "github" | "fake";
  /**
   * Validate and normalise `username` (see `parseUsername`), then fetch its
   * calendar. Never throws for expected failures; returns them instead.
   */
  getContributionCalendar(username: string): Promise<ContributionResult>;
};
