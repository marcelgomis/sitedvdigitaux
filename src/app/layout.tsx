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

export const metadata: Metadata = {
  metadataBase: new URL(
    parseEnv({ NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL })
      .NEXT_PUBLIC_SITE_URL,
  ),
  title: { default: site.name, template: `%s | ${site.name}` },
  description: site.description,
  // À retirer en phase 8 : le site ne doit pas être indexé avant son ouverture.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#f5f5f5" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${inter.variable} antialiased`}>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
