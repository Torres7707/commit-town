/**
 * A stand-in for `next/headers` in tests, which run outside a Next request:
 * the visitor's Accept-Language header and language cookie, and the cookies
 * a Server Function set.
 *
 *   vi.mock("next/headers", async () => (await import("@/lib/i18n/test-request")).nextHeaders);
 */
import { LOCALE_COOKIE } from "./locale";

type CookieOptions = Readonly<Record<string, unknown>>;

let request: { acceptLanguage?: string; localeCookie?: string } = {};
let setCookies: { name: string; value: string; options: CookieOptions }[] = [];

/** The next request comes with this header and cookie (both absent by default). */
export function setRequest(next: { acceptLanguage?: string; localeCookie?: string }) {
  request = next;
  setCookies = [];
}

/** Cookies set on the response since the last `setRequest`. */
export function cookiesSet() {
  return setCookies;
}

export const nextHeaders = {
  headers: async () =>
    new Headers(request.acceptLanguage === undefined ? {} : { "accept-language": request.acceptLanguage }),
  cookies: async () => ({
    get: (name: string) =>
      name === LOCALE_COOKIE && request.localeCookie !== undefined
        ? { name, value: request.localeCookie }
        : undefined,
    set: (name: string, value: string, options: CookieOptions = {}) => {
      setCookies.push({ name, value, options });
    },
  }),
};
