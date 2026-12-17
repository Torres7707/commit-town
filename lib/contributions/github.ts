import "server-only";
import type { ContributionCalendar, ContributionDay } from "@/lib/town";
import type { ContributionFailureReason, ContributionResult, ContributionSource } from "./source";
import { parseUsername } from "./username";

const GRAPHQL_ENDPOINT = "https://api.github.com/graphql";
const DEFAULT_TIMEOUT_MS = 10_000;

const CALENDAR_QUERY = `query ContributionCalendar($login: String!) {
  user(login: $login) {
    login
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
  }
}`;

export type GitHubContributionSourceOptions = {
  /** A read-only GitHub token. Sent only as the `Authorization` header. */
  readonly token: string;
  /** Defaults to the global `fetch`; tests stub it. */
  readonly fetch?: typeof globalThis.fetch;
  /** How long to wait for GitHub before giving up. */
  readonly timeoutMs?: number;
};

/**
 * The Contribution Source backed by GitHub's GraphQL API (ADR-0001). It never
 * throws for an expected failure, and the token appears only in the request's
 * `Authorization` header: never in a result.
 */
export function createGitHubContributionSource(
  options: GitHubContributionSourceOptions,
): ContributionSource {
  const { token, timeoutMs = DEFAULT_TIMEOUT_MS } = options;
  const fetch = options.fetch ?? globalThis.fetch;

  return {
    async getContributionCalendar(input) {
      const login = parseUsername(input);
      if (login === null) return failure("invalid-username");

      let response: Response;
      let body: unknown;
      try {
        response = await fetch(GRAPHQL_ENDPOINT, {
          method: "POST",
          headers: {
            authorization: `bearer ${token}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({ query: CALENDAR_QUERY, variables: { login } }),
          signal: AbortSignal.timeout(timeoutMs),
          // The server-side cache sits above this source (see `index.ts`), so
          // failures like rate limits are never cached.
          cache: "no-store",
        });
        if (await isRateLimitedResponse(response)) return failure("rate-limited");
        if (!response.ok) return failure("upstream-error");
        body = await response.json();
      } catch {
        // Network rejection, timeout or a body that isn't JSON. The error is
        // dropped, not passed on, so nothing it says can reach the page.
        return failure("upstream-error");
      }
      return resultFromBody(body);
    },
  };
}

function failure(reason: ContributionFailureReason): ContributionResult {
  return { ok: false, reason };
}

/**
 * GitHub's HTTP-level rate limits: 429, or 403 with a rate-limit header or a
 * body that says so (GitHub doesn't promise a header on secondary limits). Any
 * other 403, say a token lacking access, is not a rate limit.
 */
async function isRateLimitedResponse(response: Response): Promise<boolean> {
  if (response.status === 429) return true;
  if (response.status !== 403) return false;
  if (response.headers.get("x-ratelimit-remaining") === "0" || response.headers.has("retry-after")) {
    return true;
  }
  const text = await response.text();
  return /rate limit/i.test(text);
}

/** Map a GraphQL response body to a calendar or a failure. */
function resultFromBody(body: unknown): ContributionResult {
  if (!isRecord(body)) return failure("upstream-error");

  // Untyped errors stay in the list as `undefined`: any error at all, typed
  // or not, means the calendar can't be trusted.
  const errorTypes = Array.isArray(body.errors)
    ? body.errors.map((error: unknown) => (isRecord(error) ? error.type : undefined))
    : [];
  if (errorTypes.includes("RATE_LIMITED")) return failure("rate-limited");

  const data = body.data;
  const noUser = isRecord(data) && data.user === null;
  if (noUser || errorTypes.includes("NOT_FOUND")) return failure("not-found");
  if (errorTypes.length > 0) return failure("upstream-error");

  const calendar = isRecord(data) ? calendarFrom(data.user) : null;
  return calendar === null ? failure("upstream-error") : { ok: true, calendar };
}

/** Our Contribution Calendar from GitHub's `user` object, or `null` if malformed. */
function calendarFrom(user: unknown): ContributionCalendar | null {
  if (!isRecord(user) || typeof user.login !== "string") return null;
  const collection = user.contributionsCollection;
  const calendar = isRecord(collection) ? collection.contributionCalendar : undefined;
  if (!isRecord(calendar) || !isCount(calendar.totalContributions)) return null;
  if (!Array.isArray(calendar.weeks)) return null;

  const days: ContributionDay[] = [];
  for (const week of calendar.weeks) {
    if (!isRecord(week) || !Array.isArray(week.contributionDays)) return null;
    for (const day of week.contributionDays) {
      if (!isRecord(day) || !isIsoDate(day.date) || !isCount(day.contributionCount)) return null;
      days.push({ date: day.date, count: day.contributionCount });
    }
  }
  return { login: user.login, totalContributions: calendar.totalContributions, days };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function isIsoDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}
