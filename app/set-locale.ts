"use server";

import { cookies } from "next/headers";
import { isLocale, LOCALE_COOKIE } from "@/lib/i18n/locale";

const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

/**
 * The language switch's Server Action: remembers the chosen Locale in a
 * cookie. Setting a cookie here makes Next re-render the current page, so
 * the visitor stays on the same address. Anything but a known Locale is ignored.
 */
export async function setLocale(formData: FormData): Promise<void> {
  const locale = formData.get("locale");
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: ONE_YEAR_IN_SECONDS,
    sameSite: "lax",
    httpOnly: true,
  });
}
