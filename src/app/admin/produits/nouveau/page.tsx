import type { Metadata } from "next";
import { ProductForm } from "@/components/admin/product-form";
import { Breadcrumb } from "@/components/mise-en-page/breadcrumb";
import { PageTitle } from "@/components/ui/page-title";
import { listAdminCategories } from "@/lib/admin/produits";
import { AdminOnly } from "@/lib/auth/gates";
import type { CurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Nouveau produit" };

export default function NewProductPage() {
  return (
    <AdminOnly path="/admin/produits/nouveau">{renderNewProduct}</AdminOnly>
  );
}

async function renderNewProduct(admin: CurrentUser) {
  const categories = await listAdminCategories(admin);
  return (
    <>
      <Breadcrumb
        items={[{ href: "/admin/produits", label: "Produits" }]}
        current="Nouveau"
      />
      <PageTitle
        title="Nouveau produit"
        description="Il reste invisible : vous enverrez ses fichiers à l’étape suivante, puis vous le mettrez en vente."
      />
      <ProductForm categories={categories} />
    </>
  );
}
