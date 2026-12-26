"use client";

import { useEffect, useState } from "react";
import type { Product } from "@/lib/data/types";

type Loaded = { key: string; products: Product[] };

/** Charge les produits d'une liste d'identifiants, prix à jour compris. */
export function useProducts(slugs: string[]) {
  const key = slugs.join(",");
  const [loaded, setLoaded] = useState<Loaded>({ key: "", products: [] });
  const [failedKey, setFailedKey] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    fetch(`/api/produits?slugs=${encodeURIComponent(key)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Statut ${response.status}`);
        setLoaded({ key, products: (await response.json()) as Product[] });
        setFailedKey(undefined);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailedKey(key);
      });
    return () => controller.abort();
  }, [key, attempt]);

  const products = slugs.flatMap(
    (slug) => loaded.products.find((product) => product.slug === slug) ?? [],
  );
  const complete = products.length === slugs.length;
  const settled = complete || loaded.key === key;

  return {
    products,
    loading: !settled && failedKey !== key,
    failed: !settled && failedKey === key,
    /** Produits retirés de la vente depuis leur ajout. */
    missing: settled
      ? slugs.filter((slug) => !products.some((item) => item.slug === slug))
      : [],
    retry: () => {
      setFailedKey(undefined);
      setAttempt((value) => value + 1);
    },
  };
}
