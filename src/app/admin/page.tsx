import { OrderList } from "@/components/admin/order-list";
import { SalesBars } from "@/components/admin/sales-bars";
import { PageTitle } from "@/components/ui/page-title";
import { Card } from "@/components/ui/panel";
import { AdminOnly } from "@/lib/auth/gates";
import { demoOrders, demoSales, sumPrices } from "@/lib/data/demo";
import { products } from "@/lib/data/demo-products";
import { formatFcfa } from "@/lib/prix";

export default function DashboardPage() {
  return <AdminOnly path="/admin">{renderDashboard}</AdminOnly>;
}

function renderDashboard() {
  const paid = demoOrders.filter(({ status }) => status === "payee");
  const revenue = paid.reduce(
    (total, order) => total + sumPrices(order.products),
    0,
  );
  const stats = [
    { label: "Encaissé", value: formatFcfa(revenue) },
    { label: "Commandes payées", value: paid.length },
    {
      label: "Paiements à vérifier",
      value: demoOrders.filter(({ status }) => status === "a_verifier").length,
    },
    { label: "Produits publiés", value: products.length },
  ];
  return (
    <>
      <PageTitle
        title="Tableau de bord"
        description="Sept derniers jours, chiffres de démonstration."
      />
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
        <SalesBars sales={demoSales} />
      </Card>
      <section className="space-y-3">
        <h2 className="text-xl font-bold">Dernières commandes</h2>
        <OrderList orders={demoOrders.slice(0, 3)} headingLevel="h3" />
      </section>
    </>
  );
}
