import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/request";
import { ErrorState } from "./error-state";

/** Shown with HTTP 404 when no GitHub User has the Share Link's username. */
export default async function NotFound() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  return (
    <ErrorState locale={locale} title={t.errors.notFound.title}>
      {t.errors.notFound.body}
    </ErrorState>
  );
}
