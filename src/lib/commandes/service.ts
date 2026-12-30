import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { Catalogue } from "@/lib/data/catalogue";
import { WHATSAPP } from "@/lib/paiement/labels";
import type { PaymentProvider } from "@/lib/paiement/types";
import type { CheckoutInput } from "@/lib/validation/commande";
import type {
  OrderItem,
  OrderStore,
  Settlement,
  SettlementSource,
  StoredOrder,
} from "./types";

export const RETURN_PATH = "/commande/retour";
const HOUR = 60 * 60 * 1000;
/** PayDunya annule une facture impayée au bout de 24 heures. */
const EXPIRY = 26 * HOUR;
const LINK_LIFETIME = 90 * 24 * HOUR;

type Dependencies = {
  catalogue: Pick<Catalogue, "getProducts">;
  store: OrderStore;
  provider: PaymentProvider;
  /** Client connecté, vérifié par l'appelant. */
  userId?: string;
};
type PaymentDependencies = Pick<Dependencies, "store" | "provider"> & {
  /** Appelée quand la vérification a changé l'état de la commande. */
  onSettled?: (order: StoredOrder) => void;
};

export type CreateOrderResult =
  | { ok: true; token: string; redirectUrl: string }
  | { ok: false; reason: "produit-indisponible" | "prix-modifie" };

const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

/** Crée la commande et le paiement. Les prix viennent toujours du catalogue. */
export async function createOrder(
  input: CheckoutInput,
  { catalogue, store, provider, userId }: Dependencies,
): Promise<CreateOrderResult> {
  const slugs = [...new Set(input.slugs)];
  const products = await catalogue.getProducts(slugs);
  if (products.length !== slugs.length) {
    return { ok: false, reason: "produit-indisponible" };
  }

  const total = products.reduce((sum, { price }) => sum + price, 0);
  if (total !== input.expectedTotal) {
    return { ok: false, reason: "prix-modifie" };
  }

  const reference = `CMD-${randomBytes(4).toString("hex").toUpperCase()}`;
  const token = newToken();
  const payment = await provider.createCheckout({
    orderReference: reference,
    amount: total,
    email: input.email,
    phone: input.phone,
    method: input.method,
    returnPath: RETURN_PATH,
  });

  await store.insert({
    id: randomUUID(),
    reference,
    tokenHash: hashToken(token),
    userId: userId ?? null,
    email: input.email,
    phone: input.phone,
    method: input.method,
    createdAt: new Date().toISOString(),
    status: "en_attente",
    total,
    items: products.map(({ slug, title, price, file }) => ({
      id: randomUUID(),
      slug,
      title,
      price,
      file: { type: file.type, size: file.size },
    })),
    payment: { provider: provider.name, ...payment },
  });
  return { ok: true, token, redirectUrl: payment.redirectUrl };
}

const canSettle = ({ status }: Pick<StoredOrder, "status">) =>
  status === "en_attente" || status === "echouee" || status === "expiree";

/**
 * Seul chemin automatique vers l'état « payée » : retour du client,
 * notification et rapprochement passent tous ici. Le prestataire est interrogé, puis la
 * référence, le montant et la devise doivent correspondre.
 * Lève une erreur si le prestataire ne répond pas : rien ne change alors.
 */
export async function verifyOrder(
  order: StoredOrder,
  source: SettlementSource,
  { store, provider, onSettled }: PaymentDependencies,
): Promise<StoredOrder> {
  if (!canSettle(order) || order.payment.provider !== provider.name) {
    return order;
  }
  const check = await provider.verifyPayment(order.payment.providerRef);
  const settle = async (status: Settlement) => {
    const details = check && {
      amount: check.amount,
      currency: check.currency,
      reference: check.orderReference,
    };
    const updated = await store.settle(order.id, status, source, details);
    if (updated.status !== order.status) onSettled?.(updated);
    return updated;
  };

  if (check?.status === "paye") {
    const isExact =
      check.orderReference === order.reference &&
      check.amount === order.total &&
      check.currency === "XOF";
    return settle(isExact ? "payee" : "a_verifier");
  }
  if (order.status !== "en_attente") return order;
  if (check?.status === "echoue") return settle("echouee");
  const age = Date.now() - Date.parse(order.createdAt);
  return age > (provider.expiresAfter ?? EXPIRY) ? settle("expiree") : order;
}

/** Commande payée par WhatsApp, que l'administrateur peut encore confirmer. */
export const awaitsConfirmation = (
  status: StoredOrder["status"],
  provider?: string,
) => provider === WHATSAPP && canSettle({ status });

/**
 * L'administrateur a vu l'argent arriver. L'appelant a vérifié ses droits, et
 * son identifiant reste dans l'historique. Undefined : rien à confirmer.
 */
export async function confirmPayment(
  order: StoredOrder,
  adminId: string,
  store: Pick<OrderStore, "settle">,
): Promise<StoredOrder | undefined> {
  if (!awaitsConfirmation(order.status, order.payment.provider)) {
    return undefined;
  }
  return store.settle(order.id, "payee", "admin", { admin: adminId });
}

/** Retrouve une commande par son jeton et met à jour l'état de son paiement. */
export async function getOrderByToken(
  token: string | undefined,
  {
    provider,
    ...dependencies
  }: Omit<PaymentDependencies, "provider"> & { provider?: PaymentProvider },
): Promise<StoredOrder | undefined> {
  if (!token) return undefined;
  const order = await dependencies.store.findByTokenHash(hashToken(token));
  if (!order || !provider || order.status !== "en_attente") return order;
  try {
    return await verifyOrder(order, "retour", { ...dependencies, provider });
  } catch (error) {
    // Prestataire injoignable : la commande attend, on réessaiera.
    console.error("Vérification du paiement impossible", error);
    return order;
  }
}

export type NotificationResult = "refusee" | "inconnue" | StoredOrder;

/** La notification dit seulement quel paiement revérifier. */
export async function handleNotification(
  body: URLSearchParams,
  dependencies: PaymentDependencies,
): Promise<NotificationResult> {
  const { store, provider } = dependencies;
  const providerRef = provider.readNotification(body);
  if (!providerRef) return "refusee";
  const order = await store.findByPayment(provider.name, providerRef);
  if (!order) return "inconnue";
  return verifyOrder(order, "notification", dependencies);
}

/**
 * Rattrape les notifications perdues. Une panne ne bloque pas les suivantes, et
 * plus aucune vérification ne commence après `timeLimit` : la tâche doit
 * finir avant d'être coupée. Le reste passe la fois suivante.
 */
export async function reconcile(
  dependencies: PaymentDependencies,
  { limit = 200, timeLimit = 30_000 } = {},
): Promise<{ checked: number; failed: number }> {
  const { store, provider } = dependencies;
  const orders = await store.listToCheck(provider.name, limit);
  const deadline = Date.now() + timeLimit;
  let checked = 0;
  let failed = 0;
  const queue = [...orders];
  async function work() {
    while (Date.now() < deadline) {
      const order = queue.shift();
      if (!order) return;
      checked += 1;
      try {
        // Avant la vérification : une commande qui échoue toujours passe
        // derrière les autres au lieu de rester en tête.
        await store.markChecked(order.id);
        await verifyOrder(order, "rapprochement", dependencies);
      } catch (error) {
        failed += 1;
        console.error(`Rapprochement impossible : ${order.reference}`, error);
      }
    }
  }
  await Promise.all(Array.from({ length: 5 }, work));
  return { checked, failed };
}

/** Crée un lien d'accès par commande. Les jetons ne sont rendus qu'ici. */
export async function createAccessTokens(
  orders: StoredOrder[],
  store: Pick<OrderStore, "addAccessLinks">,
): Promise<string[]> {
  const expiresAt = new Date(Date.now() + LINK_LIFETIME).toISOString();
  const tokens = orders.map(newToken);
  await store.addAccessLinks(
    orders.map(({ id }, index) => ({
      orderId: id,
      tokenHash: hashToken(tokens[index]),
      expiresAt,
    })),
  );
  return tokens;
}

/** Article téléchargeable, seulement si la commande est payée. */
export function findDownload(
  order: StoredOrder | undefined,
  itemId: string,
): OrderItem | undefined {
  if (order?.status !== "payee") return undefined;
  return order.items.find(({ id }) => id === itemId);
}
