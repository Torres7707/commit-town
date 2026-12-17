import type { Metadata } from "next";
import { getDictionary, HTML_LANG } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/request";
import { LanguageSwitch } from "./language-switch";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = getDictionary(await getLocale());
  return {
    title: t.site.name,
    description: t.site.tagline,
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html lang={HTML_LANG[locale]}>
      <body>
        <LanguageSwitch locale={locale} />
        {children}
      </body>
    </html>
  );
}
