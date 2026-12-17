import "server-only";
import { createFakeContributionSource } from "./fake";
import { createGitHubContributionSource } from "./github";
import type { ContributionSource } from "./source";

/** The Contribution Source the app uses, and whether its calendars are real. */
export type SelectedContributionSource = {
  /** `fake` means made-up demo data, and the page must say so. */
  readonly kind: "github" | "fake";
  readonly source: ContributionSource;
};

/**
 * Choose the Contribution Source from the environment: GitHub whenever
 * `GITHUB_TOKEN` is set; otherwise the fake source, except in production,
 * where a missing token is a configuration error rather than silent fake data.
 */
export function selectContributionSource(env: {
  readonly NODE_ENV?: string;
  readonly GITHUB_TOKEN?: string;
}): SelectedContributionSource {
  const token = env.GITHUB_TOKEN?.trim();
  if (token) return { kind: "github", source: createGitHubContributionSource({ token }) };
  if (env.NODE_ENV === "production") {
    throw new Error(
      "GITHUB_TOKEN is not set. Production serves only real Contribution Calendars; set a read-only GitHub token (see README).",
    );
  }
  return { kind: "fake", source: createFakeContributionSource() };
}
