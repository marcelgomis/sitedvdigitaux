import type { EmailContent } from "@/lib/email/messages";
import { messages } from "@/lib/email/messages";
import { createAccessTokens } from "./service";
import type { OrderStore, StoredOrder } from "./types";

type Dependencies = {
  store: OrderStore;
  send: (to: string, content: EmailContent) => Promise<void>;
  siteUrl: string;
};

export const accessUrl = (siteUrl: string, token: string) =>
  new URL(`/commande/acces/${token}`, siteUrl).href;

/**
 * Envoie le reçu une seule fois. En cas d'échec, la commande reste payée et
 * livrée : la tâche de rapprochement refera l'envoi.
 */
export async function sendReceipt(
  order: StoredOrder,
  { store, send, siteUrl }: Dependencies,
): Promise<void> {
  if (!(await store.claimReceipt(order.id))) return;
  const [token] = await createAccessTokens([order], store);
  await send(order.email, messages.recu(order, accessUrl(siteUrl, token)));
  await store.markReceiptSent(order.id);
}

/** Un seul e-mail, avec un nouveau lien pour chaque commande payée. */
export async function sendAccessLinks(
  email: string,
  { store, send, siteUrl }: Dependencies,
): Promise<void> {
  const orders = await store.listPaidByEmail(email, 10);
  if (orders.length === 0) return;
  const tokens = await createAccessTokens(orders, store);
  await send(
    email,
    messages.acces(
      orders.map(({ reference }, index) => ({
        label: `Ouvrir la commande ${reference}`,
        link: accessUrl(siteUrl, tokens[index]),
      })),
    ),
  );
}
