import type { Metadata } from "next";
import { CheckoutForm } from "@/components/panier/checkout-form";
import { PageTitle } from "@/components/ui/page-title";
import { Panel } from "@/components/ui/panel";
import { demoCart } from "@/lib/data/demo";

export const metadata: Metadata = { title: "Paiement" };

export default function CheckoutPage() {
  return (
    <Panel className="space-y-6">
      <PageTitle
        title="Paiement"
        description="Pas besoin de compte : un e-mail suffit pour recevoir vos fichiers."
      />
      <CheckoutForm items={demoCart} />
    </Panel>
  );
}
