import { getDictionary } from "@/lib/i18n";
import { ErrorState } from "./error-state";

/** Rendered with a 404 status when the Contribution Source has no such user. */
export default function NotFound() {
  const t = getDictionary();
  return <ErrorState title={t.errors.notFound.title}>{t.errors.notFound.body}</ErrorState>;
}
