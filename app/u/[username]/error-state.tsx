import Link from "next/link";
import type { ReactNode } from "react";
import { getDictionary } from "@/lib/i18n";

/** A failure in place of a Town: a heading, an explanation, and ways out. */
export function ErrorState({
  title,
  children,
  action,
}: {
  readonly title: string;
  readonly children: ReactNode;
  readonly action?: ReactNode;
}) {
  const t = getDictionary();
  return (
    <main className="page page--error">
      <h1>{title}</h1>
      <p>{children}</p>
      <p className="actions">
        {action}
        <Link href="/">{t.errors.backHome}</Link>
      </p>
    </main>
  );
}
