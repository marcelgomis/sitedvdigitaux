import { createHash, timingSafeEqual } from "node:crypto";
import { notifyAbout, onSettled, orderStore } from "@/lib/commandes";
import { reconcile } from "@/lib/commandes/service";
import { parseEnv } from "@/lib/env";
import { getPaymentProvider } from "@/lib/paiement";

export const maxDuration = 60;

const digest = (value: string) => createHash("sha256").update(value).digest();

/**
 * Tâche planifiée : revérifie les paiements en attente, renvoie les reçus qui
 * n'ont pas pu partir et supprime les liens périmés. Vercel l'appelle avec
 * CRON_SECRET (voir vercel.json).
 */
export async function GET(request: Request) {
  const { CRON_SECRET } = parseEnv(process.env);
  const received = request.headers.get("authorization") ?? "";
  if (
    !CRON_SECRET ||
    !timingSafeEqual(digest(received), digest(`Bearer ${CRON_SECRET}`))
  ) {
    return new Response(null, { status: 401 });
  }

  const provider = getPaymentProvider();
  const result = provider
    ? await reconcile({ store: orderStore, provider, onSettled })
    : { checked: 0, failed: 0 };
  const unsent = await orderStore.listUnsentReceipts(20);
  for (const order of unsent) await notifyAbout(order);
  await orderStore.removeExpiredLinks();
  return Response.json({ ...result, receipts: unsent.length });
}
