import { createHash, randomBytes, randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { OrderStore, StoredOrder } from "@/lib/commandes/types";

function newOrder(): StoredOrder {
  const id = randomUUID();
  return {
    id,
    reference: `CMD-TEST-${randomBytes(4).toString("hex").toUpperCase()}`,
    tokenHash: createHash("sha256").update(id).digest("hex"),
    userId: null,
    email: "test@example.com",
    phone: "+221770000000",
    method: "orange-money",
    createdAt: new Date().toISOString(),
    status: "en_attente",
    total: 6000,
    items: [
      ["vendre-sur-whatsapp", 2500],
      ["budget-de-commerce", 3500],
    ].map(([slug, price]) => ({
      id: randomUUID(),
      slug: String(slug),
      title: `Titre copié : ${slug}`,
      price: Number(price),
      file: { type: "PDF", size: "1 Mo" },
    })),
    payment: {
      provider: "test",
      providerRef: randomUUID(),
      redirectUrl: "/payer",
    },
  };
}

/** Règles communes aux commandes en mémoire et dans Supabase. */
export function testOrderStore(name: string, store: OrderStore) {
  describe(name, () => {
    it("rend la commande telle qu'elle a été enregistrée", async () => {
      const order = newOrder();
      await store.insert(order);
      expect(await store.findByTokenHash(order.tokenHash)).toEqual(order);
      expect(await store.findByTokenHash("0".repeat(64))).toBeUndefined();
    });

    it("ne change l'état qu'une fois, même en simultané", async () => {
      const order = newOrder();
      await store.insert(order);
      const results = await Promise.all([
        store.settle(order.id, "payee"),
        store.settle(order.id, "echouee"),
      ]);
      const saved = await store.findByTokenHash(order.tokenHash);
      expect(saved?.status).not.toBe("en_attente");
      expect(results.map(({ status }) => status)).toEqual([
        saved?.status,
        saved?.status,
      ]);
      expect((await store.settle(order.id, "remboursee")).status).toBe(
        saved?.status,
      );
    });

    it("refuse de changer une commande inconnue", async () => {
      await expect(store.settle(randomUUID(), "payee")).rejects.toThrow();
    });
  });
}
