import { randomUUID } from "node:crypto";
import { WHATSAPP } from "./labels";
import type { PaymentProvider } from "./types";

const DAY = 24 * 60 * 60 * 1000;

/**
 * Paiement convenu sur WhatsApp. Personne ne peut le vérifier à notre place :
 * un administrateur le confirme quand il a vu l'argent arriver.
 */
export const whatsapp: PaymentProvider = {
  name: WHATSAPP,
  expiresAfter: 7 * DAY,
  createCheckout: async ({ returnPath }) => ({
    providerRef: randomUUID(),
    redirectUrl: returnPath,
  }),
  verifyPayment: async () => undefined,
  readNotification: () => undefined,
};
