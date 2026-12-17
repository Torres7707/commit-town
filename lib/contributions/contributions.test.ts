import { describe, expect, test } from "vitest";
import { createFakeContributionSource, parseUsername } from ".";

const NOW = new Date("2026-12-17T15:30:00Z");
const source = createFakeContributionSource({ now: () => NOW });

describe("username validation", () => {
  test.each([
    ["octocat", "octocat"],
    ["  octocat  ", "octocat"],
    ["@octocat", "octocat"],
    [" @Octo-Cat ", "Octo-Cat"],
    ["a", "a"],
    ["a1-b2-c3", "a1-b2-c3"],
    ["x".repeat(39), "x".repeat(39)],
  ])("accepts %j as %j", (input, expected) => {
    expect(parseUsername(input)).toBe(expected);
  });

  test.each([
    "",
    "   ",
    "@",
    "@@octocat",
    "-octocat",
    "octocat-",
    "octo--cat",
    "octo_cat",
    "octo.cat",
    "octo cat",
    "octo/cat",
    "../etc",
    "章鱼猫",
    "x".repeat(40),
  ])("rejects %j", (input) => {
    expect(parseUsername(input)).toBeNull();
  });
});

describe("fake Contribution Source", () => {
  test("rejects an invalid username before making up any calendar", async () => {
    await expect(source.getContributionCalendar("octo_cat")).resolves.toEqual({
      ok: false,
      reason: "invalid-username",
    });
  });

  test("normalises the username it is given", async () => {
    const result = await source.getContributionCalendar("  @octocat ");
    expect(result.ok && result.calendar.login).toBe("octocat");
  });

  test("returns a past-year calendar of consecutive days ending today (UTC)", async () => {
    const result = await source.getContributionCalendar("octocat");
    if (!result.ok) throw new Error(`expected a calendar, got ${result.reason}`);
    const { days, totalContributions } = result.calendar;

    expect(days).toHaveLength(365);
    expect(days[days.length - 1].date).toBe("2026-12-17");
    expect(days[0].date).toBe("2025-12-18");
    for (let i = 1; i < days.length; i++) {
      expect(Date.parse(days[i].date) - Date.parse(days[i - 1].date)).toBe(86_400_000);
    }
    for (const day of days) {
      expect(Number.isInteger(day.count) && day.count >= 0).toBe(true);
    }
    expect(totalContributions).toBe(days.reduce((sum, d) => sum + d.count, 0));
  });

  test("gives the same calendar for the same username every time, whatever its case", async () => {
    const a = await source.getContributionCalendar("octocat");
    const b = await createFakeContributionSource({ now: () => NOW }).getContributionCalendar("octocat");
    const c = await source.getContributionCalendar("OctoCat");

    expect(b).toEqual(a);
    if (!a.ok || !c.ok) throw new Error("expected calendars");
    expect(c.calendar.days).toEqual(a.calendar.days);
  });

  test("gives different usernames different calendars, with quiet and busy days", async () => {
    const a = await source.getContributionCalendar("octocat");
    const b = await source.getContributionCalendar("hubot");
    if (!a.ok || !b.ok) throw new Error("expected calendars");

    expect(b.calendar.days.map((d) => d.count)).not.toEqual(a.calendar.days.map((d) => d.count));
    const counts = a.calendar.days.map((d) => d.count);
    expect(counts).toContain(0);
    expect(Math.max(...counts)).toBeGreaterThanOrEqual(20);
  });

  test.each([
    ["not-found", "not-found"],
    ["rate-limited", "rate-limited"],
    ["upstream-error", "upstream-error"],
    ["Not-Found", "not-found"],
  ])("the reserved username %j fails with %j", async (username, reason) => {
    await expect(source.getContributionCalendar(username)).resolves.toEqual({ ok: false, reason });
  });

  test("the reserved username \"no-contributions\" gets a valid all-zero calendar", async () => {
    const result = await source.getContributionCalendar("no-contributions");
    if (!result.ok) throw new Error(`expected a calendar, got ${result.reason}`);

    expect(result.calendar.days).toHaveLength(365);
    expect(result.calendar.totalContributions).toBe(0);
    expect(result.calendar.days.every((d) => d.count === 0)).toBe(true);
  });
});
