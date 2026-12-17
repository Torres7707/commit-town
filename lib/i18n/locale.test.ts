import { describe, expect, test } from "vitest";
import { resolveLocale } from "./locale";

describe("resolveLocale", () => {
  describe("from the Accept-Language header", () => {
    test.each(["zh-CN", "zh-TW", "zh", "zh-Hant-HK", "ZH-cn"])("%s → zh", (acceptLanguage) => {
      expect(resolveLocale({ acceptLanguage })).toBe("zh");
    });

    test.each(["en-US", "en", "fr", "ja-JP", "*", ""])("%s → en", (acceptLanguage) => {
      expect(resolveLocale({ acceptLanguage })).toBe("en");
    });

    test("a missing header → en", () => {
      expect(resolveLocale({})).toBe("en");
      expect(resolveLocale({ acceptLanguage: null })).toBe("en");
    });

    test("follows the visitor's preference order between Chinese and English", () => {
      expect(resolveLocale({ acceptLanguage: "zh-CN,zh;q=0.9,en;q=0.8" })).toBe("zh");
      expect(resolveLocale({ acceptLanguage: "en-US,en;q=0.9,zh-CN;q=0.8" })).toBe("en");
      expect(resolveLocale({ acceptLanguage: "en;q=0.5, zh-TW;q=0.9" })).toBe("zh");
    });

    test("picks Chinese when it is the only language offered that the site speaks", () => {
      expect(resolveLocale({ acceptLanguage: "fr-FR,fr;q=0.9,zh;q=0.8" })).toBe("zh");
    });

    test("ignores a language the visitor marked unacceptable with q=0", () => {
      expect(resolveLocale({ acceptLanguage: "zh;q=0, fr" })).toBe("en");
    });
  });

  describe("with the language cookie", () => {
    test("the cookie overrides the header", () => {
      expect(resolveLocale({ cookie: "en", acceptLanguage: "zh-CN" })).toBe("en");
      expect(resolveLocale({ cookie: "zh", acceptLanguage: "en-US" })).toBe("zh");
      expect(resolveLocale({ cookie: "zh" })).toBe("zh");
    });

    test("an unknown cookie value falls back to the header", () => {
      expect(resolveLocale({ cookie: "fr", acceptLanguage: "zh-CN" })).toBe("zh");
      expect(resolveLocale({ cookie: "", acceptLanguage: "en-US" })).toBe("en");
    });
  });
});
