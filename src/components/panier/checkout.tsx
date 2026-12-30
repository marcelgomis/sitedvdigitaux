"use client";

import { useHydrated } from "@/hooks/use-hydrated";
import { useProducts } from "@/hooks/use-products";
import type { Product } from "@/lib/data/types";
import { useShop } from "@/lib/panier/store";
import { LoadError } from "@/components/ui/load-error";
import { CartSkeleton, EmptyCart } from "./cart-view";
import { CheckoutForm, type PaymentInfo } from "./checkout-form";

type CheckoutProps = { product?: Product; payment: PaymentInfo };

/** Achat direct d'un produit, sans toucher au panier, ou panier entier. */
export function Checkout({ product, payment }: CheckoutProps) {
  return product ? (
    <CheckoutForm items={[product]} payment={payment} />
  ) : (
    <CartCheckout payment={payment} />
  );
}

function CartCheckout({ payment }: Pick<CheckoutProps, "payment">) {
  const hydrated = useHydrated();
  const slugs = useShop(({ cart }) => cart);
  const { products, loading, failed, retry } = useProducts(slugs);

  if (!hydrated || loading) return <CartSkeleton />;
  if (failed) return <LoadError onRetry={retry} />;
  if (products.length === 0) return <EmptyCart />;
  return <CheckoutForm items={products} payment={payment} />;
}
