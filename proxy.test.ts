import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { GET } from "@/app/u/[username]/town.svg/route";
import { en } from "@/lib/i18n/en";
import { setRequest } from "@/lib/i18n/test-request";
import { zh } from "@/lib/i18n/zh";
import { config, proxy } from "./proxy";

vi.mock("next/headers", async () => (await import("@/lib/i18n/test-request")).nextHeaders);

/** Not valid percent-encoding: `decodeURIComponent` throws, and so does Next's router. */
const MALFORMED = "%E0%A4%A";

beforeEach(() => {
  vi.stubEnv("GITHUB_TOKEN", "");
  setRequest({});
});

function townImageRequest(username: string, headers: Record<string, string> = {}) {
  return new NextRequest(`http://localhost/u/${username}/town.svg`, { headers });
}

function textOf(svg: string) {
  return new DOMParser().parseFromString(svg, "image/svg+xml").querySelector("text")?.textContent;
}

describe("proxy", () => {
  describe("runs only for the Town Image", () => {
    test.each([`/u/octocat/town.svg`, `/u/${MALFORMED}/town.svg`])("runs for %s", (url) => {
      expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true);
    });

    test.each([
      "/",
      "/u/octocat",
      `/u/${MALFORMED}`,
      "/u/octocat/town.svg/more",
      "/u/octocat/other.svg",
      "/_next/static/chunk.js",
    ])("leaves %s alone", (url) => {
      expect(unstable_doesMiddlewareMatch({ config, url })).toBe(false);
    });
  });

  describe("for a Town Image username that isn't valid percent-encoding (ADR-0006)", () => {
    test("answers with the invalid-username error picture, HTTP 200 and its headers", async () => {
      const response = await proxy(townImageRequest(MALFORMED));
      if (response === undefined) throw new Error("the proxy should answer a malformed username");

      expect(response.status).toBe(200);
      expect(Object.fromEntries(response.headers)).toEqual({
        "content-type": "image/svg+xml; charset=utf-8",
        "x-content-type-options": "nosniff",
        "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'",
        "cache-control": "public, max-age=300",
        vary: "Accept-Language, Cookie",
        "x-commit-town-error": "invalid-username",
      });
      expect(textOf(await response.text())).toBe(en.townImage.invalidUsername);
    });

    test("answers exactly as the Town Image route answers an invalid username", async () => {
      const fromProxy = await proxy(townImageRequest(MALFORMED));
      if (fromProxy === undefined) throw new Error("the proxy should answer a malformed username");
      const fromRoute = await GET(new Request("http://localhost/u/octo_cat/town.svg"), {
        params: Promise.resolve({ username: "octo_cat" }),
      });

      expect(Object.fromEntries(fromProxy.headers)).toEqual(Object.fromEntries(fromRoute.headers));
      expect(await fromProxy.text()).toBe(await fromRoute.text());
    });

    test("says it in Chinese for a reader whose browser is set to Chinese", async () => {
      const response = await proxy(townImageRequest(MALFORMED, { "accept-language": "zh-TW,zh;q=0.9" }));

      expect(textOf((await response?.text()) ?? "")).toBe(zh.townImage.invalidUsername);
    });

    test("follows the language cookie over the browser's language", async () => {
      const response = await proxy(
        townImageRequest(MALFORMED, { "accept-language": "zh-TW,zh;q=0.9", cookie: "locale=en" }),
      );

      expect(textOf((await response?.text()) ?? "")).toBe(en.townImage.invalidUsername);
    });
  });

  test.each(["octocat", "%40octocat", "octo_cat", "fake-rate-limited"])(
    "passes the Town Image for %s on to the route",
    async (username) => {
      expect(await proxy(townImageRequest(username))).toBeUndefined();
    },
  );
});
