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

/**
 * Redemande l'état du paiement pendant trois minutes, onglet visible, puis à
 * chaque retour sur la page : le client a pu passer par une autre application.
 */
export function RefreshWhilePending() {
  const router = useRouter();
  useEffect(() => {
    let count = 0;
    const timer = setInterval(() => {
      if (document.hidden) return;
      router.refresh();
      if (++count >= MAX_REFRESHES) clearInterval(timer);
    }, DELAY);
    const onReturn = () => {
      if (!document.hidden) router.refresh();
    };
    document.addEventListener("visibilitychange", onReturn);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onReturn);
    };
  }, [router]);
  return null;
}
