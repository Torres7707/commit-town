import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createFakeContributionSource } from "@/lib/contributions";
import torvalds from "@/lib/contributions/fixtures/github/user-torvalds.json";
import octocat from "@/lib/contributions/fixtures/github/user-octocat-no-contributions.json";
import { en } from "@/lib/i18n/en";
import NotFound from "./not-found";
import SharePage from "./page";

// Next's data cache only exists inside a Next server; here it passes through.
vi.mock("next/cache", () => ({
  unstable_cache: <T,>(fn: T) => fn,
}));

const TOKEN = "fake-token-for-page-tests";

beforeEach(() => {
  // Whatever the shell holds, these tests never talk to GitHub.
  vi.stubEnv("GITHUB_TOKEN", "");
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

/** Use the GitHub source, answering every GraphQL call with `body`. */
function useGitHubAnswering(body: unknown) {
  vi.stubEnv("GITHUB_TOKEN", TOKEN);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json(body)),
  );
}

describe("Share Link page /u/[username]", () => {
  test("shows the GitHub User's Town with their username and total, and a copy button", async () => {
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

  test("says the GitHub User doesn't exist on the 404 page", () => {
    render(<NotFound />);

    expect(
      screen.getByRole("heading", { level: 1, name: en.errors.notFound.title }),
    ).toBeDefined();
    expect(screen.getByText(en.errors.notFound.body)).toBeDefined();
    expect(screen.getByRole("link", { name: en.errors.backHome }).getAttribute("href")).toBe("/");
  });

  test("tells the visitor to come back later when GitHub is rate limiting", async () => {
    await renderSharePage("fake-rate-limited");

    expect(
      screen.getByRole("heading", { level: 1, name: en.errors.rateLimited.title }),
    ).toBeDefined();
    expect(screen.getByText(en.errors.rateLimited.body)).toBeDefined();
    expect(screen.queryByRole("img")).toBeNull();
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
});
