import { getDictionary } from "@/lib/i18n";
import { ErrorState } from "./error-state";

/** Shown with HTTP 404 when no GitHub User has the Share Link's username. */
export default function NotFound() {
  const t = getDictionary();
  return <ErrorState title={t.errors.notFound.title}>{t.errors.notFound.body}</ErrorState>;
}
