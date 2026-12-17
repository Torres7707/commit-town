/** The interface's languages. */
export const LOCALES = ["zh", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

/** The cookie that remembers the visitor's choice from the language switch. */
export const LOCALE_COOKIE = "locale";

/** The `<html lang>` for each Locale: the Chinese dictionary is Simplified Chinese. */
export const HTML_LANG: Record<Locale, string> = { zh: "zh-Hans", en: "en" };

export function isLocale(value: unknown): value is Locale {
  return LOCALES.some((locale) => locale === value);
}

/**
 * Picks the visitor's Locale: the cookie if it names one, otherwise the
 * language the visitor prefers most among the ones the site speaks (any
 * `zh*` tag is Chinese, any `en*` tag English), otherwise English.
 */
export function resolveLocale(request: {
  readonly cookie?: string | null;
  readonly acceptLanguage?: string | null;
}): Locale {
  if (isLocale(request.cookie)) return request.cookie;
  return fromAcceptLanguage(request.acceptLanguage ?? "") ?? DEFAULT_LOCALE;
}

function fromAcceptLanguage(header: string): Locale | null {
  let best: { readonly locale: Locale; readonly q: number } | null = null;
  for (const entry of header.split(",")) {
    const [tag = "", ...params] = entry.split(";").map((part) => part.trim());
    const locale = tag.toLowerCase().split("-")[0];
    if (!isLocale(locale)) continue;
    const q = quality(params);
    // Strictly greater: on a tie the language listed first wins.
    if (q > 0 && (best === null || q > best.q)) best = { locale, q };
  }
  return best?.locale ?? null;
}

/** The `q=` weight of one Accept-Language entry; 1 when absent, 0 when malformed. */
function quality(params: readonly string[]): number {
  const param = params.find((part) => /^q\s*=/i.test(part));
  if (param === undefined) return 1;
  const q = Number(param.slice(param.indexOf("=") + 1).trim());
  return Number.isFinite(q) && q >= 0 && q <= 1 ? q : 0;
}
