import { SearchX } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { CartSkeleton } from "@/components/panier/cart-view";
import { Checkout } from "@/components/panier/checkout";
import { EmptyState } from "@/components/ui/empty-state";
import { PageTitle } from "@/components/ui/page-title";
import { Panel } from "@/components/ui/panel";
import { liveCatalogue } from "@/lib/data/source";

export const metadata: Metadata = { title: "Paiement" };

export default function CheckoutPage({ searchParams }: PageProps<"/commande">) {
  return (
    <Panel className="space-y-6">
      <PageTitle
        title="Paiement"
        description="Pas besoin de compte : un e-mail et un téléphone suffisent."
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
  if (produit === undefined) return <Checkout />;

  const product = await liveCatalogue.getProduct(String(produit));
  if (!product) {
    return (
      <EmptyState
        icon={SearchX}
        title="Ce produit n’est plus en vente"
        description="Retrouvez les produits disponibles dans le catalogue."
        action={{ href: "/produits", label: "Voir les produits" }}
      />
    );
  }
  return <Checkout product={product} />;
}
