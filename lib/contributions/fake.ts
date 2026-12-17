import type { ContributionSource } from "./source";

export function createFakeContributionSource(options: { now?: () => Date } = {}): ContributionSource {
  void options;
  return {
    kind: "fake",
    async getContributionCalendar() {
      return { ok: false, reason: "upstream-error" };
    },
  };
}
