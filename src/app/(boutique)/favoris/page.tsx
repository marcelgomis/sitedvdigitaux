import type { Metadata } from "next";
import { ProductGrid } from "@/components/produit/product-grid";
import { PageTitle } from "@/components/ui/page-title";
import { Panel } from "@/components/ui/panel";
import { demoFavorites } from "@/lib/data/demo";

export const metadata: Metadata = { title: "Favoris" };

export default function FavoritesPage() {
  return (
    <Panel className="space-y-6">
      <PageTitle
        title="Favoris"
        description="Les produits que vous avez mis de côté."
      />
      <ProductGrid products={demoFavorites} favorite />
    </Panel>
  );
}
