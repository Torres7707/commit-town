import {
  getContributionSource,
  type ContributionFailureReason,
  type ContributionResult,
} from "@/lib/contributions";
import { getDictionary, type Dictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/request";
import { layoutTown, renderErrorPicture, renderTownSvg } from "@/lib/town";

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

/**
 * The Town Image: the GitHub User's Town as a standalone SVG, the same one the
 * Share Link page shows, for embedding in a README. When there is no Town to
 * show it still answers HTTP 200 with a small error picture and says why in
 * `X-Commit-Town-Error` (ADR-0006), because Camo shows a broken image for 4xx.
 */
export async function GET(_request: Request, { params }: RouteContext<"/u/[username]/town.svg">) {
  // The route param arrives percent-encoded (`@octocat` as `%40octocat`).
  // A malformed encoding never gets here: Next's router answers 500 first.
  const username = decodeURIComponent((await params).username);
  const result = await calendarFor(username);

  if (!result.ok) {
    const error = ERRORS[result.reason];
    const t = getDictionary(await getLocale());
    return new Response(renderErrorPicture(error.message(t)), {
      headers: {
        ...IMAGE_HEADERS,
        "Cache-Control": error.cacheControl,
        // The message follows the reader's Locale; the Town has no text.
        Vary: "Accept-Language, Cookie",
        "X-Commit-Town-Error": result.reason,
      },
    });
  }

  return new Response(renderTownSvg(layoutTown(result.calendar)), {
    headers: { ...IMAGE_HEADERS, "Cache-Control": "public, max-age=3600, s-maxage=3600" },
  });
}

/**
 * The Contribution Source's answer, with anything it throws (such as a
 * production server without a GitHub token) turned into `upstream-error`, so
 * the reader gets an error picture rather than an HTML 500 page. The error is
 * logged on the server and never reaches the response.
 */
async function calendarFor(username: string): Promise<ContributionResult> {
  try {
    return await getContributionSource().source.getContributionCalendar(username);
  } catch (error) {
    console.error("Town Image: the Contribution Source failed", error);
    return { ok: false, reason: "upstream-error" };
  }
}
