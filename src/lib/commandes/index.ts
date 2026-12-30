import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { after } from "next/server";
import { sendEmail } from "@/lib/email";
import { messages } from "@/lib/email/messages";
import { getSupabaseConfig, parseEnv } from "@/lib/env";
import { getPaymentProvider } from "@/lib/paiement";
import { createServerClient } from "@/lib/supabase/clients";
import { createMemoryStore } from "./memory-store";
import { sendReceipt } from "./recu";
import { getOrderByToken } from "./service";
import { createSupabaseStore } from "./supabase-store";
import type { OrderStore, StoredOrder } from "./types";

const COOKIE = "commande";

// Même raison que pour la simulation : une seule mémoire pour tout le serveur.
const key = Symbol.for("boutique.commandes");
const holder = globalThis as { [key]?: OrderStore };
const config = getSupabaseConfig();

/** Commandes dans Supabase, ou en mémoire quand il n'est pas configuré. */
export const orderStore: OrderStore = config
  ? createSupabaseStore(createServerClient(config.url, config.secretKey))
  : (holder[key] ??= createMemoryStore());

export function emailDependencies() {
  const { NEXT_PUBLIC_SITE_URL } = parseEnv(process.env);
  return { store: orderStore, send: sendEmail, siteUrl: NEXT_PUBLIC_SITE_URL };
}

/** Reçu au client, ou alerte au vendeur. Un échec ne touche pas la commande. */
export async function notifyAbout(order: StoredOrder) {
  try {
    if (order.status === "payee") {
      await sendReceipt(order, emailDependencies());
    }
    if (order.status === "a_verifier") {
      const { ALERT_EMAIL, NEXT_PUBLIC_SITE_URL } = parseEnv(process.env);
      console.error(`Paiement à vérifier : ${order.reference}`);
      const link = new URL(
        "/admin/commandes?etat=a_verifier",
        NEXT_PUBLIC_SITE_URL,
      );
      if (ALERT_EMAIL) {
        await sendEmail(ALERT_EMAIL, messages.alerte(order, link.href));
      }
    }
  } catch (error) {
    console.error(`E-mail non envoyé : ${order.reference}`, error);
  }
}

/** Les e-mails partent après la réponse : le client n'attend pas. */
export const onSettled = (order: StoredOrder) =>
  after(() => notifyAbout(order));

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

/** À la déconnexion : l'ordinateur peut servir à quelqu'un d'autre. */
export async function forgetOrder() {
  (await cookies()).delete(COOKIE);
}

/** Dernière commande passée ou ouverte sur cet appareil. */
export async function getCurrentOrder(): Promise<StoredOrder | undefined> {
  const token = (await cookies()).get(COOKIE)?.value;
  // La suite lit l'heure : Next.js doit attendre une vraie visite.
  await io();
  return getOrderByToken(token, {
    store: orderStore,
    provider: getPaymentProvider(),
    onSettled,
  });
}
