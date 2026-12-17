"use client";

import { useState } from "react";
import { getDictionary, type Locale } from "@/lib/i18n";

type CopyState =
  | { readonly kind: "idle" }
  | { readonly kind: "copied" }
  | { readonly kind: "failed"; readonly link: string };

/** Copies the absolute Share Link for `path` (e.g. `/u/octocat`) and confirms it. */
export function CopyShareLink({ path, locale }: { readonly path: string; readonly locale: Locale }) {
  const t = getDictionary(locale);
  const [state, setState] = useState<CopyState>({ kind: "idle" });

  async function copy() {
    const link = new URL(path, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(link);
      setState({ kind: "copied" });
    } catch {
      // No clipboard (insecure context) or permission denied: show the link.
      setState({ kind: "failed", link });
    }
  }

  return (
    <div className="share">
      <button type="button" onClick={copy}>
        {t.share.copy}
      </button>
      <p role="status" className="share__status">
        {state.kind === "copied" && t.share.copied}
        {state.kind === "failed" && t.share.copyFailed(state.link)}
      </p>
    </div>
  );
}
