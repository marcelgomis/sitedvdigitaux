import { PackageSearch } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { CartSkeleton } from "@/components/panier/cart-view";
import { PaymentResult } from "@/components/panier/payment-result";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import { getCurrentOrder } from "@/lib/commandes";

export const metadata: Metadata = { title: "Votre commande" };

export default function OrderResultPage() {
  return (
    <Panel>
      <Suspense fallback={<CartSkeleton />}>
        <CurrentOrder />
      </Suspense>
    </Panel>
  );
}

async function CurrentOrder() {
  const order = await getCurrentOrder();
  if (order) return <PaymentResult order={order} />;
  return (
    <>
      <h1 className="sr-only">Votre commande</h1>
      <EmptyState
        icon={PackageSearch}
        title="Aucune commande sur cet appareil"
        description="Votre dernière commande s’affichera ici après un achat."
        action={{ href: "/produits", label: "Voir les produits" }}
      />
    </>
  );
}
