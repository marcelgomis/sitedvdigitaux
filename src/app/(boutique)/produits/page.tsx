import type { Metadata } from "next";
import { Catalogue } from "@/components/produit/catalogue";
import { categories, products } from "@/lib/data/demo";

export const metadata: Metadata = { title: "Produits digitaux" };

export default function ProductsPage() {
  return (
    <Catalogue
      title="Produits digitaux"
      description="E-books, formations et modèles à télécharger après paiement Wave, Orange Money ou carte."
      products={products}
      categories={categories}
    />
  );
}
