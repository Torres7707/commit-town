import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createFakeContributionSource } from "@/lib/contributions";
import rateLimited from "@/lib/contributions/fixtures/github/rate-limited.json";
import torvalds from "@/lib/contributions/fixtures/github/user-torvalds.json";
import { en } from "@/lib/i18n/en";
import { setRequest } from "@/lib/i18n/test-request";
import { zh } from "@/lib/i18n/zh";
import { layoutTown, renderTownSvg } from "@/lib/town";
import { GET } from "./route";

// Next's data cache only exists inside a Next server; here it passes through.
vi.mock("next/cache", () => ({
  unstable_cache: <T,>(fn: T) => fn,
}));
vi.mock("next/headers", async () => (await import("@/lib/i18n/test-request")).nextHeaders);

const TOKEN = "fake-token-for-page-tests";
const NOW = new Date("2026-12-17T12:00:00Z");

/** Headers every Town Image response carries, Town or error picture. */
const IMAGE_HEADERS = {
  "content-type": "image/svg+xml; charset=utf-8",
  "x-content-type-options": "nosniff",
  "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'",
};

beforeEach(() => {
  // Whatever the shell holds, these tests never talk to GitHub.
  vi.stubEnv("GITHUB_TOKEN", "");
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  setRequest({});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

/** Ask for `/u/<username>/town.svg`, with `username` as the router hands it over. */
async function getTownImage(username: string) {
  const response = await GET(new Request(`http://localhost/u/${username}/town.svg`), {
    params: Promise.resolve({ username }),
  });
  return { response, body: await response.text() };
}

/** Use the GitHub source, answering every GraphQL call with `body`. */
function useGitHubAnswering(body: unknown) {
  vi.stubEnv("GITHUB_TOKEN", TOKEN);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json(body)),
  );
}

/** The Town the Share Link page draws for `username` from the fake source. */
async function fakeTownSvg(username: string) {
  const result = await createFakeContributionSource().getContributionCalendar(username);
  if (!result.ok) throw new Error(`the fake source should give ${username} a calendar`);
  return renderTownSvg(layoutTown(result.calendar));
}

function parse(svg: string): Document {
  return new DOMParser().parseFromString(svg, "image/svg+xml");
}

/** No way for an embedded or directly opened Town Image to run or load anything. */
function expectSafeSvg(body: string) {
  const doc = parse(body);
  expect(doc.getElementsByTagName("parsererror")).toHaveLength(0);
  expect(doc.documentElement.tagName).toBe("svg");
  expect(body).not.toMatch(/<!doctype|<html/i);
  expect(body).not.toMatch(/<script|<image|<foreignObject/i);
  expect(body).not.toMatch(/href="(?!#)/i);
  expect(body).not.toMatch(/url\(|@font-face|@import/i);
}

function expectNoToken(response: Response, body: string) {
  expect(body).not.toContain(TOKEN);
  expect([...response.headers].flat().join("\n")).not.toContain(TOKEN);
}

describe("Town Image /u/[username]/town.svg", () => {
  test("answers with the same Town SVG the Share Link page shows, cached for an hour", async () => {
    const { response, body } = await getTownImage("octocat");

    expect(response.status).toBe(200);
    expect(Object.fromEntries(response.headers)).toEqual({
      ...IMAGE_HEADERS,
      "cache-control": "public, max-age=3600, s-maxage=3600",
    });
    expect(body).toBe(await fakeTownSvg("octocat"));
    expectSafeSvg(body);
  });

  test.each([
    ["%40octocat", "a leading @, percent-encoded as the browser sends it"],
    ["%20octocat%20", "surrounding spaces"],
  ])("opens %s (%s) like the Share Link page does", async (username) => {
    const { response, body } = await getTownImage(username);

    expect(response.status).toBe(200);
    expect(response.headers.get("x-commit-town-error")).toBeNull();
    expect(body).toBe(await fakeTownSvg("octocat"));
  });

  describe("when it can't show a Town (ADR-0006)", () => {
    test.each([
      ["octo_cat", "invalid-username", "public, max-age=300", en.townImage.invalidUsername],
      ["fake-not-found", "not-found", "public, max-age=300", en.townImage.notFound],
      ["fake-rate-limited", "rate-limited", "no-store", en.townImage.rateLimited],
      ["fake-upstream-error", "upstream-error", "no-store", en.townImage.upstream],
    ])("answers %s with HTTP 200 and an error picture saying %s", async (username, reason, cacheControl, message) => {
      const { response, body } = await getTownImage(username);

      expect(response.status).toBe(200);
      expect(Object.fromEntries(response.headers)).toEqual({
        ...IMAGE_HEADERS,
        "cache-control": cacheControl,
        vary: "Accept-Language, Cookie",
        "x-commit-town-error": reason,
      });
      expectSafeSvg(body);
      expect(parse(body).querySelector("text")?.textContent).toBe(message);
    });

    test("answers a username that isn't valid percent-encoding as an invalid username", async () => {
      const { response, body } = await getTownImage("%E0%A4%A");

      expect(response.status).toBe(200);
      expect(response.headers.get("x-commit-town-error")).toBe("invalid-username");
      expect(parse(body).querySelector("text")?.textContent).toBe(en.townImage.invalidUsername);
    });

    test("answers a production server without a GitHub token as upstream-error, without the error's message", async () => {
      vi.stubEnv("NODE_ENV", "production");

      const { response, body } = await getTownImage("octocat");

      expect(response.status).toBe(200);
      expect(Object.fromEntries(response.headers)).toEqual({
        ...IMAGE_HEADERS,
        "cache-control": "no-store",
        vary: "Accept-Language, Cookie",
        "x-commit-town-error": "upstream-error",
      });
      expectSafeSvg(body);
      expect(parse(body).querySelector("text")?.textContent).toBe(en.townImage.upstream);
      expect(body).not.toMatch(/GITHUB_TOKEN|not set/);
    });

    test("says what went wrong in Chinese for a reader whose browser is set to Chinese", async () => {
      setRequest({ acceptLanguage: "zh-TW,zh;q=0.9" });

      const { body } = await getTownImage("fake-rate-limited");

      expect(parse(body).querySelector("text")?.textContent).toBe(zh.townImage.rateLimited);
    });

    test("follows the language cookie over the browser's language", async () => {
      setRequest({ acceptLanguage: "zh-TW,zh;q=0.9", localeCookie: "en" });

      const { body } = await getTownImage("fake-not-found");

      expect(parse(body).querySelector("text")?.textContent).toBe(en.townImage.notFound);
    });
  });

  describe("with a GitHub token", () => {
    test("draws the real GitHub User's Town, with the token in no body or header", async () => {
      useGitHubAnswering(torvalds);

      const { response, body } = await getTownImage("torvalds");

      expect(response.status).toBe(200);
      expect(response.headers.get("x-commit-town-error")).toBeNull();
      expect(parse(body).querySelectorAll("[data-date]")).toHaveLength(369);
      expectSafeSvg(body);
      expectNoToken(response, body);
    });

    test("keeps the token out of an error picture too", async () => {
      useGitHubAnswering(rateLimited);

      const { response, body } = await getTownImage("torvalds");

      expect(response.headers.get("x-commit-town-error")).toBe("rate-limited");
      expectNoToken(response, body);
    });
  });
});
