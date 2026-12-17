import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { en } from "@/lib/i18n/en";
import { CopyShareLink } from "./copy-share-link";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function stubClipboard(writeText: (text: string) => Promise<void>) {
  vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
}

describe("CopyShareLink", () => {
  test("copies the absolute Share Link and confirms it", async () => {
    const writeText = vi.fn(async () => {});
    stubClipboard(writeText);
    render(<CopyShareLink path="/u/octocat" />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: en.share.copy }));
    });

    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/u/octocat`);
    expect(screen.getByRole("status").textContent).toBe(en.share.copied);
  });

  test("shows the link to copy by hand when the clipboard refuses", async () => {
    stubClipboard(async () => {
      throw new Error("denied");
    });
    render(<CopyShareLink path="/u/octocat" />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: en.share.copy }));
    });

    expect(screen.getByRole("status").textContent).toBe(
      en.share.copyFailed(`${window.location.origin}/u/octocat`),
    );
  });
});
