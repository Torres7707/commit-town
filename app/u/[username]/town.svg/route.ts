import { getContributionSource, type ContributionResult } from "@/lib/contributions";
import { getLocale } from "@/lib/i18n/request";
import { layoutTown, renderTownSvg } from "@/lib/town";
import { errorPictureResponse, townImageResponse } from "./response";

/**
 * The Town Image: the GitHub User's Town as a standalone SVG, the same one the
 * Share Link page shows, for embedding in a README. When there is no Town to
 * show it still answers HTTP 200 with a small error picture (ADR-0006).
 */
export async function GET(_request: Request, { params }: RouteContext<"/u/[username]/town.svg">) {
  // The route param arrives percent-encoded (`@octocat` as `%40octocat`).
  // A malformed encoding never gets here: `proxy.ts` answers it first.
  const username = decodeURIComponent((await params).username);
  const result = await calendarFor(username);

  if (!result.ok) return errorPictureResponse(result.reason, await getLocale());
  return townImageResponse(renderTownSvg(layoutTown(result.calendar)));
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
