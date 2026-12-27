import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ProductStatusBadge } from "@/components/admin/product-status-badge";
import { formats } from "@/components/produit/formats";
import { ProductCover } from "@/components/produit/product-cover";
import { buttonClass } from "@/components/ui/button";
import { PageTitle } from "@/components/ui/page-title";
import { listAdminProducts } from "@/lib/admin/produits";
import { AdminOnly } from "@/lib/auth/gates";
import type { CurrentUser } from "@/lib/auth/session";
import { formatFcfa } from "@/lib/prix";

export const metadata: Metadata = { title: "Produits" };

export default function AdminProductsPage() {
  return <AdminOnly path="/admin/produits">{renderAdminProducts}</AdminOnly>;
}

async function renderAdminProducts(admin: CurrentUser) {
  const products = await listAdminProducts(admin);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageTitle title="Produits" />
        <Link href="/admin/produits/nouveau" className={buttonClass()}>
          <Plus aria-hidden className="size-5" />
          Ajouter un produit
        </Link>
      </div>
      {products.length === 0 && (
        <p className="text-ink-muted">Aucun produit pour le moment.</p>
      )}
      <ul className="space-y-2">
        {products.map((product) => (
          <li
            key={product.id}
            className="relative flex items-center gap-4 rounded-2xl bg-canvas p-3"
          >
            <ProductCover
              product={product}
              sizes="64px"
              className="w-16 shrink-0 rounded-xl"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <h2 className="font-semibold sm:truncate">
                <Link
                  href={`/admin/produits/${product.id}`}
                  className="underline-offset-4 after:absolute after:inset-0 after:rounded-2xl hover:underline"
                >
                  {product.title}
                </Link>
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
                {formats[product.format].label}
                <ProductStatusBadge status={product.status} />
                {product.versions.length === 0 && "Aucun fichier"}
              </div>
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
