"use client";

import { Check, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { IconLink } from "@/components/mise-en-page/icon-link";
import { Button, buttonClass } from "@/components/ui/button";
import { syncTabs, useShop } from "@/lib/panier/store";

export function AddToCartButton({ slug }: { slug: string }) {
  const inCart = useShop(({ cart }) => cart.includes(slug));
  const addToCart = useShop((state) => state.addToCart);
  return (
    <div role="status" className="grid">
      {inCart ? (
        <Link href="/panier" className={buttonClass("secondary")}>
          <Check aria-hidden className="size-5 text-digital" />
          Dans le panier, voir
        </Link>
      ) : (
        <Button variant="secondary" onClick={() => addToCart(slug)}>
          <ShoppingCart aria-hidden className="size-5" />
          Ajouter au panier
        </Button>
      )}
    </div>
  );
}

export function CartLink({ className }: { className?: string }) {
  const count = useShop(({ cart }) => cart.length);
  useEffect(syncTabs, []);
  return (
    <IconLink
      href="/panier"
      label="Panier"
      icon={ShoppingCart}
      count={count}
      className={className}
    />
  );
}
