import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FileUpload } from "@/components/admin/file-upload";
import { ProductForm } from "@/components/admin/product-form";
import { ProductStatusBadge } from "@/components/admin/product-status-badge";
import { Breadcrumb } from "@/components/mise-en-page/breadcrumb";
import { ProductCover } from "@/components/produit/product-cover";
import { ActionForm } from "@/components/ui/action-form";
import { LoadingLines } from "@/components/ui/loading-lines";
import { PageTitle } from "@/components/ui/page-title";
import { Card } from "@/components/ui/panel";
import { setProductStatus } from "@/lib/admin/actions";
import {
  type AdminProduct,
  getAdminProduct,
  listAdminCategories,
} from "@/lib/admin/produits";
import { AdminOnly } from "@/lib/auth/gates";
import type { CurrentUser } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/date";
import { formatSize } from "@/lib/taille";

export const metadata: Metadata = { title: "Modifier un produit" };

export default function EditProductPage({
  params,
}: PageProps<"/admin/produits/[id]">) {
  return (
    <Suspense fallback={<LoadingLines />}>
      {params.then(({ id }) => (
        <AdminOnly path={`/admin/produits/${encodeURIComponent(id)}`}>
          {(admin) => renderProduct(admin, id)}
        </AdminOnly>
      ))}
    </Suspense>
  );
}

const toValues = (product: AdminProduct): Record<string, string> => ({
  id: product.id,
  title: product.title,
  summary: product.summary,
  description: product.description.join("\n\n"),
  format: product.format,
  category: product.categoryId,
  price: String(product.price),
  compareAt: String(product.compareAt ?? ""),
  fileContent: product.file.content,
  highlights: product.highlights.join("\n"),
  outline: product.outline.join("\n"),
  excerpt: product.excerpt,
  coverTheme: product.cover.theme,
  coverTitle: product.cover.title,
});

async function renderProduct(admin: CurrentUser, id: string) {
  const [product, categories] = await Promise.all([
    getAdminProduct(admin, id),
    listAdminCategories(admin),
  ]);
  if (!product) notFound();
  const isOnSale = product.status === "publie";
  const [current] = product.versions;

  return (
    <>
      <Breadcrumb
        items={[{ href: "/admin/produits", label: "Produits" }]}
        current={product.title}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle title={product.title} />
        <ProductStatusBadge status={product.status} />
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-2">
        <Card className="space-y-4">
          <h2 className="text-xl font-bold">Fichier vendu</h2>
          <p>
            {current
              ? `Version ${current.version}, ${formatSize(current.size)}, envoyée le ${formatDateTime(current.createdAt)}.`
              : "Aucun fichier pour le moment."}
          </p>
          <FileUpload
            productId={product.id}
            kind="fichier"
            label={current ? "Remplacer le fichier" : "Envoyer le fichier"}
            hint="PDF, ZIP, MP4, DOCX ou XLSX. Il reste privé. Les anciens acheteurs recevront aussi la nouvelle version."
          />
        </Card>
        <Card className="space-y-4">
          <h2 className="text-xl font-bold">Image de couverture</h2>
          <ProductCover product={product} sizes="160px" className="w-40" />
          <FileUpload
            productId={product.id}
            kind="couverture"
            label={
              product.cover.image ? "Remplacer l’image" : "Envoyer une image"
            }
            hint="Carrée, 5 Mo au maximum, en JPG, PNG, WebP ou AVIF. Laissez le haut libre : le bouton favori s’y affiche."
          />
        </Card>
      </div>

      <Card className="space-y-4">
        <h2 className="text-xl font-bold">Mise en vente</h2>
        {isOnSale && (
          <Link
            href={`/produits/${product.slug}`}
            className="inline-flex min-h-11 items-center font-semibold text-brand"
          >
            Voir la page du produit
          </Link>
        )}
        <div className="max-w-sm">
          <ActionForm
            key={product.status}
            action={setProductStatus}
            hidden={{
              id: product.id,
              status: isOnSale ? "archive" : "publie",
            }}
            variant={isOnSale ? "secondary" : "primary"}
            submitLabel={isOnSale ? "Retirer de la vente" : "Mettre en vente"}
          />
        </div>
      </Card>

      <ProductForm categories={categories} initial={toValues(product)} />
    </>
  );
}
