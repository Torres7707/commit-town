import { describe, expect, test } from "vitest";
import { getDictionary, type Dictionary } from ".";
import { en } from "./en";
import { zh } from "./zh";

/** Every leaf of a dictionary as `path → kind of value`, e.g. `form.submit → string`. */
function shape(dictionary: object, prefix = ""): Record<string, string> {
  return Object.fromEntries(
    Object.entries(dictionary).flatMap(([key, value]): [string, string][] =>
      typeof value === "object" && value !== null
        ? Object.entries(shape(value, `${prefix}${key}.`))
        : [[`${prefix}${key}`, typeof value]],
    ),
  );
}

/** The plain-string leaves of a dictionary, by path. */
function strings(dictionary: object, prefix = ""): [string, string][] {
  return Object.entries(dictionary).flatMap(([key, value]): [string, string][] => {
    if (typeof value === "string") return [[`${prefix}${key}`, value]];
    if (typeof value === "object" && value !== null) return strings(value, `${prefix}${key}.`);
    return [];
  });
}

describe("dictionaries", () => {
  test("each Locale gets its own dictionary", () => {
    expect(getDictionary("en")).toBe(en);
    expect(getDictionary("zh")).toBe(zh);
  });

  test("Chinese and English have exactly the same keys, each holding the same kind of value", () => {
    expect(shape(zh)).toEqual(shape(en));
  });

  test("every Chinese string is translated, except the site name and the example username", () => {
    const untranslated = strings(zh)
      .filter(([path, value]) => value === strings(en).find(([enPath]) => enPath === path)?.[1])
      .map(([path]) => path);
    expect(untranslated).toEqual(["site.name", "form.placeholder"]);
  });

  test("Chinese messages read in Chinese, with the same numbers and names as English", () => {
    expect(zh.town.totalContributions(3922)).toBe("过去一年共有 3,922 次贡献");
    expect(zh.town.imageLabel("octocat")).toBe("octocat 的小镇");
    expect(zh.town.plotDetails("2026-03-14", 1)).toBe("2026-03-14：1 次贡献");
    expect(zh.share.copyFailed("https://example.test/u/octocat")).toContain(
      "https://example.test/u/octocat",
    );
    expect(zh.errors.invalidUsername.body("octo_cat")).toContain("octo_cat");
  });

  test("a dictionary missing a key fails the type check", () => {
    const siteWithoutTagline = { name: en.site.name };
    // `npm run typecheck` fails if this line ever stops being an error.
    // @ts-expect-error: every Locale's dictionary must fill every key.
    const missing: Dictionary = { ...en, site: siteWithoutTagline };
    expect(missing.site).not.toHaveProperty("tagline");
  });
});
