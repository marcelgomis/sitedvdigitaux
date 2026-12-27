import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { formats } from "@/components/produit/formats";
import { ProductCover } from "@/components/produit/product-cover";
import { buttonClass } from "@/components/ui/button";
import { PageTitle } from "@/components/ui/page-title";
import { AdminOnly } from "@/lib/auth/gates";
import { products } from "@/lib/data/demo-products";
import { formatFcfa } from "@/lib/prix";

export const metadata: Metadata = { title: "Produits" };

export default function AdminProductsPage() {
  return <AdminOnly path="/admin/produits">{renderAdminProducts}</AdminOnly>;
}

function renderAdminProducts() {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageTitle title="Produits" />
        <Link href="/admin/produits/nouveau" className={buttonClass()}>
          <Plus aria-hidden className="size-5" />
          Ajouter un produit
        </Link>
      </div>
      <ul className="space-y-2">
        {products.map((product) => (
          <li
            key={product.slug}
            className="flex items-center gap-4 rounded-2xl bg-canvas p-3"
          >
            <ProductCover
              product={product}
              className="w-16 shrink-0 rounded-xl"
            />
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold sm:truncate">{product.title}</h2>
              <p className="text-sm text-ink-muted">
                {formats[product.format].label}, publié
              </p>
            </div>
            <p className="font-bold whitespace-nowrap">
              {formatFcfa(product.price)}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
