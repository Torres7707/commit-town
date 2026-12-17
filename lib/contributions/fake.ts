import type { ContributionDay } from "@/lib/town";
import type { ContributionFailureReason, ContributionSource } from "./source";
import { parseUsername } from "./username";

const DAY_MS = 86_400_000;
const DAYS_IN_CALENDAR = 365;

/**
 * Reserved usernames that make the fake Contribution Source fail in each way,
 * so every page state can be seen without GitHub. Matched case-insensitively,
 * like GitHub logins.
 */
const RESERVED_FAILURES: ReadonlyMap<string, ContributionFailureReason> = new Map([
  ["not-found", "not-found"],
  ["rate-limited", "rate-limited"],
  ["upstream-error", "upstream-error"],
]);

/** A reserved username whose calendar has no contributions at all. */
const NO_CONTRIBUTIONS = "no-contributions";

/**
 * A Contribution Source that makes up a deterministic past-year calendar from
 * the username, for local development and tests. It never calls GitHub.
 */
export function createFakeContributionSource(
  options: { readonly now?: () => Date } = {},
): ContributionSource {
  const now = options.now ?? (() => new Date());

  return {
    kind: "fake",
    async getContributionCalendar(input) {
      const login = parseUsername(input);
      if (login === null) return { ok: false, reason: "invalid-username" };

      const key = login.toLowerCase();
      const failure = RESERVED_FAILURES.get(key);
      if (failure) return { ok: false, reason: failure };

      const days = pastYear(now()).map(
        (date): ContributionDay => ({
          date,
          count: key === NO_CONTRIBUTIONS ? 0 : madeUpCount(key, date),
        }),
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
  const roll = hash(`${login}:${date}`);
  const quietChance = new Date(`${date}T00:00:00Z`).getUTCDay() % 6 === 0 ? 0.6 : 0.3;
  if (unit(roll) < quietChance) return 0;
  return 1 + Math.floor(unit(hash(`${date}:${login}`)) ** 4 * 40);
}

/** 32-bit FNV-1a. Kept local so the fake doesn't reach into the town module. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Map a 32-bit hash to [0, 1). */
function unit(h: number): number {
  return h / 2 ** 32;
}
