import type { Metadata } from "next";
import { Rating } from "@/components/produit/rating";
import { Button } from "@/components/ui/button";
import { PageTitle } from "@/components/ui/page-title";
import { Card } from "@/components/ui/panel";
import { AdminOnly } from "@/lib/auth/gates";
import { reviews } from "@/lib/data/demo";
import { formatDate } from "@/lib/date";

export const metadata: Metadata = { title: "Avis" };

export default function AdminReviewsPage() {
  return <AdminOnly path="/admin/avis">{renderAdminReviews}</AdminOnly>;
}

function renderAdminReviews() {
  return (
    <>
      <PageTitle
        title="Avis à modérer"
        description="Un avis n’apparaît sur le site qu’après votre accord."
      />
      <ul className="space-y-3">
        {reviews.map((review) => (
          <li key={review.author}>
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">{review.author}</h2>
                <Rating average={review.rating} />
              </div>
              <p>{review.text}</p>
              <p className="text-sm text-ink-muted">
                {formatDate(review.createdAt)}
              </p>
              {/* La modération est branchée en phase 5. */}
              <div className="flex flex-wrap gap-2">
                <Button disabled>Publier</Button>
                <Button variant="secondary" disabled>
                  Refuser
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
