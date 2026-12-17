import type { ContributionSource } from "./source";

export type GitHubContributionSourceOptions = {
  readonly token: string;
  readonly fetch?: typeof globalThis.fetch;
  readonly timeoutMs?: number;
};

export function createGitHubContributionSource(
  options: GitHubContributionSourceOptions,
): ContributionSource {
  void options;
  return {
    async getContributionCalendar() {
      throw new Error("not implemented");
    },
  };
}
