import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getPaymentProvider } from "@/lib/paiement";
import { createPaydunya, type PaydunyaConfig } from "@/lib/paiement/paydunya";

const config: PaydunyaConfig = {
  mode: "test",
  masterKey: "cle-principale",
  privateKey: "test_private_x",
  token: "jeton",
  siteUrl: "https://exemple.sn",
};
const request = {
  orderReference: "CMD-1",
  amount: 6000,
  email: "client@example.com",
  phone: "770000000",
  method: "wave" as const,
  returnPath: "/commande/retour",
};
const confirmed = {
  response_code: "00",
  response_text: "Transaction Found",
  mode: "test",
  status: "completed",
  invoice: { token: "test_abc", total_amount: 6000 },
  custom_data: { order_reference: "CMD-1" },
};

const send = vi.fn<typeof fetch>();
const provider = createPaydunya(config, send);
const reply = (body: unknown, status = 200) =>
  send.mockResolvedValueOnce(Response.json(body, { status }));
beforeEach(() => send.mockReset());

describe("création d'une facture", () => {
  const created = {
    response_code: "00",
    response_text: "https://app.paydunya.com/sandbox-checkout/invoice/test_abc",
    token: "test_abc",
  };

  it("envoie le montant, le moyen choisi et les adresses du site", async () => {
    reply(created);
    expect(await provider.createCheckout(request)).toEqual({
      providerRef: "test_abc",
      redirectUrl: created.response_text,
    });
    const [url, init] = send.mock.calls[0];
    expect(url).toBe(
      "https://app.paydunya.com/sandbox-api/v1/checkout-invoice/create",
    );
    expect(init?.headers).toMatchObject({
      "PAYDUNYA-MASTER-KEY": config.masterKey,
      "PAYDUNYA-PRIVATE-KEY": config.privateKey,
      "PAYDUNYA-TOKEN": config.token,
    });
    expect(JSON.parse(String(init?.body))).toMatchObject({
      invoice: { total_amount: 6000, channels: ["wave-senegal"] },
      custom_data: { order_reference: "CMD-1" },
      actions: {
        return_url: "https://exemple.sn/commande/retour",
        callback_url: "https://exemple.sn/api/paiement/notification",
      },
    });
  });

  it.each([
    ["un refus", { response_code: "1001", response_text: "Clé invalide" }],
    ["une adresse étrangère", { ...created, response_text: "https://a.test/" }],
    [
      "un faux domaine",
      { ...created, response_text: "https://fauxpaydunya.com/x" },
    ],
    ["un jeton absent", { ...created, token: undefined }],
  ])("s'arrête sur %s", async (_, body) => {
    reply(body);
    await expect(provider.createCheckout(request)).rejects.toThrow();
  });

  it("s'arrête si PayDunya est en panne", async () => {
    reply({}, 500);
    await expect(provider.createCheckout(request)).rejects.toThrow(/500/);
  });
});

describe("vérification d'un paiement", () => {
  it.each([
    ["completed", "paye"],
    ["pending", "en_attente"],
    ["cancelled", "echoue"],
    ["canceled", "echoue"],
    ["failed", "echoue"],
  ])("traduit l'état %s", async (status, expected) => {
    reply({ ...confirmed, status });
    expect(await provider.verifyPayment("test_abc")).toEqual({
      status: expected,
      amount: 6000,
      currency: "XOF",
      orderReference: "CMD-1",
    });
  });

  it("accepte un montant écrit en texte et des données absentes", async () => {
    reply({
      ...confirmed,
      invoice: { token: "test_abc", total_amount: "6000" },
      custom_data: [],
    });
    expect(await provider.verifyPayment("test_abc")).toMatchObject({
      amount: 6000,
      orderReference: "",
    });
  });

  it.each([
    ["le mauvais mode", { mode: "live" }],
    ["un état inconnu", { status: "bizarre" }],
    ["une autre facture", { invoice: { token: "x", total_amount: 6000 } }],
    ["un code d'erreur", { response_code: "42" }],
  ])("refuse %s", async (_, change) => {
    reply({ ...confirmed, ...change });
    await expect(provider.verifyPayment("test_abc")).rejects.toThrow();
  });

  it("n'appelle jamais une adresse fabriquée", async () => {
    await expect(provider.verifyPayment("../autre")).rejects.toThrow();
    expect(send).not.toHaveBeenCalled();
  });
});

describe("notification", () => {
  const hash = createHash("sha512").update(config.masterKey).digest("hex");
  const body = (change: Record<string, string> = {}) =>
    new URLSearchParams({
      "data[hash]": hash,
      "data[status]": "completed",
      "data[invoice][token]": "test_abc",
      ...change,
    });

  it("rend le paiement concerné", () => {
    expect(provider.readNotification(body())).toBe("test_abc");
  });

  it.each([
    ["une empreinte fausse", { "data[hash]": "0".repeat(128) }],
    ["une empreinte absente", { "data[hash]": "" }],
    ["un jeton piégé", { "data[invoice][token]": "../../x" }],
  ])("écarte %s", (_, change) => {
    expect(provider.readNotification(body(change))).toBeUndefined();
  });
});

it("la configuration active PayDunya, même en développement", () => {
  const env = {
    NODE_ENV: "development",
    PAYMENT_PROVIDER: "paydunya",
    PAYDUNYA_MODE: "test",
    PAYDUNYA_MASTER_KEY: "m",
    PAYDUNYA_PRIVATE_KEY: "test_private_x",
    PAYDUNYA_TOKEN: "t",
  };
  expect(getPaymentProvider(env)?.name).toBe("paydunya");
  expect(() => getPaymentProvider({ ...env, PAYDUNYA_TOKEN: "" })).toThrow(
    /PAYDUNYA_TOKEN/,
  );
  expect(() => getPaymentProvider({ ...env, PAYDUNYA_MODE: "live" })).toThrow(
    /PAYDUNYA_PRIVATE_KEY/,
  );
});
