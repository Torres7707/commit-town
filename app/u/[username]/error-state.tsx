import Link from "next/link";
import type { ReactNode } from "react";
import { getDictionary } from "@/lib/i18n";

/** A failure in place of a Town: a heading, an explanation, and a way back. */
export function ErrorState({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  const t = getDictionary();
  return (
    <main className="page page--error">
      <h1>{title}</h1>
      <p>{children}</p>
      <p>
        <Link href="/">{t.errors.backHome}</Link>
      </p>
    </main>
  );
}
