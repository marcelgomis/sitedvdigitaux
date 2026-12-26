import type { OrderStore, StoredOrder } from "./types";

/** Commandes en mémoire, pour travailler et tester sans Supabase. */
export function createMemoryStore(
  orders = new Map<string, StoredOrder>(),
): OrderStore {
  return {
    async insert(order) {
      orders.set(order.id, order);
    },
    async findByTokenHash(tokenHash) {
      return [...orders.values()].find(
        (order) => order.tokenHash === tokenHash,
      );
    },
    async settle(id, status) {
      const order = orders.get(id);
      if (!order) throw new Error("Commande introuvable");
      if (order.status !== "en_attente") return order;
      const updated = { ...order, status };
      orders.set(id, updated);
      return updated;
    },
  };
}
