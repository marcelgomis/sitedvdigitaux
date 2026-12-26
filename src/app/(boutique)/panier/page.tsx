import type { Metadata } from "next";
import { CartView } from "@/components/panier/cart-view";
import { PageTitle } from "@/components/ui/page-title";
import { Panel } from "@/components/ui/panel";
import { demoCart } from "@/lib/data/demo";

export const metadata: Metadata = { title: "Panier" };

export default function CartPage() {
  return (
    <Panel className="space-y-6">
      <PageTitle title="Panier" />
      <CartView initialItems={demoCart} />
    </Panel>
  );
}
