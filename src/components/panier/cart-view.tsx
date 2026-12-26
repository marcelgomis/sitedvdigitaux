"use client";

import { Lock, ShoppingCart, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ProductCover } from "@/components/produit/product-cover";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Card } from "@/components/ui/panel";
import { Price } from "@/components/ui/price";
import type { Product } from "@/lib/data/types";
import { OrderSummary } from "./order-summary";

/** Les retraits ne sont pas encore conservés : ce sera fait en phase 2. */
export function CartView({ initialItems }: { initialItems: Product[] }) {
  const [items, setItems] = useState(initialItems);

  if (items.length === 0) return <EmptyCart />;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
      <ul className="space-y-3">
        {items.map((product) => (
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
                <Price amount={product.price} compareAt={product.compareAt} />
                <button
                  type="button"
                  aria-label={`Retirer ${product.title}`}
                  onClick={() =>
                    setItems(items.filter(({ slug }) => slug !== product.slug))
                  }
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
        <OrderSummary items={items} />
        <Link href="/commande" className={buttonClass("primary", "w-full")}>
          <Lock aria-hidden className="size-5" />
          Passer au paiement
        </Link>
      </Card>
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
