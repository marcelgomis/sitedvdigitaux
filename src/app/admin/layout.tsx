import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DemoBanner } from "@/components/mise-en-page/demo-banner";
import { Logo } from "@/components/mise-en-page/logo";
import { SectionNav } from "@/components/mise-en-page/section-nav";
import { Panel } from "@/components/ui/panel";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: {
    default: "Administration",
    template: `%s | Administration | ${site.name}`,
  },
};

const items = [
  { href: "/admin", label: "Tableau de bord" },
  { href: "/admin/produits", label: "Produits" },
  { href: "/admin/rayons", label: "Rayons" },
  { href: "/admin/commandes", label: "Commandes" },
  { href: "/admin/avis", label: "Avis" },
];

/**
 * L'accès est vérifié dans chaque page avec AdminOnly : un cadre ne protège pas
 * son contenu.
 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <DemoBanner />
      <div className="mx-auto max-w-7xl space-y-4 px-3 py-3 pb-10 sm:px-6">
        <header className="flex items-center justify-between gap-4">
          <Logo />
          <Link
            href="/"
            className="flex min-h-11 shrink-0 items-center font-medium underline-offset-4 hover:underline"
          >
            Voir le site
          </Link>
        </header>
        <div className="grid gap-4 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-6">
          {/* Le menu lit l'adresse, inconnue d'avance sur les pages de détail. */}
          <Suspense fallback={<div className="h-11" />}>
            <SectionNav label="Administration" items={items} />
          </Suspense>
          <main id="contenu" className="min-w-0">
            <Panel className="space-y-6">{children}</Panel>
          </main>
        </div>
      </div>
    </>
  );
}
