import type { ContributionCalendar, ContributionDay } from "./calendar";

/** Consecutive ISO dates starting at `start` (UTC). */
export function consecutiveDates(start: string, length: number): string[] {
  const first = Date.parse(`${start}T00:00:00Z`);
  return Array.from({ length }, (_, i) =>
    new Date(first + i * 86_400_000).toISOString().slice(0, 10),
  );
}

/** A calendar with the given counts on consecutive days from `start`. */
export function calendarFrom(
  start: string,
  counts: readonly number[],
): ContributionCalendar {
  const dates = consecutiveDates(start, counts.length);
  const days: ContributionDay[] = counts.map((count, i) => ({
    date: dates[i],
    count,
  }));
  return {
    login: "octocat",
    totalContributions: counts.reduce((sum, c) => sum + c, 0),
    days,
  };
}
