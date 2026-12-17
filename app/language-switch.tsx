import { getDictionary, HTML_LANG, LOCALES, type Locale } from "@/lib/i18n";
import { setLocale } from "./set-locale";

/** Each language named in itself, so a visitor can find their own. */
const NATIVE_NAMES: Record<Locale, string> = { zh: "中文", en: "English" };

/**
 * The 中文 / English switch. A plain form posting to a Server Action, so it
 * works before (or without) JavaScript, and the page re-renders in place.
 */
export function LanguageSwitch({ locale }: { readonly locale: Locale }) {
  const t = getDictionary(locale);
  return (
    <form action={setLocale} className="language-switch" aria-label={t.language.label}>
      {LOCALES.map((option) => (
        <button
          key={option}
          type="submit"
          name="locale"
          value={option}
          lang={HTML_LANG[option]}
          aria-pressed={option === locale}
        >
          {NATIVE_NAMES[option]}
        </button>
      ))}
    </form>
  );
}
