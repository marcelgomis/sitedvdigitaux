import type { Metadata } from "next";
import { PaymentResult } from "@/components/panier/payment-result";
import { Panel } from "@/components/ui/panel";
import { demoCart } from "@/lib/data/demo";

export const metadata: Metadata = { title: "Votre commande" };

export default function OrderResultPage() {
  return (
    <Panel>
      <PaymentResult state="confirme" products={demoCart} />
    </Panel>
  );
}
