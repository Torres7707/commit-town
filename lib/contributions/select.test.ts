import { describe, expect, test } from "vitest";
import { selectContributionSource } from "./select";

const TOKEN = "fake-token-for-selection-tests";

describe("Contribution Source selection", () => {
  test.each(["development", "production", "test"])(
    "uses GitHub whenever GITHUB_TOKEN is set (NODE_ENV=%s)",
    (nodeEnv) => {
      const selected = selectContributionSource({ NODE_ENV: nodeEnv, GITHUB_TOKEN: TOKEN });

      expect(selected.kind).toBe("github");
      expect(JSON.stringify(selected)).not.toContain(TOKEN);
    },
  );

  test.each([undefined, "", "   "])(
    "uses the fake source with demo data in development when GITHUB_TOKEN is %j",
    (token) => {
      expect(selectContributionSource({ NODE_ENV: "development", GITHUB_TOKEN: token }).kind).toBe(
        "fake",
      );
    },
  );

  test("uses the fake source in tests when no token is set", () => {
    expect(selectContributionSource({ NODE_ENV: "test" }).kind).toBe("fake");
  });

  test("refuses to fall back to made-up calendars in production without a token", () => {
    expect(() => selectContributionSource({ NODE_ENV: "production", GITHUB_TOKEN: "" })).toThrow(
      /GITHUB_TOKEN/,
    );
  });
});
