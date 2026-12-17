/**
 * Our own Contribution Calendar types, independent of GitHub's response shape.
 */

/** One date in the Contribution Calendar together with its Contribution Count. */
export type ContributionDay = {
  /** ISO date, `YYYY-MM-DD`. */
  readonly date: string;
  /** Non-negative integer. */
  readonly count: number;
};

/** The per-day record of a GitHub User's contributions over the past year. */
export type ContributionCalendar = {
  /** The GitHub User's login. */
  readonly login: string;
  readonly totalContributions: number;
  /** Ordered by date, oldest first. The first week may be partial. */
  readonly days: readonly ContributionDay[];
};
