import { ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import { DownloadList } from "@/components/panier/download-list";
import { EmptyState } from "@/components/ui/empty-state";
import { PageTitle } from "@/components/ui/page-title";
import { UserOnly } from "@/lib/auth/gates";
import type { CurrentUser } from "@/lib/auth/session";
import { listMyOrders } from "@/lib/compte";

export const metadata: Metadata = { title: "Mes achats" };

export default function PurchasesPage() {
  return <UserOnly path="/compte/achats">{renderPurchases}</UserOnly>;
}

async function renderPurchases(user: CurrentUser) {
  const orders = await listMyOrders(user);
  const items = orders
    .filter(({ status }) => status === "payee")
    .flatMap((order) => order.items);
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
        <DownloadList items={items} />
      )}
    </>
  );
}
