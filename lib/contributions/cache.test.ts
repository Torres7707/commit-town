import { describe, expect, test, vi } from "vitest";
import { withServerCache } from "./cache";
import type { ContributionResult, ContributionSource } from "./source";

// Stand-in for Next's data cache, which only runs inside a Next server: like
// `unstable_cache`, it keeps what the function resolves to, per argument list,
// and keeps nothing when the function throws.
vi.mock("next/cache", () => ({
  unstable_cache: <Args extends unknown[], R>(fn: (...args: Args) => Promise<R>) => {
    const kept = new Map<string, R>();
    return async (...args: Args): Promise<R> => {
      const key = JSON.stringify(args);
      const hit = kept.get(key);
      if (hit !== undefined) return hit;
      const value = await fn(...args);
      kept.set(key, value);
      return value;
    };
  },
}));

/** A source that answers with `results` in turn, counting its calls. */
function sourceAnswering(...results: ContributionResult[]) {
  const getContributionCalendar = vi.fn<ContributionSource["getContributionCalendar"]>();
  for (const result of results) getContributionCalendar.mockResolvedValueOnce(result);
  return { getContributionCalendar };
}

const calendar = { login: "torvalds", totalContributions: 1, days: [{ date: "2026-12-17", count: 1 }] };

describe("server-cached Contribution Source", () => {
  test("asks the source once per login, whatever its case or a leading @", async () => {
    const source = sourceAnswering({ ok: true, calendar });
    const cached = withServerCache(source);

    for (const input of ["torvalds", "TorValds", " @torvalds "]) {
      await expect(cached.getContributionCalendar(input)).resolves.toEqual({ ok: true, calendar });
    }
    expect(source.getContributionCalendar).toHaveBeenCalledTimes(1);
  });

  test.each(["not-found", "rate-limited", "upstream-error"] as const)(
    "does not keep a %s failure, so the next visit asks again",
    async (reason) => {
      const source = sourceAnswering({ ok: false, reason }, { ok: true, calendar });
      const cached = withServerCache(source);

      await expect(cached.getContributionCalendar("torvalds")).resolves.toEqual({ ok: false, reason });
      await expect(cached.getContributionCalendar("torvalds")).resolves.toEqual({ ok: true, calendar });
      expect(source.getContributionCalendar).toHaveBeenCalledTimes(2);
    },
  );

  test("rejects an invalid username without asking the source", async () => {
    const source = sourceAnswering();

    await expect(withServerCache(source).getContributionCalendar("octo_cat")).resolves.toEqual({
      ok: false,
      reason: "invalid-username",
    });
    expect(source.getContributionCalendar).not.toHaveBeenCalled();
  });
});
