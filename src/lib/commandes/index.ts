import "server-only";
import { cookies } from "next/headers";
import { getSupabaseConfig, parseEnv } from "@/lib/env";
import { getPaymentProvider } from "@/lib/paiement";
import { createServerClient } from "@/lib/supabase/clients";
import { createMemoryStore } from "./memory-store";
import { getOrderByToken } from "./service";
import { createSupabaseStore } from "./supabase-store";
import type { OrderStore, StoredOrder } from "./types";

const COOKIE = "commande";

// Même raison que pour la simulation : une seule mémoire pour tout le serveur.
const key = Symbol.for("boutique.commandes");
const holder = globalThis as { [key]?: Map<string, StoredOrder> };
const config = getSupabaseConfig();

/** Commandes dans Supabase, ou en mémoire quand il n'est pas configuré. */
export const orderStore: OrderStore = config
  ? createSupabaseStore(createServerClient(config.url, config.secretKey))
  : createMemoryStore((holder[key] ??= new Map()));

/** Garde le jeton dans un cookie que JavaScript ne peut pas lire. */
export async function rememberOrder(token: string) {
  const { NEXT_PUBLIC_SITE_URL } = parseEnv(process.env);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: NEXT_PUBLIC_SITE_URL.startsWith("https://"),
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

/** Dernière commande passée sur cet appareil. */
export async function getCurrentOrder(): Promise<StoredOrder | undefined> {
  const token = (await cookies()).get(COOKIE)?.value;
  const provider = getPaymentProvider();
  if (!provider) return undefined;
  return getOrderByToken(token, { store: orderStore, provider });
}
