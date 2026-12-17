/** The interface's languages. */
export type Locale = "zh" | "en";

/** Picks the visitor's Locale: the cookie if it names one, else Accept-Language. */
export function resolveLocale(_request: {
  readonly cookie?: string | null;
  readonly acceptLanguage?: string | null;
}): Locale {
  throw new Error("not implemented");
}
