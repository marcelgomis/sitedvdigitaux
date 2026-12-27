import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { site } from "@/lib/site";
import type { PaymentCheck, PaymentMethod, PaymentProvider } from "./types";

/*
 * Adaptateur PayDunya, écrit d'après la documentation officielle :
 * https://developers.paydunya.com/doc/FR/http_json
 */

export type PaydunyaConfig = {
  mode: "test" | "live";
  masterKey: string;
  privateKey: string;
  token: string;
  /** Adresse publique du site, sans barre finale. */
  siteUrl: string;
};

export const NOTIFICATION_PATH = "/api/paiement/notification";
const TIMEOUT = 15_000;
const SUCCESS = "00";

const channels: Record<PaymentMethod, string> = {
  wave: "wave-senegal",
  "orange-money": "orange-money-senegal",
  carte: "card",
};

const statuses: Record<string, PaymentCheck["status"]> = {
  pending: "en_attente",
  completed: "paye",
  cancelled: "echoue",
  failed: "echoue",
  // Orthographes rencontrées dans d'anciens SDK.
  canceled: "echoue",
  fail: "echoue",
};

const refSchema = z.string().regex(/^[\w-]{1,100}$/);

const answerSchema = z.object({
  response_code: z.string(),
  response_text: z.string().optional(),
});
const createdSchema = z.object({
  response_text: z.url({
    protocol: /^https$/,
    hostname: /(^|\.)paydunya\.com$/,
  }),
  token: refSchema,
});
const confirmedSchema = z.object({
  mode: z.string(),
  status: z.string(),
  invoice: z.object({ token: z.string(), total_amount: z.coerce.number() }),
  // PHP envoie un tableau vide quand il n'y a rien.
  custom_data: z.unknown(),
});
const customDataSchema = z.object({ order_reference: z.string() });

export function createPaydunya(
  config: PaydunyaConfig,
  send: typeof fetch = fetch,
): PaymentProvider {
  const path = config.mode === "live" ? "api" : "sandbox-api";
  const base = `https://app.paydunya.com/${path}/v1/checkout-invoice`;
  const expectedHash = createHash("sha512").update(config.masterKey).digest();

  async function call(url: string, body?: object): Promise<unknown> {
    const response = await send(url, {
      method: body ? "POST" : "GET",
      headers: {
        "Content-Type": "application/json",
        "PAYDUNYA-MASTER-KEY": config.masterKey,
        "PAYDUNYA-PRIVATE-KEY": config.privateKey,
        "PAYDUNYA-TOKEN": config.token,
      },
      body: body && JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT),
    });
    if (!response.ok) throw new Error(`PayDunya : HTTP ${response.status}`);
    const data: unknown = await response.json();
    const { response_code, response_text } = answerSchema.parse(data);
    if (response_code !== SUCCESS) {
      throw new Error(`PayDunya : ${response_code} ${response_text ?? ""}`);
    }
    return data;
  }

  return {
    name: "paydunya",

    async createCheckout(request) {
      const returnUrl = config.siteUrl + request.returnPath;
      const data = createdSchema.parse(
        await call(`${base}/create`, {
          invoice: {
            total_amount: request.amount,
            description: `Commande ${request.orderReference}`,
            customer: { email: request.email, phone: request.phone },
            channels: [channels[request.method]],
          },
          store: { name: site.name, website_url: config.siteUrl },
          custom_data: { order_reference: request.orderReference },
          actions: {
            return_url: returnUrl,
            cancel_url: returnUrl,
            callback_url: config.siteUrl + NOTIFICATION_PATH,
          },
        }),
      );
      return { providerRef: data.token, redirectUrl: data.response_text };
    },

    async verifyPayment(providerRef) {
      const data = confirmedSchema.parse(
        await call(`${base}/confirm/${refSchema.parse(providerRef)}`),
      );
      // Un paiement de test ne doit jamais livrer une vraie commande.
      if (data.mode !== config.mode) {
        throw new Error(`PayDunya : mode inattendu « ${data.mode} »`);
      }
      if (data.invoice.token !== providerRef) {
        throw new Error("PayDunya : la réponse concerne une autre facture");
      }
      const status = statuses[data.status.toLowerCase()];
      if (!status) {
        throw new Error(`PayDunya : état inconnu « ${data.status} »`);
      }
      const custom = customDataSchema.safeParse(data.custom_data);
      return {
        status,
        amount: data.invoice.total_amount,
        // PayDunya ne facture qu'en FCFA et ne rend pas de devise.
        currency: "XOF",
        orderReference: custom.success ? custom.data.order_reference : "",
      };
    },

    readNotification(body) {
      // Cette empreinte est la même pour tous les messages : elle écarte les
      // curieux, mais ne prouve pas que le contenu est vrai.
      const hash = Buffer.from(body.get("data[hash]") ?? "", "hex");
      if (
        hash.length !== expectedHash.length ||
        !timingSafeEqual(hash, expectedHash)
      ) {
        return undefined;
      }
      return refSchema.safeParse(body.get("data[invoice][token]")).data;
    },
  };
}
