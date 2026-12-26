"use client";

import { Heart } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadError } from "@/components/ui/load-error";
import { useHydrated } from "@/hooks/use-hydrated";
import { useProducts } from "@/hooks/use-products";
import { useShop } from "@/lib/panier/store";
import { ProductGrid, ProductGridSkeleton } from "./product-grid";

export function FavoritesView() {
  const hydrated = useHydrated();
  const slugs = useShop(({ favorites }) => favorites);
  const { products, loading, failed, retry } = useProducts(slugs);

  if (!hydrated || loading) return <ProductGridSkeleton count={4} />;
  if (failed) return <LoadError onRetry={retry} />;
  if (products.length === 0) {
    return (
      <EmptyState
        icon={Heart}
        title="Aucun favori"
        description="Touchez le cœur d’un produit pour le retrouver ici."
        action={{ href: "/produits", label: "Voir les produits" }}
      />
    );
  }
  return <ProductGrid products={products} />;
}
