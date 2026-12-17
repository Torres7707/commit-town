/**
 * The single place UI text comes from. Only English exists for now; #6 adds
 * `zh` and picks the locale from the request.
 */
import { en } from "./en";
import type { Dictionary } from "./dictionary";

export type { Dictionary } from "./dictionary";

export function getDictionary(): Dictionary {
  return en;
}
