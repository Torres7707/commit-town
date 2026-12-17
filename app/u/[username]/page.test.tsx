import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createFakeContributionSource } from "@/lib/contributions";
import torvalds from "@/lib/contributions/fixtures/github/user-torvalds.json";
import octocat from "@/lib/contributions/fixtures/github/user-octocat-no-contributions.json";
import { en } from "@/lib/i18n/en";
import { setRequest } from "@/lib/i18n/test-request";
import { zh } from "@/lib/i18n/zh";
import NotFound from "./not-found";
import SharePage from "./page";

// Next's data cache only exists inside a Next server; here it passes through.
vi.mock("next/cache", () => ({
  unstable_cache: <T,>(fn: T) => fn,
}));
vi.mock("next/headers", async () => (await import("@/lib/i18n/test-request")).nextHeaders);

const TOKEN = "fake-token-for-page-tests";

beforeEach(() => {
  // Whatever the shell holds, these tests never talk to GitHub.
  vi.stubEnv("GITHUB_TOKEN", "");
  setRequest({});
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function renderSharePage(username: string) {
  return render(
    await SharePage({
      params: Promise.resolve({ username }),
      searchParams: Promise.resolve({}),
    }),
  );
}

/** Error states have no Town, so nothing to copy a Share Link or README Snippet for. */
function expectNoCopyButtons() {
  expect(screen.queryByRole("button", { name: en.share.copy })).toBeNull();
  expect(screen.queryByRole("button", { name: en.readmeSnippet.copy })).toBeNull();
}

/** Use the GitHub source, answering every GraphQL call with `body`. */
function useGitHubAnswering(body: unknown) {
  vi.stubEnv("GITHUB_TOKEN", TOKEN);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json(body)),
  );
}

describe("Share Link page /u/[username]", () => {
  test("shows the GitHub User's Town with their username and total, and both copy buttons", async () => {
    const result = await createFakeContributionSource().getContributionCalendar("octocat");
    if (!result.ok) throw new Error("the fake source should give octocat a calendar");

    await renderSharePage("octocat");

    expect(screen.getByRole("heading", { level: 1, name: "octocat" })).toBeDefined();
    expect(
      screen.getByText(en.town.totalContributions(result.calendar.totalContributions)),
    ).toBeDefined();
    const town = screen.getByRole("img", { name: en.town.imageLabel("octocat") });
    expect(town.querySelectorAll("svg [data-date]")).toHaveLength(result.calendar.days.length);
    expect(screen.getByRole("button", { name: en.share.copy })).toBeDefined();
    expect(screen.getByRole("button", { name: en.readmeSnippet.copy })).toBeDefined();
  });

  test("the README Snippet button copies the Markdown for the login the page shows, without the @", async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });

    await renderSharePage("%40OctoCat");
    expect(screen.getByRole("heading", { level: 1, name: "OctoCat" })).toBeDefined();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: en.readmeSnippet.copy }));
    });
    const origin = window.location.origin;
    expect(writeText).toHaveBeenCalledWith(
      `[![OctoCat's Town](${origin}/u/OctoCat/town.svg)](${origin}/u/OctoCat)`,
    );
  });

  test("says the Town is demo data when it comes from the fake source", async () => {
    await renderSharePage("octocat");

    expect(screen.getByText(en.town.demoNote)).toBeDefined();
  });

  test("shows a clear error instead of a Town for an invalid username", async () => {
    await renderSharePage("octo_cat");

    expect(
      screen.getByRole("heading", { level: 1, name: en.errors.invalidUsername.title }),
    ).toBeDefined();
    expect(screen.getByText(en.errors.invalidUsername.body("octo_cat"))).toBeDefined();
    expect(screen.queryByRole("img")).toBeNull();
    expectNoCopyButtons();
    expect(screen.getByRole("link", { name: en.errors.backHome }).getAttribute("href")).toBe("/");
  });

  test("opens a Share Link with a leading @, as the browser sends it percent-encoded", async () => {
    await renderSharePage("%40octocat");

    expect(screen.getByRole("heading", { level: 1, name: "octocat" })).toBeDefined();
  });

  test("names the username as typed, not percent-encoded, when it is invalid", async () => {
    await renderSharePage("%E7%AB%A0%E9%B1%BC");

    expect(screen.getByText(en.errors.invalidUsername.body("章鱼"))).toBeDefined();
  });

  test("answers HTTP 404 for a GitHub User who doesn't exist", async () => {
    await expect(renderSharePage("fake-not-found")).rejects.toMatchObject({
      digest: "NEXT_HTTP_ERROR_FALLBACK;404",
    });
  });

  test("says the GitHub User doesn't exist on the 404 page", async () => {
    render(await NotFound());

    expect(
      screen.getByRole("heading", { level: 1, name: en.errors.notFound.title }),
    ).toBeDefined();
    expect(screen.getByText(en.errors.notFound.body)).toBeDefined();
    expect(screen.getByRole("link", { name: en.errors.backHome }).getAttribute("href")).toBe("/");
    expectNoCopyButtons();
  });

  test("tells the visitor to come back later when GitHub is rate limiting", async () => {
    await renderSharePage("fake-rate-limited");

    expect(
      screen.getByRole("heading", { level: 1, name: en.errors.rateLimited.title }),
    ).toBeDefined();
    expect(screen.getByText(en.errors.rateLimited.body)).toBeDefined();
    expect(screen.queryByRole("img")).toBeNull();
    expectNoCopyButtons();
  });

  test("offers a retry when GitHub can't be reached", async () => {
    await renderSharePage("fake-upstream-error");

    expect(
      screen.getByRole("heading", { level: 1, name: en.errors.upstream.title }),
    ).toBeDefined();
    expect(screen.getByText(en.errors.upstream.body)).toBeDefined();
    expect(screen.getByRole("link", { name: en.errors.upstream.retry }).getAttribute("href")).toBe(
      "/u/fake-upstream-error",
    );
    expect(screen.queryByRole("img")).toBeNull();
    expectNoCopyButtons();
  });

  describe("with a GitHub token", () => {
    test("shows the real GitHub User's Town, without the demo note or the token", async () => {
      useGitHubAnswering(torvalds);

      const { container } = await renderSharePage("TorValds");

      expect(screen.getByRole("heading", { level: 1, name: "torvalds" })).toBeDefined();
      expect(screen.getByText(en.town.totalContributions(3922))).toBeDefined();
      const town = screen.getByRole("img", { name: en.town.imageLabel("torvalds") });
      expect(town.querySelectorAll("svg [data-date]")).toHaveLength(369);
      expect(screen.queryByText(en.town.demoNote)).toBeNull();
      expect(container.innerHTML).not.toContain(TOKEN);
    });

    test("gives a GitHub User with no contributions an all-grass Town, not an error", async () => {
      useGitHubAnswering(octocat);

      await renderSharePage("octocat");

      expect(screen.getByText(en.town.totalContributions(0))).toBeDefined();
      const town = screen.getByRole("img", { name: en.town.imageLabel("octocat") });
      const plots = [...town.querySelectorAll("svg [data-date]")];
      expect(plots.length).toBeGreaterThan(360);
      expect(plots.every((plot) => plot.getAttribute("data-count") === "0")).toBe(true);
    });
  });

  describe("for a visitor whose browser is set to Chinese", () => {
    beforeEach(() => setRequest({ acceptLanguage: "zh-TW,zh;q=0.9" }));

    /** No English UI text may show up on a Chinese page. */
    function expectNoEnglish(container: HTMLElement) {
      expect(container.textContent).not.toMatch(/[Cc]ontribution|\bTown\b|Share Link|GitHub User|[Uu]sername|[Tt]ry again|[Ll]ook up/);
    }

    test("shows the Town, its total, demo note, hint and both copy buttons in Chinese", async () => {
      const result = await createFakeContributionSource().getContributionCalendar("octocat");
      if (!result.ok) throw new Error("the fake source should give octocat a calendar");

      const { container } = await renderSharePage("octocat");

      expect(
        screen.getByText(zh.town.totalContributions(result.calendar.totalContributions)),
      ).toBeDefined();
      expect(screen.getByRole("img", { name: zh.town.imageLabel("octocat") })).toBeDefined();
      expect(screen.getByText(zh.town.demoNote)).toBeDefined();
      expect(screen.getByText(zh.town.plotHint)).toBeDefined();
      expect(screen.getByRole("button", { name: zh.share.copy })).toBeDefined();
      expect(screen.getByRole("button", { name: zh.readmeSnippet.copy })).toBeDefined();
      expectNoEnglish(container);
    });

    test("tells a Plot's date and Contribution Count in Chinese", async () => {
      const { container } = await renderSharePage("octocat");
      const plot = container.querySelector("svg [data-date]");
      if (plot === null) throw new Error("the Town should have Plots");

      fireEvent.click(plot);

      expect(
        screen.getByText(
          zh.town.plotDetails(plot.getAttribute("data-date") ?? "", Number(plot.getAttribute("data-count"))),
        ),
      ).toBeDefined();
    });

    test.each([
      ["octo_cat", zh.errors.invalidUsername.title, zh.errors.invalidUsername.body("octo_cat")],
      ["fake-rate-limited", zh.errors.rateLimited.title, zh.errors.rateLimited.body],
      ["fake-upstream-error", zh.errors.upstream.title, zh.errors.upstream.body],
    ])("explains the failure for %s in Chinese", async (username, title, body) => {
      const { container } = await renderSharePage(username);

      expect(screen.getByRole("heading", { level: 1, name: title })).toBeDefined();
      expect(screen.getByText(body)).toBeDefined();
      expect(screen.getByRole("link", { name: zh.errors.backHome })).toBeDefined();
      expect(screen.queryByRole("button", { name: zh.share.copy })).toBeNull();
      expect(screen.queryByRole("button", { name: zh.readmeSnippet.copy })).toBeNull();
      expectNoEnglish(container);
    });

    test("offers the retry in Chinese", async () => {
      await renderSharePage("fake-upstream-error");

      expect(screen.getByRole("link", { name: zh.errors.upstream.retry })).toBeDefined();
    });

    test("says the GitHub User doesn't exist in Chinese on the 404 page", async () => {
      const { container } = render(await NotFound());

      expect(screen.getByRole("heading", { level: 1, name: zh.errors.notFound.title })).toBeDefined();
      expect(screen.getByText(zh.errors.notFound.body)).toBeDefined();
      expectNoEnglish(container);
    });

    test("switches back to English when the language cookie says so", async () => {
      setRequest({ acceptLanguage: "zh-TW,zh;q=0.9", localeCookie: "en" });

      await renderSharePage("octocat");

      expect(screen.getByRole("img", { name: en.town.imageLabel("octocat") })).toBeDefined();
      expect(screen.getByRole("button", { name: en.share.copy })).toBeDefined();
      expect(screen.getByRole("button", { name: en.readmeSnippet.copy })).toBeDefined();
    });
  });
});
