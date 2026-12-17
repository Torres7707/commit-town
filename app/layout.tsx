import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "commit-town",
  description:
    "A GitHub User's past year of contributions, grown into a pixel Town.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
