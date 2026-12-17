import { getDictionary } from "@/lib/i18n";
import { UsernameForm } from "./username-form";

export default function Home() {
  const t = getDictionary();
  return (
    <main className="page page--home">
      <h1>{t.site.name}</h1>
      <p>{t.site.tagline}</p>
      <UsernameForm />
    </main>
  );
}
