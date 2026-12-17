import type { NextRequest } from "next/server";
import { errorPictureResponse } from "@/app/u/[username]/town.svg/response";
import { LOCALE_COOKIE, resolveLocale } from "@/lib/i18n/locale";

/**
 * Runs before Next's router, and only for the Town Image. A username that
 * isn't valid percent-encoding (`/u/%E0%A4%A/town.svg`) would otherwise get
 * Next's own plain-text 500 before the route runs, which a README shows as a
 * broken image. Here it gets the route's invalid-username error picture
 * instead (ADR-0006). Every other request passes through untouched.
 */
export function proxy(request: NextRequest): Response | undefined {
  // The matcher guarantees `/u/<segment>/town.svg`, still percent-encoded.
  const segment = request.nextUrl.pathname.split("/")[2] ?? "";
  try {
    decodeURIComponent(segment);
    return undefined;
  } catch {
    return errorPictureResponse(
      "invalid-username",
      resolveLocale({
        cookie: request.cookies.get(LOCALE_COOKIE)?.value,
        acceptLanguage: request.headers.get("accept-language"),
      }),
    );
  }
}

export const config = {
  matcher: "/u/:username/town.svg",
};
