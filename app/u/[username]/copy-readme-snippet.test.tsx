import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { en } from "@/lib/i18n/en";
import { zh } from "@/lib/i18n/zh";
import { CopyReadmeSnippet } from "./copy-readme-snippet";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function stubClipboard(writeText: (text: string) => Promise<void>) {
  vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
}

/** The README Snippet for octocat's Town, with `label` as its alt text. */
function expectedSnippet(label: string) {
  const origin = window.location.origin;
  return `[![${label}](${origin}/u/octocat/town.svg)](${origin}/u/octocat)`;
}

async function clickCopy(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
}

describe("CopyReadmeSnippet", () => {
  test("copies Markdown that embeds the Town Image and links it to the Share Link, with absolute URLs", async () => {
    const writeText = vi.fn(async () => {});
    stubClipboard(writeText);
    render(<CopyReadmeSnippet login="octocat" locale="en" />);

    await clickCopy(en.readmeSnippet.copy);

    const origin = window.location.origin;
    expect(origin).toMatch(/^https?:\/\//);
    expect(writeText).toHaveBeenCalledWith(
      `[![octocat's Town](${origin}/u/octocat/town.svg)](${origin}/u/octocat)`,
    );
  });

  test("confirms the copy", async () => {
    stubClipboard(async () => {});
    render(<CopyReadmeSnippet login="octocat" locale="en" />);

    expect(screen.getByRole("status").textContent).toBe("");
    await clickCopy(en.readmeSnippet.copy);

    expect(screen.getByRole("status").textContent).toBe(en.readmeSnippet.copied);
  });

  test("shows the README Snippet to copy by hand when the clipboard refuses", async () => {
    stubClipboard(async () => {
      throw new Error("denied");
    });
    render(<CopyReadmeSnippet login="octocat" locale="en" />);

    await clickCopy(en.readmeSnippet.copy);

    const status = screen.getByRole("status");
    expect(status.textContent).toContain(en.readmeSnippet.copyFailed);
    expect(status.textContent).not.toContain(en.readmeSnippet.copied);
    expect(screen.getByText(expectedSnippet("octocat's Town")).tagName).toBe("CODE");
  });

  test("shows the README Snippet when there is no clipboard at all", async () => {
    vi.stubGlobal("navigator", { ...navigator, clipboard: undefined });
    render(<CopyReadmeSnippet login="octocat" locale="en" />);

    await clickCopy(en.readmeSnippet.copy);

    expect(screen.getByText(expectedSnippet("octocat's Town"))).toBeDefined();
  });

  describe("for a Chinese visitor", () => {
    test("names the Town in Chinese in the alt text and confirms in Chinese", async () => {
      const writeText = vi.fn(async () => {});
      stubClipboard(writeText);
      render(<CopyReadmeSnippet login="octocat" locale="zh" />);

      await clickCopy(zh.readmeSnippet.copy);

      expect(writeText).toHaveBeenCalledWith(expectedSnippet("octocat 的小镇"));
      expect(screen.getByRole("status").textContent).toBe(zh.readmeSnippet.copied);
    });

    test("explains the failure in Chinese", async () => {
      stubClipboard(async () => {
        throw new Error("denied");
      });
      render(<CopyReadmeSnippet login="octocat" locale="zh" />);

      await clickCopy(zh.readmeSnippet.copy);

      expect(screen.getByRole("status").textContent).toContain(zh.readmeSnippet.copyFailed);
      expect(screen.getByText(expectedSnippet("octocat 的小镇")).tagName).toBe("CODE");
    });
  });
});
