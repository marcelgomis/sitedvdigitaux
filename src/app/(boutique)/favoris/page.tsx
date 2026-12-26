import type { Metadata } from "next";
import { FavoritesView } from "@/components/produit/favorites-view";
import { PageTitle } from "@/components/ui/page-title";
import { Panel } from "@/components/ui/panel";

export const metadata: Metadata = { title: "Favoris" };

export default function FavoritesPage() {
  return (
    <Panel className="space-y-6">
      <PageTitle
        title="Favoris"
        description="Les produits mis de côté sur cet appareil."
      />
      <FavoritesView />
    </Panel>
  );
}
