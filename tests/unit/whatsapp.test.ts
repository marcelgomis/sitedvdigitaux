import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getHelpSections } from "@/lib/aide";
import { createMemoryStore } from "@/lib/commandes/memory-store";
import {
  confirmPayment,
  createOrder,
  getOrderByToken,
  reconcile,
} from "@/lib/commandes/service";
import type { OrderStore, StoredOrder } from "@/lib/commandes/types";
import { categories } from "@/lib/data/demo";
import { products } from "@/lib/data/demo-products";
import { createLocalCatalogue } from "@/lib/data/local-catalogue";
import { getPaymentProvider } from "@/lib/paiement";
import { getPaymentTexts } from "@/lib/paiement/textes";
import { getOrderWhatsappUrl } from "@/lib/vendeur";

const DAY = 24 * 60 * 60 * 1000;
const provider = getPaymentProvider({
  PAYMENT_PROVIDER: "whatsapp",
  SELLER_WHATSAPP: "+221770000000",
})!;

let orders: Map<string, StoredOrder>;
let store: OrderStore;
let token: string;
const read = async () => (await getOrderByToken(token, { store, provider }))!;

beforeEach(async () => {
  vi.stubEnv("PAYMENT_PROVIDER", "whatsapp");
  vi.stubEnv("SELLER_WHATSAPP", "+221770000000");
  orders = new Map();
  store = createMemoryStore(orders);
  const result = await createOrder(
    {
      email: "client@example.com",
      phone: "770000000",
      method: "wave",
      slugs: ["vendre-sur-whatsapp", "budget-de-commerce"],
      expectedTotal: 6000,
    },
    {
      catalogue: createLocalCatalogue(products, categories),
      store,
      provider,
    },
  );
  if (!result.ok) throw new Error(result.reason);
  expect(result.redirectUrl).toBe("/commande/retour");
  token = result.token;
});
afterEach(() => vi.unstubAllEnvs());

/** Vieillit la commande, comme si le client avait attendu. */
async function age(days: number) {
  const order = await read();
  const createdAt = new Date(Date.now() - days * DAY).toISOString();
  orders.set(order.id, { ...order, createdAt });
}

describe("paiement par WhatsApp", () => {
  it("ne livre rien sans l'accord d'un administrateur", async () => {
    await reconcile({ store, provider });
    expect((await read()).status).toBe("en_attente");
  });

  it("livre après confirmation, une seule fois", async () => {
    const settle = vi.spyOn(store, "settle");
    const order = await read();
    expect((await confirmPayment(order, "admin-1", store))?.status).toBe(
      "payee",
    );
    expect(settle).toHaveBeenCalledWith(order.id, "payee", "admin", {
      admin: "admin-1",
    });
    expect(await confirmPayment(await read(), "admin-1", store)).toBe(
      undefined,
    );
  });

  it("refuse de confirmer à la main un paiement en ligne", async () => {
    const order = await read();
    const online = {
      ...order,
      payment: { ...order.payment, provider: "test" },
    };
    expect(await confirmPayment(online, "admin-1", store)).toBeUndefined();
  });

  it("garde la commande sept jours, et accepte encore un paiement tardif", async () => {
    await age(6);
    expect((await read()).status).toBe("en_attente");
    await age(8);
    const expired = await read();
    expect(expired.status).toBe("expiree");
    expect((await confirmPayment(expired, "admin-1", store))?.status).toBe(
      "payee",
    );
  });

  it("prépare un message avec la référence et le total, sans l'e-mail", async () => {
    const order = await read();
    const url = new URL(getOrderWhatsappUrl(order)!);
    expect(url.origin + url.pathname).toBe("https://wa.me/221770000000");
    const message = url.searchParams.get("text")!;
    expect(message).toContain(order.reference);
    expect(message).toMatch(/Total : 6\s000\sFCFA/);
    expect(message).toContain("Paiement : Wave");
    expect(message).not.toContain(order.email);
  });

  it("ne promet ni carte ni prestataire dans les textes", () => {
    const text = JSON.stringify([getPaymentTexts(), getHelpSections()]);
    expect(text).not.toMatch(/carte bancaire|prestataire|PayDunya/);
    expect(text).toContain("WhatsApp");
    vi.stubEnv("PAYMENT_PROVIDER", "simulation");
    expect(getPaymentTexts().methods).toContain("carte bancaire");
  });
});
