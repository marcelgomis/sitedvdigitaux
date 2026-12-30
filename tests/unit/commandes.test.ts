import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryStore } from "@/lib/commandes/memory-store";
import {
  createOrder,
  findDownload,
  getOrderByToken,
  handleNotification,
  reconcile,
} from "@/lib/commandes/service";
import { sendAccessLinks, sendReceipt } from "@/lib/commandes/recu";
import type { OrderStore, StoredOrder } from "@/lib/commandes/types";
import { categories } from "@/lib/data/demo";
import { products } from "@/lib/data/demo-products";
import { createLocalCatalogue } from "@/lib/data/local-catalogue";
import { getPaymentProvider } from "@/lib/paiement";
import type { PaymentCheck, PaymentProvider } from "@/lib/paiement/types";
import { checkoutSchema } from "@/lib/validation/commande";

const catalogue = createLocalCatalogue(products, categories);
const slugs = ["vendre-sur-whatsapp", "budget-de-commerce"];
const input = {
  email: "client@example.com",
  phone: "770000000",
  method: "wave" as const,
  slugs,
  expectedTotal: 6000,
};

let orders: Map<string, StoredOrder>;
let store: OrderStore;
const onSettled = vi.fn();
let check: PaymentCheck;
let provider: PaymentProvider;

beforeEach(() => {
  orders = new Map();
  store = createMemoryStore(orders);
  onSettled.mockReset();
  provider = {
    name: "test",
    createCheckout: vi.fn(async ({ orderReference, amount }) => {
      check = {
        status: "en_attente",
        amount,
        currency: "XOF",
        orderReference,
      };
      return { providerRef: "ref", redirectUrl: "/payer" };
    }),
    verifyPayment: vi.fn(async () => check),
    // « ref » signée comme le ferait le prestataire.
    readNotification: (body) => body.get("ref") ?? undefined,
  };
});

const dependencies = () => ({
  catalogue,
  store,
  provider,
  onSettled,
});

async function placeOrder() {
  const result = await createOrder(input, dependencies());
  if (!result.ok) throw new Error(result.reason);
  return result.token;
}

const read = (token?: string) => getOrderByToken(token, dependencies());

describe("createOrder", () => {
  it("calcule le montant avec les prix du catalogue", async () => {
    await placeOrder();
    expect(provider.createCheckout).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 6000 }),
    );
  });

  it("refuse un total différent de celui du catalogue", async () => {
    const result = await createOrder(
      { ...input, expectedTotal: 1 },
      dependencies(),
    );
    expect(result).toEqual({ ok: false, reason: "prix-modifie" });
    expect(provider.createCheckout).not.toHaveBeenCalled();
  });

  it("refuse un produit retiré de la vente", async () => {
    const result = await createOrder(
      { ...input, slugs: [...slugs, "inconnu"] },
      dependencies(),
    );
    expect(result).toEqual({ ok: false, reason: "produit-indisponible" });
  });

  it("ne fait payer qu'une fois un produit envoyé en double", async () => {
    const result = await createOrder(
      { ...input, slugs: [...slugs, slugs[0]] },
      dependencies(),
    );
    expect(result.ok).toBe(true);
  });

  it("ne conserve jamais le jeton en clair", async () => {
    const token = await placeOrder();
    expect(JSON.stringify([...orders.values()])).not.toContain(token);
  });
});

describe("getOrderByToken", () => {
  it("ne trouve rien sans le bon jeton", async () => {
    await placeOrder();
    expect(await read(undefined)).toBeUndefined();
    expect(await read("mauvais-jeton")).toBeUndefined();
  });

  it("confirme un paiement exact, puis ne le revérifie plus", async () => {
    const token = await placeOrder();
    check.status = "paye";
    expect((await read(token))?.status).toBe("payee");
    check.status = "echoue";
    expect((await read(token))?.status).toBe("payee");
    expect(provider.verifyPayment).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["montant", { amount: 5900 }],
    ["devise", { currency: "EUR" }],
    ["référence", { orderReference: "CMD-AUTRE" }],
  ])("met de côté un paiement dont le champ %s diffère", async (_, change) => {
    const token = await placeOrder();
    check = { ...check, status: "paye", ...change };
    expect((await read(token))?.status).toBe("a_verifier");
  });

  it("laisse la commande en attente si le prestataire est injoignable", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const token = await placeOrder();
    vi.mocked(provider.verifyPayment).mockRejectedValueOnce(new Error("panne"));
    expect((await read(token))?.status).toBe("en_attente");
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});

describe("notifications", () => {
  const notify = (ref?: string) =>
    handleNotification(new URLSearchParams(ref && { ref }), dependencies());
  const status = () => [...orders.values()][0].status;

  it("fausse : elle ne prouve rien, le prestataire a le dernier mot", async () => {
    await placeOrder();
    expect(await notify()).toBe("refusee");
    expect(await notify("autre")).toBe("inconnue");
    // Bien signée, mais le paiement n'a pas eu lieu.
    await notify("ref");
    expect(status()).toBe("en_attente");
  });

  it("en double ou simultanées : une seule livraison", async () => {
    await placeOrder();
    check.status = "paye";
    await Promise.all([notify("ref"), notify("ref")]);
    await notify("ref");
    expect(status()).toBe("payee");
    const send = vi.fn(async () => {});
    const [order] = orders.values();
    const deps = { store, send, siteUrl: "https://exemple.sn" };
    await Promise.all([sendReceipt(order, deps), sendReceipt(order, deps)]);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("en retard : un paiement reçu après un échec est livré", async () => {
    await placeOrder();
    check.status = "echoue";
    await notify("ref");
    expect(status()).toBe("echouee");
    check.status = "paye";
    await notify("ref");
    expect(status()).toBe("payee");
  });

  it("mauvais montant : rien n'est livré, même si elle est répétée", async () => {
    await placeOrder();
    check = { ...check, status: "paye", amount: 100 };
    await notify("ref");
    check.amount = 6000;
    await notify("ref");
    expect(status()).toBe("a_verifier");
    expect(onSettled).toHaveBeenCalledTimes(1);
  });

  it("prestataire en panne : erreur, et la commande ne bouge pas", async () => {
    await placeOrder();
    vi.mocked(provider.verifyPayment).mockRejectedValueOnce(new Error("panne"));
    await expect(notify("ref")).rejects.toThrow("panne");
    expect(status()).toBe("en_attente");
  });

  it("n'interroge pas un prestataire pour la commande d'un autre", async () => {
    const token = await placeOrder();
    check.status = "paye";
    provider.name = "nouveau";
    expect((await read(token))?.status).toBe("en_attente");
    expect(provider.verifyPayment).not.toHaveBeenCalled();
  });
});

describe("rapprochement", () => {
  it("rattrape un paiement dont la notification s'est perdue", async () => {
    await placeOrder();
    check.status = "paye";
    expect(await reconcile(dependencies())).toEqual({ checked: 1, failed: 0 });
    expect([...orders.values()][0].status).toBe("payee");
    expect(onSettled).toHaveBeenCalledTimes(1);
  });

  it("ferme une commande jamais payée, mais pas avant l'heure", async () => {
    await placeOrder();
    await reconcile(dependencies());
    const [order] = orders.values();
    expect(order.status).toBe("en_attente");
    const old = new Date(Date.now() - 27 * 60 * 60 * 1000).toISOString();
    orders.set(order.id, { ...order, createdAt: old });
    await reconcile(dependencies());
    expect(orders.get(order.id)?.status).toBe("expiree");
  });

  it("une commande invérifiable ne bloque pas la file", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await placeOrder();
    vi.mocked(provider.verifyPayment).mockRejectedValue(new Error("inconnue"));
    await reconcile(dependencies(), { limit: 1 });
    const [broken] = orders.keys();
    await placeOrder();
    const [next] = await store.listToCheck("test", 1);
    expect(next.id).not.toBe(broken);
    log.mockRestore();
  });

  it("s'arrête à temps et laisse le reste pour la fois suivante", async () => {
    await placeOrder();
    expect(await reconcile(dependencies(), { timeLimit: 0 })).toEqual({
      checked: 0,
      failed: 0,
    });
    expect(provider.verifyPayment).not.toHaveBeenCalled();
  });

  it("une panne sur une commande n'arrête pas les autres", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await placeOrder();
    await placeOrder();
    vi.mocked(provider.verifyPayment).mockRejectedValueOnce(new Error("panne"));
    expect(await reconcile(dependencies())).toEqual({ checked: 2, failed: 1 });
    log.mockRestore();
  });
});

describe("reçu et liens d'accès", () => {
  const siteUrl = "https://exemple.sn";
  const paid = async () => {
    await placeOrder();
    check.status = "paye";
    await reconcile(dependencies());
    return [...orders.values()].at(-1)!;
  };
  const tokenIn = (text: string) =>
    text.match(/\/commande\/acces\/([\w-]+)/)![1];

  it("le reçu donne le total et un lien qui ouvre la commande", async () => {
    const order = await paid();
    const send = vi.fn();
    await sendReceipt(order, { store, send, siteUrl });
    const [to, { text }] = send.mock.calls[0];
    expect(to).toBe(order.email);
    expect(text).toMatch(/Total payé : 6\s000\sFCFA/);
    expect((await read(tokenIn(text)))?.id).toBe(order.id);
  });

  it("un envoi raté ne change pas la commande", async () => {
    const order = await paid();
    const send = vi.fn().mockRejectedValue(new Error("panne"));
    await expect(
      sendReceipt(order, { store, send, siteUrl }),
    ).rejects.toThrow();
    expect(orders.get(order.id)?.status).toBe("payee");
    expect(await store.listUnsentReceipts(10)).toHaveLength(1);
  });

  it("n'envoie rien à une adresse sans commande payée", async () => {
    await placeOrder();
    const send = vi.fn();
    await sendAccessLinks(input.email, { store, send, siteUrl });
    expect(send).not.toHaveBeenCalled();
  });
});

describe("findDownload", () => {
  it("ne livre que les articles d'une commande payée", async () => {
    const token = await placeOrder();
    const pending = await read(token);
    const id = pending!.items[0].id;
    expect(findDownload(pending, id)).toBeUndefined();

    check.status = "paye";
    const paid = await read(token);
    expect(findDownload(paid, id)?.slug).toBe(slugs[0]);
    expect(findDownload(paid, "autre")).toBeUndefined();
    expect(findDownload(undefined, id)).toBeUndefined();
  });
});

describe("getPaymentProvider", () => {
  it("n'active jamais la simulation par oubli", () => {
    expect(getPaymentProvider({ NODE_ENV: "production" })).toBeUndefined();
    expect(
      getPaymentProvider({ NODE_ENV: "development", VERCEL_ENV: "preview" }),
    ).toBeUndefined();
    expect(getPaymentProvider({ NODE_ENV: "development" })?.name).toBe(
      "simulation",
    );
  });
});

describe("checkoutSchema", () => {
  it("nettoie l'e-mail et le téléphone", () => {
    const result = checkoutSchema.parse({
      ...input,
      email: "  Client@Example.com ",
      phone: "+221 77 000-00-00",
    });
    expect(result.email).toBe("client@example.com");
    expect(result.phone).toBe("+221770000000");
  });

  it.each([
    { email: "pas-un-email" },
    { phone: "12" },
    { method: "especes" },
    { slugs: [] },
    { slugs: ["../secret"] },
  ])("refuse %o", (change) => {
    expect(checkoutSchema.safeParse({ ...input, ...change }).success).toBe(
      false,
    );
  });
});
