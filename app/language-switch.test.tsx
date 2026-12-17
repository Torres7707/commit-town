import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { en } from "@/lib/i18n/en";
import { cookiesSet, setRequest } from "@/lib/i18n/test-request";
import { zh } from "@/lib/i18n/zh";
import { LanguageSwitch } from "./language-switch";
import { setLocale } from "./set-locale";

vi.mock("next/headers", async () => (await import("@/lib/i18n/test-request")).nextHeaders);

beforeEach(() => setRequest({}));
afterEach(cleanup);

function formWith(locale: string) {
  const data = new FormData();
  data.set("locale", locale);
  return data;
}

describe("language switch", () => {
  test("offers 中文 and English, each in its own language, and marks the current one", () => {
    render(<LanguageSwitch locale="zh" />);

    const group = screen.getByRole("form", { name: zh.language.label });
    const chinese = within(group).getByRole("button", { name: "中文" });
    const english = within(group).getByRole("button", { name: "English" });
    expect(chinese.getAttribute("aria-pressed")).toBe("true");
    expect(chinese.getAttribute("lang")).toBe("zh-Hans");
    expect(english.getAttribute("aria-pressed")).toBe("false");
    expect(english.getAttribute("lang")).toBe("en");
  });

  test("is labelled in the current language", () => {
    render(<LanguageSwitch locale="en" />);

    expect(screen.getByRole("form", { name: en.language.label })).toBeDefined();
  });

  test("remembers the choice in a cookie for later visits", async () => {
    await setLocale(formWith("zh"));

    expect(cookiesSet()).toEqual([
      {
        name: "locale",
        value: "zh",
        options: expect.objectContaining({ path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" }),
      },
    ]);
  });

  test("ignores anything that isn't one of the site's languages", async () => {
    await setLocale(formWith("fr"));
    await setLocale(new FormData());

    expect(cookiesSet()).toEqual([]);
  });
});
