import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { en } from "@/lib/i18n/en";
import { setRequest } from "@/lib/i18n/test-request";
import { zh } from "@/lib/i18n/zh";
import Home from "./page";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("next/headers", async () => (await import("@/lib/i18n/test-request")).nextHeaders);

beforeEach(() => setRequest({}));
afterEach(cleanup);

describe("home page", () => {
  test("shows the commit-town heading and the username form", async () => {
    render(await Home());
    expect(screen.getByRole("heading", { level: 1, name: "commit-town" })).toBeDefined();
    expect(screen.getByText(en.site.tagline)).toBeDefined();
    expect(screen.getByLabelText(en.form.label)).toBeDefined();
    expect(screen.getByRole("button", { name: en.form.submit })).toBeDefined();
  });

  test("speaks Chinese to a browser set to Chinese", async () => {
    setRequest({ acceptLanguage: "zh-CN,zh;q=0.9,en;q=0.8" });
    render(await Home());
    expect(screen.getByText(zh.site.tagline)).toBeDefined();
    expect(screen.getByLabelText(zh.form.label)).toBeDefined();
    expect(screen.getByRole("button", { name: zh.form.submit })).toBeDefined();
  });

  test("the language cookie wins over the browser language", async () => {
    setRequest({ acceptLanguage: "zh-CN", localeCookie: "en" });
    render(await Home());
    expect(screen.getByText(en.site.tagline)).toBeDefined();
    expect(screen.getByRole("button", { name: en.form.submit })).toBeDefined();
  });
});
