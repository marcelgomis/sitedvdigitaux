import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { Catalogue } from "@/lib/data/catalogue";
import type { PaymentProvider } from "@/lib/paiement/types";
import type { CheckoutInput } from "@/lib/validation/commande";
import type { OrderItem, OrderStore, StoredOrder } from "./types";

export const RETURN_PATH = "/commande/retour";

type Dependencies = {
  catalogue: Pick<Catalogue, "getProducts">;
  store: OrderStore;
  provider: PaymentProvider;
  /** Client connecté, vérifié par l'appelant. */
  userId?: string;
};

export type CreateOrderResult =
  | { ok: true; token: string; redirectUrl: string }
  | { ok: false; reason: "produit-indisponible" | "prix-modifie" };

const hashToken = (token: string) =>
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
  const token = randomBytes(32).toString("base64url");
  const payment = await provider.createCheckout({
    orderReference: reference,
    amount: total,
    email: input.email,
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

/**
 * Retrouve une commande par son jeton et met son état à jour auprès du
 * prestataire. Une commande n'est payée que si la référence, le montant et la
 * devise correspondent.
 */
export async function getOrderByToken(
  token: string | undefined,
  { store, provider }: Pick<Dependencies, "store" | "provider">,
): Promise<StoredOrder | undefined> {
  if (!token) return undefined;
  const order = await store.findByTokenHash(hashToken(token));
  if (!order || order.status !== "en_attente") return order;

  let check;
  try {
    check = await provider.verifyPayment(order.payment.providerRef);
  } catch (error) {
    // Prestataire injoignable : la commande attend, on réessaiera.
    console.error("Vérification du paiement impossible", error);
    return order;
  }
  if (check.status === "en_attente") return order;
  if (check.status === "echoue") return store.settle(order.id, "echouee");

  const isExact =
    check.orderReference === order.reference &&
    check.amount === order.total &&
    check.currency === "XOF";
  return store.settle(order.id, isExact ? "payee" : "a_verifier");
}

/** Article téléchargeable, seulement si la commande est payée. */
export function findDownload(
  order: StoredOrder | undefined,
  itemId: string,
): OrderItem | undefined {
  if (order?.status !== "payee") return undefined;
  return order.items.find(({ id }) => id === itemId);
}
