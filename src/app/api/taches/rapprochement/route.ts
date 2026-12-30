import { createHash, timingSafeEqual } from "node:crypto";
import { notifyAbout, onSettled, orderStore } from "@/lib/commandes";
import { reconcile } from "@/lib/commandes/service";
import { parseEnv } from "@/lib/env";
import { getPaymentProvider } from "@/lib/paiement";

export const maxDuration = 60;
/** Plus aucun reçu ne part ensuite : un envoi peut durer dix secondes. */
const RECEIPTS_LIMIT = 48_000;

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

  const start = Date.now();
  const provider = getPaymentProvider();
  const result = provider
    ? await reconcile({ store: orderStore, provider, onSettled })
    : { checked: 0, failed: 0 };
  const unsent = await orderStore.listUnsentReceipts(20);
  let receipts = 0;
  for (const order of unsent) {
    if (Date.now() - start > RECEIPTS_LIMIT) break;
    await notifyAbout(order);
    receipts += 1;
  }
  await orderStore.removeExpiredLinks();
  return Response.json({ ...result, receipts });
}
