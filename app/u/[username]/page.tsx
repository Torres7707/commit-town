import Link from "next/link";
import { getContributionSource } from "@/lib/contributions";
import { getDictionary } from "@/lib/i18n";
import { layoutTown, renderTownSvg } from "@/lib/town";
import { CopyShareLink } from "./copy-share-link";
import { ErrorState } from "./error-state";
import { TownView } from "./town-view";

/** The Share Link page: one GitHub User's Town, built on the server. */
export default async function SharePage({ params }: PageProps<"/u/[username]">) {
  const username = decodeSegment((await params).username);
  const t = getDictionary();
  const result = await getContributionSource().getContributionCalendar(username);

  if (!result.ok) {
    if (result.reason === "invalid-username") {
      return (
        <ErrorState title={t.errors.invalidUsername.title}>
          {t.errors.invalidUsername.body(username)}
        </ErrorState>
      );
    }
    // The fake source never fails otherwise; #4 gives the GitHub source's
    // failures (not found, rate limited, upstream error) their own pages.
    throw new Error(`Contribution Source failed: ${result.reason}`);
  }

  const { calendar } = result;
  return (
    <main className="page page--town">
      <header className="town-header">
        <p className="site-name">
          <Link href="/">{t.site.name}</Link>
        </p>
        <h1>{calendar.login}</h1>
        <p>{t.town.totalContributions(calendar.totalContributions)}</p>
      </header>
      <TownView svg={renderTownSvg(layoutTown(calendar))} label={t.town.imageLabel(calendar.login)} />
      <CopyShareLink path={`/u/${calendar.login}`} />
    </main>
  );
}

/**
 * The route param arrives percent-encoded (`@octocat` as `%40octocat`).
 * A malformed encoding is kept as-is, so validation rejects it cleanly.
 */
function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}
