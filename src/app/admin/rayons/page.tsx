import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { PageTitle } from "@/components/ui/page-title";
import { listCategoriesWithCounts } from "@/lib/admin/rayons";
import { AdminOnly } from "@/lib/auth/gates";
import type { CurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Rayons" };

export default function AdminCategoriesPage() {
  return <AdminOnly path="/admin/rayons">{renderCategories}</AdminOnly>;
}

async function renderCategories(admin: CurrentUser) {
  const categories = await listCategoriesWithCounts(admin);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageTitle
          title="Rayons"
          description="Ils s’affichent sur l’accueil dans cet ordre."
        />
        <Link href="/admin/rayons/nouveau" className={buttonClass()}>
          <Plus aria-hidden className="size-5" />
          Ajouter un rayon
        </Link>
      </div>
      {categories.length === 0 && (
        <p className="text-ink-muted">
          Aucun rayon pour le moment. Créez-en un avant d’ajouter un produit.
        </p>
      )}
      <ul className="space-y-2">
        {categories.map(({ id, name, description, productCount }) => (
          <li
            key={id}
            className="relative flex items-center justify-between gap-4 rounded-2xl bg-canvas p-5"
          >
            <div className="min-w-0">
              <h2 className="font-semibold">
                <Link
                  href={`/admin/rayons/${id}`}
                  className="underline-offset-4 after:absolute after:inset-0 after:rounded-2xl hover:underline"
                >
                  {name}
                </Link>
              </h2>
              <p className="text-sm text-ink-muted">{description}</p>
            </div>
            <p className="text-sm whitespace-nowrap">
              {productCount} {productCount > 1 ? "produits" : "produit"}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
