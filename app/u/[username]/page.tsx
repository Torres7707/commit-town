import Link from "next/link";
import { notFound } from "next/navigation";
import { getContributionSource } from "@/lib/contributions";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/request";
import { layoutTown, renderTownSvg } from "@/lib/town";
import { CopyReadmeSnippet } from "./copy-readme-snippet";
import { CopyShareLink } from "./copy-share-link";
import { ErrorState } from "./error-state";
import { TownView } from "./town-view";

/** The Share Link page: one GitHub User's Town, built on the server. */
export default async function SharePage({ params }: PageProps<"/u/[username]">) {
  // The route param arrives percent-encoded (`@octocat` as `%40octocat`).
  // A malformed encoding never gets here: Next's router answers 500 first.
  const username = decodeURIComponent((await params).username);
  const locale = await getLocale();
  const t = getDictionary(locale);
  const { kind, source } = getContributionSource();
  const result = await source.getContributionCalendar(username);

  if (!result.ok) {
    switch (result.reason) {
      case "invalid-username":
        return (
          <ErrorState locale={locale} title={t.errors.invalidUsername.title}>
            {t.errors.invalidUsername.body(username)}
          </ErrorState>
        );
      case "not-found":
        return notFound();
      case "rate-limited":
        return (
          <ErrorState locale={locale} title={t.errors.rateLimited.title}>
            {t.errors.rateLimited.body}
          </ErrorState>
        );
      case "upstream-error":
        return (
          <ErrorState
            locale={locale}
            title={t.errors.upstream.title}
            retry={{ href: `/u/${encodeURIComponent(username)}`, label: t.errors.upstream.retry }}
          >
            {t.errors.upstream.body}
          </ErrorState>
        );
    }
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
        {kind === "fake" && <p className="demo-note">{t.town.demoNote}</p>}
      </header>
      <TownView
        svg={renderTownSvg(layoutTown(calendar))}
        label={t.town.imageLabel(calendar.login)}
        locale={locale}
      />
      <div className="share-actions">
        <CopyShareLink path={`/u/${calendar.login}`} locale={locale} />
        <CopyReadmeSnippet login={calendar.login} locale={locale} />
      </div>
    </main>
  );
}
