import type { Metadata } from "next";
import { Rating } from "@/components/produit/rating";
import { ActionForm } from "@/components/ui/action-form";
import { PageTitle } from "@/components/ui/page-title";
import { Card } from "@/components/ui/panel";
import { moderateReview } from "@/lib/admin/actions";
import { type AdminReview, listAdminReviews } from "@/lib/admin/avis";
import { AdminOnly } from "@/lib/auth/gates";
import type { CurrentUser } from "@/lib/auth/session";
import { formatDate } from "@/lib/date";

export const metadata: Metadata = { title: "Avis" };

export default function AdminReviewsPage() {
  return <AdminOnly path="/admin/avis">{renderAdminReviews}</AdminOnly>;
}

async function renderAdminReviews(admin: CurrentUser) {
  const { pending, done } = await listAdminReviews(admin);
  return (
    <>
      <PageTitle
        title="Avis à modérer"
        description="Un avis n’apparaît sur le site qu’après votre accord."
      />
      {pending.length > 0 ? (
        <ReviewList reviews={pending} headingLevel="h2" />
      ) : (
        <p className="text-ink-muted">Aucun avis en attente.</p>
      )}
      {done.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">Déjà traités</h2>
          <ReviewList reviews={done} headingLevel="h3" />
        </section>
      )}
    </>
  );
}

function ReviewList({
  reviews,
  headingLevel: Heading,
}: {
  reviews: AdminReview[];
  headingLevel: "h2" | "h3";
}) {
  return (
    <ul className="space-y-3">
      {reviews.map((review) => (
        <li key={review.id}>
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Heading className="font-semibold">{review.author}</Heading>
              <Rating average={review.rating} />
            </div>
            <p className="wrap-break-word whitespace-pre-line">{review.text}</p>
            <p className="text-sm text-ink-muted">
              {review.product.title}, {formatDate(review.created_at)}
              {review.status === "publie" && ", publié"}
              {review.status === "refuse" && ", refusé"}
            </p>
            <div className="flex flex-wrap gap-2">
              {review.status !== "publie" && (
                <ActionForm
                  action={moderateReview}
                  hidden={{ id: review.id, status: "publie" }}
                  submitLabel="Publier"
                />
              )}
              {review.status !== "refuse" && (
                <ActionForm
                  action={moderateReview}
                  hidden={{ id: review.id, status: "refuse" }}
                  variant="secondary"
                  submitLabel={
                    review.status === "publie" ? "Retirer du site" : "Refuser"
                  }
                />
              )}
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}
