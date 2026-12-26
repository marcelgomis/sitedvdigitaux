"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useShop } from "@/lib/panier/store";

/** Retire du panier ce qui vient d'être acheté. */
export function ClearPurchased({ slugs }: { slugs: string[] }) {
  const remove = useShop(({ removeFromCart }) => removeFromCart);
  const key = slugs.join(",");
  useEffect(() => remove(key.split(",")), [key, remove]);
  return null;
}

const DELAY = 4000;
const MAX_REFRESHES = 45;

/** Redemande l'état du paiement pendant trois minutes, onglet visible. */
export function RefreshWhilePending() {
  const router = useRouter();
  useEffect(() => {
    let count = 0;
    const timer = setInterval(() => {
      if (document.hidden) return;
      router.refresh();
      if (++count >= MAX_REFRESHES) clearInterval(timer);
    }, DELAY);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
