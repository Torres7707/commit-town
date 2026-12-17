import Link from "next/link";
import type { ReactNode } from "react";
import { getDictionary, type Locale } from "@/lib/i18n";

/**
 * A failure in place of a Town: a heading, an explanation, an optional retry
 * link, and a way back.
 */
export function ErrorState({
  locale,
  title,
  children,
  retry,
}: {
  readonly locale: Locale;
  readonly title: string;
  readonly children: ReactNode;
  readonly retry?: { readonly href: string; readonly label: string };
}) {
  const t = getDictionary(locale);
  return (
    <main className="page page--error">
      <h1>{title}</h1>
      <p>{children}</p>
      {retry && (
        <p>
          <Link href={retry.href}>{retry.label}</Link>
        </p>
      )}
      <p>
        <Link href="/">{t.errors.backHome}</Link>
      </p>
    </main>
  );
}
