import type { Metadata } from "next";
import { CartView } from "@/components/panier/cart-view";
import { PageTitle } from "@/components/ui/page-title";
import { Panel } from "@/components/ui/panel";

export const metadata: Metadata = { title: "Panier" };

export default function CartPage() {
  return (
    <Panel className="space-y-6">
      <PageTitle title="Panier" />
      <CartView />
    </Panel>
  );
}
