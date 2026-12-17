import type { ContributionFailureReason } from "@/lib/contributions/source";
import { getDictionary, type Dictionary, type Locale } from "@/lib/i18n";
import { renderErrorPicture } from "@/lib/town";

/**
 * Every Town Image response, Town or error picture: an SVG that browsers
 * mustn't sniff as anything else and that can't run scripts or load anything.
 */
const IMAGE_HEADERS: Readonly<Record<string, string>> = {
  "Content-Type": "image/svg+xml; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
};

/**
 * Each error picture's message, and how long CDNs and Camo may keep it
 * (ADR-0006): a passing problem is never cached, so the README recovers as
 * soon as GitHub does.
 */
const ERRORS: Record<
  ContributionFailureReason,
  { readonly message: (t: Dictionary) => string; readonly cacheControl: string }
> = {
  "invalid-username": { message: (t) => t.townImage.invalidUsername, cacheControl: "public, max-age=300" },
  "not-found": { message: (t) => t.townImage.notFound, cacheControl: "public, max-age=300" },
  "rate-limited": { message: (t) => t.townImage.rateLimited, cacheControl: "no-store" },
  "upstream-error": { message: (t) => t.townImage.upstream, cacheControl: "no-store" },
};

/** A Town's SVG as the Town Image, cached for about an hour. */
export function townImageResponse(svg: string): Response {
  return new Response(svg, {
    headers: { ...IMAGE_HEADERS, "Cache-Control": "public, max-age=3600, s-maxage=3600" },
  });
}

/**
 * The Town Image when it can't show a Town (ADR-0006): HTTP 200, a small error
 * picture in the reader's Locale, and the reason in `X-Commit-Town-Error`,
 * because Camo shows a broken image for 4xx.
 */
export function errorPictureResponse(reason: ContributionFailureReason, locale: Locale): Response {
  const error = ERRORS[reason];
  return new Response(renderErrorPicture(error.message(getDictionary(locale))), {
    headers: {
      ...IMAGE_HEADERS,
      "Cache-Control": error.cacheControl,
      // The message follows the reader's Locale; the Town has no text.
      Vary: "Accept-Language, Cookie",
      "X-Commit-Town-Error": reason,
    },
  });
}
