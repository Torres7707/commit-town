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
 * How long CDNs and Camo may keep each error picture (ADR-0006): a passing
 * problem is never cached, so the README recovers as soon as GitHub does.
 */
const ERROR_CACHE_CONTROL: Record<ContributionFailureReason, string> = {
  "invalid-username": "public, max-age=300",
  "not-found": "public, max-age=300",
  "rate-limited": "no-store",
  "upstream-error": "no-store",
};

const ERROR_MESSAGE: Record<ContributionFailureReason, (t: Dictionary) => string> = {
  "invalid-username": (t) => t.townImage.invalidUsername,
  "not-found": (t) => t.townImage.notFound,
  "rate-limited": (t) => t.townImage.rateLimited,
  "upstream-error": (t) => t.townImage.upstream,
};

/**
 * The Town Image: the GitHub User's Town as a standalone SVG, the same one the
 * Share Link page shows, for embedding in a README. When there is no Town to
 * show it still answers HTTP 200 with a small error picture and says why in
 * `X-Commit-Town-Error` (ADR-0006), because Camo shows a broken image for 4xx.
 */
export async function GET(_request: Request, { params }: RouteContext<"/u/[username]/town.svg">) {
  const username = decodeUsername((await params).username);
  const result = await calendarFor(username);

  if (!result.ok) {
    const t = getDictionary(await getLocale());
    return new Response(renderErrorPicture(ERROR_MESSAGE[result.reason](t)), {
      headers: {
        ...IMAGE_HEADERS,
        "Cache-Control": ERROR_CACHE_CONTROL[result.reason],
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
 * The route param arrives percent-encoded (`@octocat` as `%40octocat`). One
 * that isn't valid percent-encoding is passed on as it is, and the Contribution
 * Source rejects it as an invalid username.
 */
function decodeUsername(param: string): string {
  try {
    return decodeURIComponent(param);
  } catch {
    return param;
  }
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
