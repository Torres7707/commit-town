import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { en } from "@/lib/i18n/en";
import { setRequest } from "@/lib/i18n/test-request";
import { zh } from "@/lib/i18n/zh";
import NotFound from "./not-found";

vi.mock("next/headers", async () => (await import("@/lib/i18n/test-request")).nextHeaders);

beforeEach(() => setRequest({}));
afterEach(cleanup);

describe("404 page for an address that isn't a Share Link", () => {
  test("says the page doesn't exist and links home", async () => {
    render(await NotFound());

    expect(screen.getByRole("heading", { level: 1, name: en.errors.pageNotFound.title })).toBeDefined();
    expect(screen.getByText(en.errors.pageNotFound.body)).toBeDefined();
    expect(screen.getByRole("link", { name: en.errors.backHome }).getAttribute("href")).toBe("/");
  });

  test("speaks Chinese to a Chinese visitor", async () => {
    setRequest({ acceptLanguage: "zh-CN" });
    const { container } = render(await NotFound());

    expect(screen.getByRole("heading", { level: 1, name: zh.errors.pageNotFound.title })).toBeDefined();
    expect(screen.getByText(zh.errors.pageNotFound.body)).toBeDefined();
    expect(container.textContent).not.toMatch(/[A-Za-z]{4,}/);
  });
});
