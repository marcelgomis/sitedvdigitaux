"use client";

import { Lock, ShoppingCart, Trash2 } from "lucide-react";
import Link from "next/link";
import { ProductCover } from "@/components/produit/product-cover";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadError } from "@/components/ui/load-error";
import { Card } from "@/components/ui/panel";
import { Price } from "@/components/ui/price";
import { useHydrated } from "@/hooks/use-hydrated";
import { useProducts } from "@/hooks/use-products";
import { useShop } from "@/lib/panier/store";
import { OrderSummary } from "./order-summary";

export function CartView() {
  const hydrated = useHydrated();
  const slugs = useShop(({ cart }) => cart);
  const remove = useShop(({ removeFromCart }) => removeFromCart);
  const { products, loading, failed, missing, retry } = useProducts(slugs);

  if (!hydrated || loading) return <CartSkeleton />;
  if (slugs.length === 0) return <EmptyCart />;
  if (failed) return <LoadError onRetry={retry} />;

  return (
    <div className="space-y-4">
      {missing.length > 0 && <MissingNotice onRemove={() => remove(missing)} />}
      {products.length > 0 && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <ul className="space-y-3">
            {products.map((product) => (
              <li
                key={product.slug}
                className="flex gap-4 rounded-card bg-canvas p-3"
              >
                <ProductCover
                  product={product}
                  className="w-24 shrink-0 self-start sm:w-28"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1 py-1">
                  <h2 className="leading-snug font-semibold">
                    <Link
                      href={`/produits/${product.slug}`}
                      className="underline-offset-4 hover:underline"
                    >
                      {product.title}
                    </Link>
                  </h2>
                  <p className="text-sm text-ink-muted">{product.file.type}</p>
                  <div className="mt-auto flex items-center justify-between gap-2">
                    <Price
                      amount={product.price}
                      compareAt={product.compareAt}
                    />
                    <button
                      type="button"
                      aria-label={`Retirer ${product.title}`}
                      onClick={() => remove([product.slug])}
                      className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-line"
                    >
                      <Trash2 aria-hidden className="size-5" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <Card className="space-y-5">
            <OrderSummary items={products} />
            <Link href="/commande" className={buttonClass("primary", "w-full")}>
              <Lock aria-hidden className="size-5" />
              Passer au paiement
            </Link>
          </Card>
        </div>
      )}
    </div>
  );
}

function MissingNotice({ onRemove }: { onRemove: () => void }) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-100 p-4 text-amber-900"
    >
      <p>Un produit de votre panier n’est plus en vente.</p>
      <button
        type="button"
        onClick={onRemove}
        className="min-h-11 font-semibold underline underline-offset-4"
      >
        Le retirer
      </button>
    </div>
  );
}

export function EmptyCart() {
  return (
    <EmptyState
      icon={ShoppingCart}
      title="Votre panier est vide"
      description="Ajoutez un e-book, une formation ou un modèle pour commencer."
      action={{ href: "/produits", label: "Voir les produits" }}
    />
  );
}

export function CartSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Chargement</span>
      <div aria-hidden className="animate-pulse space-y-3">
        <div className="h-32 rounded-card bg-canvas" />
        <div className="h-32 rounded-card bg-canvas" />
      </div>
    </div>
  );
}
