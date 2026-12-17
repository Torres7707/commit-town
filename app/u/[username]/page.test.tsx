import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { getContributionSource } from "@/lib/contributions";
import { en } from "@/lib/i18n/en";
import SharePage from "./page";

afterEach(cleanup);

async function renderSharePage(username: string) {
  render(
    await SharePage({
      params: Promise.resolve({ username }),
      searchParams: Promise.resolve({}),
    }),
  );
}

describe("Share Link page /u/[username]", () => {
  test("shows the GitHub User's Town with their username and total, and a copy button", async () => {
    const result = await getContributionSource().getContributionCalendar("octocat");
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

  test("treats a malformed percent-encoding as an invalid username, not a crash", async () => {
    await renderSharePage("%E7%AB");

    expect(
      screen.getByRole("heading", { level: 1, name: en.errors.invalidUsername.title }),
    ).toBeDefined();
  });
});
