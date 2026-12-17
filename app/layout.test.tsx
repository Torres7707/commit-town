import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { en } from "@/lib/i18n/en";
import { setRequest } from "@/lib/i18n/test-request";
import { zh } from "@/lib/i18n/zh";
import RootLayout, { generateMetadata } from "./layout";

vi.mock("next/headers", async () => (await import("@/lib/i18n/test-request")).nextHeaders);

beforeEach(() => setRequest({}));

async function renderLayout() {
  return renderToStaticMarkup(
    await RootLayout({ children: <p>page</p>, params: Promise.resolve({}) }),
  );
}

describe("root layout", () => {
  test("sets <html lang> to English by default", async () => {
    expect(await renderLayout()).toMatch(/^<html lang="en">/);
  });

  test("sets <html lang> to Chinese for a Chinese browser", async () => {
    setRequest({ acceptLanguage: "zh-CN" });
    expect(await renderLayout()).toMatch(/^<html lang="zh-Hans">/);
  });

  test("sets <html lang> from the language cookie over the browser language", async () => {
    setRequest({ acceptLanguage: "en-US", localeCookie: "zh" });
    expect(await renderLayout()).toMatch(/^<html lang="zh-Hans">/);
  });

  test("puts the 中文 / English switch on every page", async () => {
    const html = await renderLayout();
    expect(html).toContain(">中文</button>");
    expect(html).toContain(">English</button>");
  });

  test("describes the site in the visitor's language", async () => {
    expect((await generateMetadata()).description).toBe(en.site.tagline);
    setRequest({ acceptLanguage: "zh" });
    expect((await generateMetadata()).description).toBe(zh.site.tagline);
  });
});
