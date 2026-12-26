import type { Metadata } from "next";
import { ProductForm } from "@/components/admin/product-form";
import { Breadcrumb } from "@/components/mise-en-page/breadcrumb";
import { PageTitle } from "@/components/ui/page-title";
import { categories } from "@/lib/data/demo";

export const metadata: Metadata = { title: "Nouveau produit" };

export default function NewProductPage() {
  return (
    <>
      <Breadcrumb
        items={[{ href: "/admin/produits", label: "Produits" }]}
        current="Nouveau"
      />
      <PageTitle title="Nouveau produit" />
      <ProductForm categories={categories} />
    </>
  );
}
