/**
 * The single place UI text comes from: one dictionary per Locale, with the
 * same keys, checked by the type system. Safe to import from client
 * components; the request's Locale is read in `./request` on the server.
 */
import type { Dictionary } from "./dictionary";
import { en } from "./en";
import type { Locale } from "./locale";
import { zh } from "./zh";

export type { Dictionary } from "./dictionary";
export { HTML_LANG, isLocale, type Locale } from "./locale";

const DICTIONARIES: Record<Locale, Dictionary> = { zh, en };

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}
