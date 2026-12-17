import "server-only";
import { unstable_cache } from "next/cache";
import type { ContributionCalendar } from "@/lib/town";
import type { ContributionFailureReason, ContributionSource } from "./source";
import { parseUsername } from "./username";

/** How long a Contribution Calendar is served from the server cache. */
const REVALIDATE_SECONDS = 60 * 60;

/** Carries a failure out of the cached function, so that it isn't cached. */
class UncachedFailure extends Error {
  constructor(readonly reason: ContributionFailureReason) {
    super(`Contribution Source failed: ${reason}`);
  }
}

/**
 * Wrap `source` in Next's server-side data cache: a calendar is kept for about
 * an hour per (case-insensitive) login, so the one shared token's rate limit
 * lasts. Failures are never cached, so a rate limit or an outage clears as
 * soon as GitHub recovers.
 *
 * `unstable_cache` rather than `fetch`'s own cache: GitHub reports rate limits
 * and unknown users with HTTP 200, which `fetch` would cache.
 */
export function withServerCache(source: ContributionSource): ContributionSource {
  const cachedCalendar = unstable_cache(
    async (login: string): Promise<ContributionCalendar> => {
      const result = await source.getContributionCalendar(login);
      if (!result.ok) throw new UncachedFailure(result.reason);
      return result.calendar;
    },
    ["contribution-calendar"],
    { revalidate: REVALIDATE_SECONDS },
  );

  return {
    async getContributionCalendar(input) {
      const login = parseUsername(input);
      if (login === null) return { ok: false, reason: "invalid-username" };
      try {
        return { ok: true, calendar: await cachedCalendar(login.toLowerCase()) };
      } catch (error) {
        if (error instanceof UncachedFailure) return { ok: false, reason: error.reason };
        throw error;
      }
    },
  };
}
