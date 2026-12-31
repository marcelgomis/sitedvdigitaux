import { SearchX } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CartSkeleton } from "@/components/panier/cart-view";
import { Checkout } from "@/components/panier/checkout";
import { EmptyState } from "@/components/ui/empty-state";
import { PageTitle } from "@/components/ui/page-title";
import { Panel } from "@/components/ui/panel";
import { checkoutPath, SIGNUP_PATH, withNext } from "@/lib/auth/paths";
import { getUser } from "@/lib/auth/session";
import { liveCatalogue } from "@/lib/data/source";
import { getSupabaseConfig } from "@/lib/env";
import { paysOnWhatsapp } from "@/lib/paiement/textes";
import { getSeller } from "@/lib/vendeur";

export const metadata: Metadata = { title: "Paiement" };

export default function CheckoutPage({ searchParams }: PageProps<"/commande">) {
  return (
    <Panel className="space-y-6">
      <PageTitle
        title="Paiement"
        description="Vérifiez votre commande, puis choisissez comment payer."
      />
      <Suspense fallback={<CartSkeleton />}>
        <RequestedCheckout searchParams={searchParams} />
      </Suspense>
    </Panel>
  );
}

async function RequestedCheckout({
  searchParams,
}: Pick<PageProps<"/commande">, "searchParams">) {
  const { produit } = await searchParams;
  const product =
    produit === undefined
      ? undefined
      : await liveCatalogue.getProduct(String(produit));
  if (produit !== undefined && !product) {
    return (
      <EmptyState
        icon={SearchX}
        title="Ce produit n’est plus en vente"
        description="Retrouvez les produits disponibles dans le catalogue."
        action={{ href: "/produits", label: "Voir les produits" }}
      />
    );
  }

  const user = await getUser();
  // Avec les données locales, il n'y a pas de comptes : l'achat reste ouvert.
  if (!user && getSupabaseConfig()) {
    redirect(withNext(SIGNUP_PATH, checkoutPath(product?.slug)));
  }
  const payment = {
    onWhatsapp: paysOnWhatsapp(),
    questionsUrl: getSeller().whatsappUrl,
  };
  return <Checkout product={product} payment={payment} email={user?.email} />;
}
