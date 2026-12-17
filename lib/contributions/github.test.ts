import { describe, expect, test, vi } from "vitest";
import { createGitHubContributionSource } from "./github";
import type { ContributionResult } from "./source";
import notFound from "./fixtures/github/user-not-found.json";
import octocat from "./fixtures/github/user-octocat-no-contributions.json";
import rateLimited from "./fixtures/github/rate-limited.json";
import secondaryRateLimit from "./fixtures/github/secondary-rate-limit.json";
import torvalds from "./fixtures/github/user-torvalds.json";

/** A made-up token: tests must never see a real one. */
const TOKEN = "fake-token-for-tests-0123456789";

type Reply = { readonly status?: number; readonly headers?: Record<string, string> };

/** A GitHub source whose `fetch` answers every call with `body`. */
function sourceAnswering(body: unknown, { status = 200, headers = {} }: Reply = {}) {
  const fetch = vi.fn<typeof globalThis.fetch>(
    async () =>
      new Response(typeof body === "string" ? body : JSON.stringify(body), {
        status,
        headers: { "content-type": "application/json; charset=utf-8", ...headers },
      }),
  );
  return { fetch, source: createGitHubContributionSource({ token: TOKEN, fetch }) };
}

/** A GitHub source whose `fetch` rejects, as it does when the network fails. */
function sourceRejecting(error: unknown) {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => {
    throw error;
  });
  return { fetch, source: createGitHubContributionSource({ token: TOKEN, fetch }) };
}

function expectNoToken(result: ContributionResult) {
  expect(JSON.stringify(result)).not.toContain(TOKEN);
}

describe("GitHub Contribution Source", () => {
  test("maps a recorded calendar to our Contribution Calendar, with GitHub's canonical login", async () => {
    const { source } = sourceAnswering(torvalds);

    const result = await source.getContributionCalendar("TorValds");

    if (!result.ok) throw new Error(`expected a calendar, got ${result.reason}`);
    const { login, totalContributions, days } = result.calendar;
    expect(login).toBe("torvalds");
    expect(totalContributions).toBe(3922);
    expect(days).toHaveLength(369);
    expect(days[0]).toEqual({ date: "2025-12-14", count: 8 });
    expect(days[days.length - 1]).toEqual({ date: "2026-12-17", count: 0 });
    expect(Math.max(...days.map((d) => d.count))).toBe(68);
    for (let i = 1; i < days.length; i++) {
      expect(Date.parse(days[i].date) - Date.parse(days[i - 1].date)).toBe(86_400_000);
    }
    expectNoToken(result);
  });

  test("gives a GitHub User with no contributions an all-zero calendar, not a failure", async () => {
    const { source } = sourceAnswering(octocat);

    const result = await source.getContributionCalendar("octocat");

    if (!result.ok) throw new Error(`expected a calendar, got ${result.reason}`);
    expect(result.calendar.totalContributions).toBe(0);
    expect(result.calendar.days.length).toBeGreaterThan(360);
    expect(result.calendar.days.every((d) => d.count === 0)).toBe(true);
  });

  test("asks the GraphQL API for the normalised username, sending the token only as the Authorization header", async () => {
    const { fetch, source } = sourceAnswering(torvalds);

    await source.getContributionCalendar("  @TorValds ");

    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0];
    expect(String(url)).toBe("https://api.github.com/graphql");
    expect(init?.method).toBe("POST");
    const headers = new Headers(init?.headers);
    expect(headers.get("authorization")).toBe(`bearer ${TOKEN}`);
    for (const [name, value] of headers) {
      if (name !== "authorization") expect(value).not.toContain(TOKEN);
    }
    expect(String(url)).not.toContain(TOKEN);
    expect(typeof init?.body).toBe("string");
    const body: unknown = JSON.parse(String(init?.body));
    expect(body).toMatchObject({ variables: { login: "TorValds" } });
    expect(String(init?.body)).toContain("contributionCalendar");
    expect(String(init?.body)).not.toContain(TOKEN);
  });

  test("rejects an invalid username without calling GitHub", async () => {
    const { fetch, source } = sourceAnswering(torvalds);

    await expect(source.getContributionCalendar("octo_cat")).resolves.toEqual({
      ok: false,
      reason: "invalid-username",
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  test("reports an unknown user as not found", async () => {
    const { source } = sourceAnswering(notFound);

    const result = await source.getContributionCalendar("this-user-does-not-exist-c0mmit-town");

    expect(result).toEqual({ ok: false, reason: "not-found" });
  });

  test("reports a NOT_FOUND error as not found even when `data` is null", async () => {
    const { source } = sourceAnswering({ data: null, errors: notFound.errors });

    await expect(source.getContributionCalendar("ghost")).resolves.toEqual({
      ok: false,
      reason: "not-found",
    });
  });

  test("reports `user: null` without an error list as not found", async () => {
    const { source } = sourceAnswering({ data: { user: null } });

    await expect(source.getContributionCalendar("ghost")).resolves.toEqual({
      ok: false,
      reason: "not-found",
    });
  });

  describe("rate limits", () => {
    test("a RATE_LIMITED GraphQL error (HTTP 200) is rate limited", async () => {
      const { source } = sourceAnswering(rateLimited, {
        headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1797523200" },
      });

      await expect(source.getContributionCalendar("torvalds")).resolves.toEqual({
        ok: false,
        reason: "rate-limited",
      });
    });

    test("a RATE_LIMITED GraphQL error is rate limited even without the headers", async () => {
      const { source } = sourceAnswering(rateLimited);

      await expect(source.getContributionCalendar("torvalds")).resolves.toEqual({
        ok: false,
        reason: "rate-limited",
      });
    });

    test.each<[string, number, Record<string, string>]>([
      ["403 with x-ratelimit-remaining: 0", 403, { "x-ratelimit-remaining": "0" }],
      ["403 with retry-after", 403, { "retry-after": "60" }],
      ["429 with retry-after", 429, { "retry-after": "60" }],
      ["429 without rate-limit headers", 429, {}],
    ])("HTTP %s is rate limited", async (_, status, headers) => {
      const { source } = sourceAnswering(secondaryRateLimit, { status, headers });

      await expect(source.getContributionCalendar("torvalds")).resolves.toEqual({
        ok: false,
        reason: "rate-limited",
      });
    });

    test("HTTP 403 whose body says it is a secondary rate limit is rate limited, even without headers", async () => {
      const { source } = sourceAnswering(secondaryRateLimit, { status: 403 });

      await expect(source.getContributionCalendar("torvalds")).resolves.toEqual({
        ok: false,
        reason: "rate-limited",
      });
    });

    test("HTTP 403 without rate-limit headers is an upstream error, not a rate limit", async () => {
      const { source } = sourceAnswering(
        { message: "Resource not accessible by personal access token" },
        { status: 403, headers: { "x-ratelimit-remaining": "4999" } },
      );

      await expect(source.getContributionCalendar("torvalds")).resolves.toEqual({
        ok: false,
        reason: "upstream-error",
      });
    });
  });

  describe("upstream errors", () => {
    test.each([500, 502, 503, 504])("HTTP %i is an upstream error", async (status) => {
      const { source } = sourceAnswering("<html><body>Bad gateway</body></html>", {
        status,
        headers: { "content-type": "text/html" },
      });

      await expect(source.getContributionCalendar("torvalds")).resolves.toEqual({
        ok: false,
        reason: "upstream-error",
      });
    });

    test("HTTP 401 (a bad token) is an upstream error", async () => {
      const { source } = sourceAnswering(
        { message: "Bad credentials", documentation_url: "https://docs.github.com/graphql" },
        { status: 401 },
      );

      const result = await source.getContributionCalendar("torvalds");

      expect(result).toEqual({ ok: false, reason: "upstream-error" });
      expectNoToken(result);
    });

    test("a network rejection is an upstream error, and the token is not in the result", async () => {
      const { source } = sourceRejecting(
        new TypeError(`fetch failed (Authorization: bearer ${TOKEN})`),
      );

      const result = await source.getContributionCalendar("torvalds");

      expect(result).toEqual({ ok: false, reason: "upstream-error" });
      expectNoToken(result);
    });

    test("gives up after its timeout and reports an upstream error", async () => {
      const fetch = vi.fn<typeof globalThis.fetch>(
        (_url, init) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
          }),
      );
      const source = createGitHubContributionSource({ token: TOKEN, fetch, timeoutMs: 5 });

      await expect(source.getContributionCalendar("torvalds")).resolves.toEqual({
        ok: false,
        reason: "upstream-error",
      });
    });

    test.each<[string, unknown]>([
      ["a body that isn't JSON", "<html>Unicorn!</html>"],
      ["JSON with no data", {}],
      ["a user without a calendar", { data: { user: { login: "torvalds" } } }],
      [
        "a count that isn't a number",
        calendarWith({ date: "2026-12-17", contributionCount: "lots" }),
      ],
      ["a negative count", calendarWith({ date: "2026-12-17", contributionCount: -1 })],
      ["a fractional count", calendarWith({ date: "2026-12-17", contributionCount: 1.5 })],
      ["a date that isn't ISO", calendarWith({ date: "17/12/2026", contributionCount: 1 })],
      ["an unexpected GraphQL error", { errors: [{ type: "INTERNAL", message: "Something went wrong" }] }],
    ])("a malformed response (%s) is an upstream error", async (_, body) => {
      const { source } = sourceAnswering(body);

      await expect(source.getContributionCalendar("torvalds")).resolves.toEqual({
        ok: false,
        reason: "upstream-error",
      });
    });
  });
});

/** A GitHub response whose calendar holds exactly one day. */
function calendarWith(day: Record<string, unknown>) {
  return {
    data: {
      user: {
        login: "torvalds",
        contributionsCollection: {
          contributionCalendar: { totalContributions: 1, weeks: [{ contributionDays: [day] }] },
        },
      },
    },
  };
}
