import { Suspense } from "react";
import { DemoBanner } from "@/components/mise-en-page/demo-banner";
import { FavoritesSync } from "@/components/produit/favorites-sync";
import { TabBar, TabBarView } from "@/components/mise-en-page/nav-links";
import { SiteFooter } from "@/components/mise-en-page/site-footer";
import { SiteHeader } from "@/components/mise-en-page/site-header";

export default function BoutiqueLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="group/site">
      <a
        href="#contenu"
        className="sr-only z-50 rounded-full bg-ink px-5 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Aller au contenu
      </a>
      <DemoBanner />
      <SiteHeader />
      <main id="contenu" className="mx-auto max-w-6xl px-3 sm:px-6">
        {children}
      </main>
      <SiteFooter />
      <Suspense>
        <FavoritesSync />
      </Suspense>
      <Suspense fallback={<TabBarView />}>
        <TabBar />
      </Suspense>
    </div>
  );
}
