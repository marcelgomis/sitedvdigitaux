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

    it("retrouve la commande par son paiement et par un lien d'accès", async () => {
      const order = newOrder();
      await store.insert(order);
      const { providerRef } = order.payment;
      expect(await store.findByPayment("test", providerRef)).toEqual(order);
      expect(await store.findByPayment("autre", providerRef)).toBeUndefined();

      const link = (minutes: number) => ({
        tokenHash: randomBytes(32).toString("hex"),
        orderId: order.id,
        expiresAt: new Date(Date.now() + minutes * 60_000).toISOString(),
      });
      const [valid, expired] = [link(5), link(-5)];
      await store.addAccessLinks([valid, expired]);
      expect(await store.findByTokenHash(valid.tokenHash)).toEqual(order);
      expect(await store.findByTokenHash(expired.tokenHash)).toBeUndefined();
      await store.removeExpiredLinks();
      expect(await store.findByTokenHash(valid.tokenHash)).toEqual(order);
    });

    it("ne réserve le reçu qu'une fois", async () => {
      const order = { ...newOrder(), email: `${randomUUID()}@example.com` };
      await store.insert(order);
      expect(await store.claimReceipt(order.id)).toBe(false);
      expect(await store.listPaidByEmail(order.email, 5)).toEqual([]);
      await store.settle(order.id, "payee", "retour");
      const claims = await Promise.all([
        store.claimReceipt(order.id),
        store.claimReceipt(order.id),
      ]);
      expect(claims.sort()).toEqual([false, true]);
      await store.markReceiptSent(order.id);
      const paid = await store.listPaidByEmail(order.email, 5);
      expect(paid).toEqual([{ ...order, status: "payee" }]);
    });

    it("revérifie en premier les commandes jamais revues", async () => {
      const provider = `test-${randomUUID()}`;
      const place = async () => {
        const order = newOrder();
        order.payment.provider = provider;
        await store.insert(order);
        return order.id;
      };
      const [seen, fresh, paid] = [await place(), await place(), await place()];
      await store.settle(paid, "payee", "retour");
      await store.markChecked(seen);
      const ids = (await store.listToCheck(provider, 10)).map(({ id }) => id);
      expect(ids).toEqual([fresh, seen]);
    });

    it("ne change l'état qu'une fois, même en simultané", async () => {
      const order = newOrder();
      await store.insert(order);
      const results = await Promise.all([
        store.settle(order.id, "payee", "retour"),
        store.settle(order.id, "a_verifier", "notification"),
      ]);
      const saved = await store.findByTokenHash(order.tokenHash);
      expect(saved?.status).not.toBe("en_attente");
      expect(results.map(({ status }) => status)).toEqual([
        saved?.status,
        saved?.status,
      ]);
      const late = await store.settle(order.id, "echouee", "retour");
      expect(late.status).toBe(saved?.status);
    });

    it("accepte un paiement tardif après un échec", async () => {
      const order = newOrder();
      await store.insert(order);
      await store.settle(order.id, "echouee", "retour");
      const paid = await store.settle(order.id, "payee", "notification");
      expect(paid.status).toBe("payee");
    });

    it("refuse de changer une commande inconnue", async () => {
      await expect(
        store.settle(randomUUID(), "payee", "retour"),
      ).rejects.toThrow();
    });
  });
}
