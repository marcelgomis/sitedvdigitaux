import type { Metadata } from "next";
import { OrderList } from "@/components/admin/order-list";
import { PageTitle } from "@/components/ui/page-title";
import { AdminOnly } from "@/lib/auth/gates";
import { demoOrders } from "@/lib/data/demo";

export const metadata: Metadata = { title: "Commandes" };

export default function AdminOrdersPage() {
  return <AdminOnly path="/admin/commandes">{renderAdminOrders}</AdminOnly>;
}

function renderAdminOrders() {
  return (
    <>
      <PageTitle
        title="Commandes"
        description="« À vérifier » signale un montant reçu différent du montant attendu."
      />
      <OrderList orders={demoOrders} />
    </>
  );
}
