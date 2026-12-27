import { ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { OrderStatusBadge } from "@/components/ui/order-status-badge";
import { PageTitle } from "@/components/ui/page-title";
import { Card } from "@/components/ui/panel";
import { UserOnly } from "@/lib/auth/gates";
import { type CurrentUser, isAdmin } from "@/lib/auth/session";
import { getMyProfile, listMyOrders } from "@/lib/compte";
import { formatDate } from "@/lib/date";
import { formatFcfa } from "@/lib/prix";

export const metadata: Metadata = { title: "Mon compte" };

export default function AccountPage() {
  return <UserOnly path="/compte">{renderSummary}</UserOnly>;
}

async function renderSummary(user: CurrentUser) {
  const [profile, orders, admin] = await Promise.all([
    getMyProfile(user),
    listMyOrders(user),
    isAdmin(user),
  ]);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageTitle
          title={profile.name ? `Bonjour ${profile.name}` : "Bonjour"}
          description="Voici vos commandes."
        />
        {admin && (
          <Link href="/admin" className={buttonClass("secondary")}>
            Administration
          </Link>
        )}
      </div>
      {orders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Aucune commande"
          description="Vos commandes faites avec cette adresse e-mail apparaîtront ici."
          action={{ href: "/produits", label: "Voir les produits" }}
        />
      ) : (
        <>
          <ul className="space-y-3">
            {orders.map((order) => (
              <li key={order.reference}>
                <Card className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-semibold">{order.reference}</h2>
                    <OrderStatusBadge status={order.status} />
                  </div>
                  <p>{order.items.map(({ title }) => title).join(", ")}</p>
                  <p className="flex flex-wrap justify-between gap-2 text-sm text-ink-muted">
                    <span>{formatDate(order.createdAt)}</span>
                    <span>{formatFcfa(order.total)}</span>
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
      )}
    </>
  );
}
