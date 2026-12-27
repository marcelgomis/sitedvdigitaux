import Link from "next/link";
import { OrderList } from "@/components/admin/order-list";
import { SalesBars } from "@/components/admin/sales-bars";
import { PageTitle } from "@/components/ui/page-title";
import { Card } from "@/components/ui/panel";
import { getDashboard, listOrders } from "@/lib/admin/commandes";
import { AdminOnly } from "@/lib/auth/gates";
import type { CurrentUser } from "@/lib/auth/session";
import { formatFcfa } from "@/lib/prix";

const DAYS = 30;

export default function DashboardPage() {
  return <AdminOnly path="/admin">{renderDashboard}</AdminOnly>;
}

async function renderDashboard(admin: CurrentUser) {
  const [figures, { orders }] = await Promise.all([
    getDashboard(admin, DAYS),
    listOrders(admin, { search: "", page: 1 }),
  ]);
  const stats = [
    { label: "Encaissé", value: formatFcfa(figures.revenue) },
    { label: "Commandes payées", value: figures.paid },
    { label: "Paiements à vérifier", value: figures.to_verify },
    { label: "Produits en vente", value: figures.published },
  ];
  return (
    <>
      <PageTitle
        title="Tableau de bord"
        description={`Encaissements et ventes des ${DAYS} derniers jours, hors remboursements.`}
      />
      {figures.to_verify > 0 && (
        <p className="rounded-2xl bg-rose-100 p-4 font-medium text-rose-900">
          Un montant reçu ne correspond pas à la commande.{" "}
          <Link
            href="/admin/commandes?etat=a_verifier"
            className="underline underline-offset-4"
          >
            Voir les paiements à vérifier
          </Link>
        </p>
      )}
      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map(({ label, value }) => (
          <div
            key={label}
            className="flex flex-col justify-between gap-1 rounded-2xl bg-canvas p-4"
          >
            <dt className="text-sm text-ink-muted">{label}</dt>
            <dd className="text-xl font-bold sm:text-2xl">{value}</dd>
          </div>
        ))}
      </dl>
      <Card className="space-y-5">
        <h2 className="text-xl font-bold">Ventes par produit</h2>
        {figures.sales.length > 0 ? (
          <SalesBars sales={figures.sales} />
        ) : (
          <p className="text-ink-muted">Aucune vente sur cette période.</p>
        )}
      </Card>
      <section className="space-y-3">
        <h2 className="text-xl font-bold">Dernières commandes</h2>
        {orders.length > 0 ? (
          <OrderList orders={orders.slice(0, 5)} headingLevel="h3" />
        ) : (
          <p className="text-ink-muted">Aucune commande pour le moment.</p>
        )}
      </section>
    </>
  );
}
