import type { Metadata } from "next";
import { CataloguePage } from "@/components/produit/catalogue-page";
import { catalogue } from "@/lib/data";

export const metadata: Metadata = {
  title: "Produits digitaux",
  description:
    "Tous nos e-books, formations et modèles à télécharger, payés avec Wave, Orange Money ou carte bancaire.",
};

export default async function ProductsPage({
  searchParams,
}: PageProps<"/produits">) {
  return (
    <CataloguePage
      title="Produits digitaux"
      description="E-books, formations et modèles à télécharger après paiement Wave, Orange Money ou carte."
      categories={await catalogue.listCategories()}
      searchParams={searchParams}
    />
  );
}
