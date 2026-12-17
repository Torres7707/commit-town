import { getDictionary, HTML_LANG, type Locale } from "@/lib/i18n";
import { setLocale } from "./set-locale";

/** Each language named in itself, so a visitor can find their own. */
const LANGUAGES: readonly { readonly locale: Locale; readonly name: string }[] = [
  { locale: "zh", name: "中文" },
  { locale: "en", name: "English" },
];

/**
 * The 中文 / English switch. A plain form posting to a Server Action, so it
 * works before (or without) JavaScript, and the page re-renders in place.
 */
export function LanguageSwitch({ locale }: { readonly locale: Locale }) {
  const t = getDictionary(locale);
  return (
    <form action={setLocale} className="language-switch" aria-label={t.language.label}>
      {LANGUAGES.map((language) => (
        <button
          key={language.locale}
          type="submit"
          name="locale"
          value={language.locale}
          lang={HTML_LANG[language.locale]}
          aria-pressed={language.locale === locale}
        >
          {language.name}
        </button>
      ))}
    </form>
  );
}
