import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import "./globals.css";

const t = getDictionary();

export const metadata: Metadata = {
  title: t.site.name,
  description: t.site.tagline,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
