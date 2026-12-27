import type { AccessLink, OrderStore, StoredOrder } from "./types";

type Tracking = { checkedAt?: number; claimedAt?: number; isSent?: boolean };

/** Commandes en mémoire, pour travailler et tester sans Supabase. */
export function createMemoryStore(
  orders = new Map<string, StoredOrder>(),
): OrderStore {
  const links = new Map<string, AccessLink>();
  const tracking = new Map<string, Tracking>();
  const track = (id: string, change: Tracking) =>
    tracking.set(id, { ...tracking.get(id), ...change });
  const all = () => [...orders.values()];

  return {
    async insert(order) {
      orders.set(order.id, order);
    },
    async findByTokenHash(tokenHash) {
      const order = all().find((order) => order.tokenHash === tokenHash);
      if (order) return order;
      const link = links.get(tokenHash);
      if (!link || Date.parse(link.expiresAt) <= Date.now()) return undefined;
      return orders.get(link.orderId);
    },
    async findByPayment(provider, providerRef) {
      return all().find(
        ({ payment }) =>
          payment.provider === provider && payment.providerRef === providerRef,
      );
    },
    async settle(id, status) {
      const order = orders.get(id);
      if (!order) throw new Error("Commande introuvable");
      const isLate =
        (order.status === "echouee" || order.status === "expiree") &&
        (status === "payee" || status === "a_verifier");
      if (order.status !== "en_attente" && !isLate) return order;
      const updated = { ...order, status };
      orders.set(id, updated);
      return updated;
    },
    async listToCheck(provider, limit) {
      const checkedAt = (id: string) => tracking.get(id)?.checkedAt ?? 0;
      return all()
        .filter(
          ({ status, payment }) =>
            payment.provider === provider &&
            ["en_attente", "echouee", "expiree"].includes(status),
        )
        .sort((a, b) => checkedAt(a.id) - checkedAt(b.id))
        .slice(0, limit);
    },
    async markChecked(id) {
      track(id, { checkedAt: Date.now() });
    },
    async listUnsentReceipts(limit) {
      return all()
        .filter(
          ({ id, status }) => status === "payee" && !tracking.get(id)?.isSent,
        )
        .slice(0, limit);
    },
    async claimReceipt(id) {
      const { claimedAt = 0, isSent } = tracking.get(id) ?? {};
      if (orders.get(id)?.status !== "payee" || isSent) return false;
      if (Date.now() - claimedAt < 5 * 60_000) return false;
      track(id, { claimedAt: Date.now() });
      return true;
    },
    async markReceiptSent(id) {
      track(id, { isSent: true });
    },
    async listPaidByEmail(email, limit) {
      return all()
        .filter((order) => order.email === email && order.status === "payee")
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, limit);
    },
    async addAccessLinks(added) {
      for (const link of added) links.set(link.tokenHash, link);
    },
    async removeExpiredLinks() {
      for (const [key, { expiresAt }] of links) {
        if (Date.parse(expiresAt) <= Date.now()) links.delete(key);
      }
    },
  };
}
