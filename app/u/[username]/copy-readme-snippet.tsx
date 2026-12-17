"use client";

import { useState } from "react";
import { getDictionary, type Locale } from "@/lib/i18n";

type CopyState =
  | { readonly kind: "idle" }
  | { readonly kind: "copied" }
  | { readonly kind: "failed"; readonly snippet: string };

/**
 * Copies the README Snippet for `login`'s Town: Markdown that embeds the Town
 * Image and links it to the Share Link, both absolute on the site in use.
 */
export function CopyReadmeSnippet({ login, locale }: { readonly login: string; readonly locale: Locale }) {
  const t = getDictionary(locale);
  const [state, setState] = useState<CopyState>({ kind: "idle" });

  async function copy() {
    const shareLink = new URL(`/u/${login}`, window.location.origin).href;
    const townImage = new URL(`/u/${login}/town.svg`, window.location.origin).href;
    const snippet = `[![${t.town.imageLabel(login)}](${townImage})](${shareLink})`;
    try {
      await navigator.clipboard.writeText(snippet);
      setState({ kind: "copied" });
    } catch {
      // No clipboard (insecure context) or permission denied: show the snippet.
      setState({ kind: "failed", snippet });
    }
  }

  return (
    <div className="share">
      <button type="button" onClick={copy}>
        {t.readmeSnippet.copy}
      </button>
      <p role="status" className="share__status">
        {state.kind === "copied" && t.readmeSnippet.copied}
        {state.kind === "failed" && (
          <>
            {t.readmeSnippet.copyFailed} <code>{state.snippet}</code>
          </>
        )}
      </p>
    </div>
  );
}
