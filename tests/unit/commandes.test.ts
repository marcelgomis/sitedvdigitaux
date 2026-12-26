import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryStore } from "@/lib/commandes/memory-store";
import {
  createOrder,
  findDownload,
  getOrderByToken,
} from "@/lib/commandes/service";
import type { StoredOrder } from "@/lib/commandes/types";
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
let check: PaymentCheck;
let provider: PaymentProvider;

beforeEach(() => {
  orders = new Map();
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
  };
});

const dependencies = () => ({
  catalogue,
  store: createMemoryStore(orders),
  provider,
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
