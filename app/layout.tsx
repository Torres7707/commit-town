import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "commit-town",
  description:
    "Type a GitHub username and see their past year of contributions grown into a pixel town.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
