import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CategoryForm } from "@/components/admin/category-form";
import { Breadcrumb } from "@/components/mise-en-page/breadcrumb";
import { ActionForm } from "@/components/ui/action-form";
import { LoadingLines } from "@/components/ui/loading-lines";
import { PageTitle } from "@/components/ui/page-title";
import { Card } from "@/components/ui/panel";
import { deleteCategory } from "@/lib/admin/actions-rayons";
import { getAdminCategory } from "@/lib/admin/rayons";
import { AdminOnly } from "@/lib/auth/gates";
import type { CurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Modifier un rayon" };

export default function EditCategoryPage({
  params,
}: PageProps<"/admin/rayons/[id]">) {
  return (
    <Suspense fallback={<LoadingLines />}>
      {params.then(({ id }) => (
        <AdminOnly path={`/admin/rayons/${encodeURIComponent(id)}`}>
          {(admin) => renderCategory(admin, id)}
        </AdminOnly>
      ))}
    </Suspense>
  );
}

async function renderCategory(admin: CurrentUser, id: string) {
  const category = await getAdminCategory(admin, id);
  if (!category) notFound();
  return (
    <>
      <Breadcrumb
        items={[{ href: "/admin/rayons", label: "Rayons" }]}
        current={category.name}
      />
      <PageTitle title={category.name} />
      <Card className="max-w-xl">
        <CategoryForm category={category} />
      </Card>
      <Card
        aria-labelledby="supprimer"
        className="max-w-xl space-y-4 bg-canvas"
      >
        <h2 id="supprimer" className="text-xl font-bold">
          Supprimer le rayon
        </h2>
        {category.productCount > 0 ? (
          <p>
            Ce rayon contient des produits. Pour le supprimer, changez d’abord
            leur rayon, y compris ceux qui ne sont plus en vente.
          </p>
        ) : (
          <ActionForm
            action={deleteCategory}
            hidden={{ id: category.id }}
            variant="secondary"
            confirm="Je veux supprimer ce rayon définitivement."
            submitLabel="Supprimer"
          />
        )}
      </Card>
    </>
  );
}
