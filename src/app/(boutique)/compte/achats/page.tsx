import { ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import { DownloadList } from "@/components/panier/download-list";
import { ActionForm } from "@/components/ui/action-form";
import { EmptyState } from "@/components/ui/empty-state";
import { PageTitle } from "@/components/ui/page-title";
import { Card } from "@/components/ui/panel";
import { UserOnly } from "@/lib/auth/gates";
import type { CurrentUser } from "@/lib/auth/session";
import { submitReview } from "@/lib/avis";
import { listMyOrders, listMyReviews, type MyReview } from "@/lib/compte";

export const metadata: Metadata = { title: "Mes achats" };

export default function PurchasesPage() {
  return <UserOnly path="/compte/achats">{renderPurchases}</UserOnly>;
}

async function renderPurchases(user: CurrentUser) {
  const [orders, reviews] = await Promise.all([
    listMyOrders(user),
    listMyReviews(user),
  ]);
  const items = orders
    .filter(({ status }) => status === "payee")
    .flatMap((order) => order.items);
  // Un seul avis par produit, même acheté deux fois.
  const products = [
    ...new Map(items.map((item) => [item.slug, item])).values(),
  ];
  return (
    <>
      <PageTitle
        title="Mes achats"
        description="Vos fichiers payés, à télécharger quand vous voulez."
      />
      {items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Aucun fichier"
          description="Vos achats faits avec cette adresse e-mail apparaîtront ici."
          action={{ href: "/produits", label: "Voir les produits" }}
        />
      ) : (
        <>
          <DownloadList items={items} />
          <section className="space-y-3">
            <h2 className="text-xl font-bold">Donner mon avis</h2>
            {products.map(({ slug, title }) => (
              <ReviewCard
                key={slug}
                slug={slug}
                title={title}
                review={reviews.find((review) => review.slug === slug)}
              />
            ))}
          </section>
        </>
      )}
    </>
  );
}

const statusText = {
  en_attente: "En attente de publication",
  publie: "Publié",
  refuse: "Non publié",
};

const ratings = ["5", "4", "3", "2", "1"].map((value) => ({
  value,
  label: `${value} sur 5`,
}));

function ReviewCard({
  slug,
  title,
  review,
}: {
  slug: string;
  title: string;
  review?: MyReview;
}) {
  return (
    <Card>
      <details>
        <summary className="min-h-11 cursor-pointer content-center font-semibold">
          {title}
          {review && (
            <span className="block text-sm font-normal text-ink-muted">
              {statusText[review.status]}
            </span>
          )}
        </summary>
        <div className="pt-4">
          <ActionForm
            action={submitReview}
            hidden={{ slug }}
            fields={[
              {
                name: "rating",
                label: "Note",
                options: ratings,
                defaultValue: String(review?.rating ?? 5),
              },
              {
                name: "text",
                label: "Votre avis",
                rows: 4,
                required: true,
                minLength: 10,
                maxLength: 1000,
                defaultValue: review?.text,
                hint: "Publié avec votre prénom et l’initiale de votre nom.",
              },
            ]}
            submitLabel={review ? "Modifier mon avis" : "Envoyer mon avis"}
          />
        </div>
      </details>
    </Card>
  );
}
