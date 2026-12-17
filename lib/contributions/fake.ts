import type { ContributionDay } from "@/lib/town";
import { seedFrom } from "@/lib/town/seed";
import type { ContributionFailureReason, ContributionSource } from "./source";
import { parseUsername } from "./username";

const DAY_MS = 86_400_000;
const DAYS_IN_CALENDAR = 365;

/**
 * Usernames the fake source fails for, the way GitHub would, so every page
 * state can be seen without GitHub (compared case-insensitively).
 */
const RESERVED_FAILURES: ReadonlyMap<string, Exclude<ContributionFailureReason, "invalid-username">> =
  new Map([
    ["fake-not-found", "not-found"],
    ["fake-rate-limited", "rate-limited"],
    ["fake-upstream-error", "upstream-error"],
  ]);

/**
 * A Contribution Source that makes up a deterministic past-year calendar from
 * the username, for local development and tests. It never calls GitHub.
 */
export function createFakeContributionSource(
  options: { readonly now?: () => Date } = {},
): ContributionSource {
  const now = options.now ?? (() => new Date());

  return {
    async getContributionCalendar(input) {
      const login = parseUsername(input);
      if (login === null) return { ok: false, reason: "invalid-username" };

      // GitHub logins are case-insensitive, so the made-up calendar is too.
      const key = login.toLowerCase();
      const reserved = RESERVED_FAILURES.get(key);
      if (reserved) return { ok: false, reason: reserved };

      const days = pastYear(now()).map(
        (date): ContributionDay => ({ date, count: madeUpCount(key, date) }),
      );
      return {
        ok: true,
        calendar: {
          login,
          totalContributions: days.reduce((sum, day) => sum + day.count, 0),
          days,
        },
      };
    },
  };
}

/** The ISO dates of the 365 days ending with `now`'s UTC date, oldest first. */
function pastYear(now: Date): string[] {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Array.from({ length: DAYS_IN_CALENDAR }, (_, i) =>
    new Date(today - (DAYS_IN_CALENDAR - 1 - i) * DAY_MS).toISOString().slice(0, 10),
  );
}

/**
 * A made-up Contribution Count for one day: quieter at weekends, mostly small,
 * now and then a very busy day, so every Building Tier shows up.
 */
function madeUpCount(login: string, date: string): number {
  const roll = seedFrom(`${login}:${date}`);
  const quietChance = new Date(`${date}T00:00:00Z`).getUTCDay() % 6 === 0 ? 0.6 : 0.3;
  if (unit(roll) < quietChance) return 0;
  return 1 + Math.floor(unit(seedFrom(`${date}:${login}`)) ** 4 * 40);
}

/** Map a 32-bit hash to [0, 1). */
function unit(h: number): number {
  return h / 2 ** 32;
}
