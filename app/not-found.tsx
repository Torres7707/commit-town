import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/request";
import { ErrorState } from "./u/[username]/error-state";

/** Shown with HTTP 404 for any address that isn't the home page or a Share Link. */
export default async function NotFound() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  return (
    <ErrorState locale={locale} title={t.errors.pageNotFound.title}>
      {t.errors.pageNotFound.body}
    </ErrorState>
  );
}
