import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/request";
import { UsernameForm } from "./username-form";

export default async function Home() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  return (
    <main className="page page--home">
      <h1>{t.site.name}</h1>
      <p>{t.site.tagline}</p>
      <UsernameForm locale={locale} />
    </main>
  );
}
