import type { Metadata } from "next";
import Link from "next/link";
import { OrderStatusBadge } from "@/components/ui/order-status-badge";
import { PageTitle } from "@/components/ui/page-title";
import { Card } from "@/components/ui/panel";
import { demoOrders, sumPrices } from "@/lib/data/demo";
import { formatDate } from "@/lib/date";
import { formatFcfa } from "@/lib/prix";

export const metadata: Metadata = { title: "Mon compte" };

export default function AccountPage() {
  return (
    <>
      <PageTitle
        title="Bonjour Awa"
        description="Voici vos dernières commandes."
      />
      <ul className="space-y-3">
        {demoOrders.slice(0, 2).map((order) => (
          <li key={order.reference}>
            <Card className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">{order.reference}</h2>
                <OrderStatusBadge status={order.status} />
              </div>
              <p>{order.products.map(({ title }) => title).join(", ")}</p>
              <p className="flex flex-wrap justify-between gap-2 text-sm text-ink-muted">
                <span>{formatDate(order.createdAt)}</span>
                <span>{formatFcfa(sumPrices(order.products))}</span>
              </p>
            </Card>
          </li>
        ))}
      </ul>
      <Link
        href="/compte/achats"
        className="inline-flex min-h-11 items-center font-semibold text-brand"
      >
        Voir mes fichiers
      </Link>
    </>
  );
}
