import Link from "next/link";
import { notFound } from "next/navigation";
import { getContributionSource } from "@/lib/contributions";
import { getDictionary } from "@/lib/i18n";
import { layoutTown, renderTownSvg } from "@/lib/town";
import { CopyShareLink } from "./copy-share-link";
import { ErrorState } from "./error-state";
import { TownView } from "./town-view";

/** The Share Link page: one GitHub User's Town, built on the server. */
export default async function SharePage({ params }: PageProps<"/u/[username]">) {
  const { username } = await params;
  const t = getDictionary();
  const source = getContributionSource();
  const result = await source.getContributionCalendar(username);

  if (!result.ok) {
    switch (result.reason) {
      case "not-found":
        notFound();
      case "invalid-username":
        return (
          <ErrorState title={t.errors.invalidUsername.title}>
            {t.errors.invalidUsername.body(username)}
          </ErrorState>
        );
      case "rate-limited":
        return <ErrorState title={t.errors.rateLimited.title}>{t.errors.rateLimited.body}</ErrorState>;
      case "upstream-error":
        return (
          <ErrorState
            title={t.errors.upstreamError.title}
            action={<a href={`/u/${encodeURIComponent(username)}`}>{t.errors.upstreamError.retry}</a>}
          >
            {t.errors.upstreamError.body}
          </ErrorState>
        );
    }
  }

  const { calendar } = result;
  const sharePath = `/u/${calendar.login}`;
  return (
    <main className="page page--town">
      <header className="town-header">
        <p className="site-name">
          <Link href="/">{t.site.name}</Link>
        </p>
        <h1>{calendar.login}</h1>
        <p>{t.town.totalContributions(calendar.totalContributions)}</p>
      </header>
      {source.kind === "fake" && <p className="notice">{t.town.fakeNotice}</p>}
      <TownView svg={renderTownSvg(layoutTown(calendar))} label={t.town.imageLabel(calendar.login)} />
      <CopyShareLink path={sharePath} />
    </main>
  );
}
