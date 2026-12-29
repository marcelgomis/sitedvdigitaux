import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { parseEnv } from "@/lib/env";
import { site } from "@/lib/site";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const { NEXT_PUBLIC_SITE_URL, SITE_INDEXABLE } = parseEnv(process.env);

export const metadata: Metadata = {
  metadataBase: new URL(NEXT_PUBLIC_SITE_URL),
  // Relatif à chaque page : les filtres ne créent pas de doublons.
  alternates: { canonical: "./" },
  openGraph: { siteName: site.name, locale: site.locale, type: "website" },
  title: { default: site.name, template: `%s | ${site.name}` },
  description: site.description,
  robots:
    SITE_INDEXABLE === "true" ? undefined : { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#f5f5f5" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${inter.variable} antialiased`}>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
