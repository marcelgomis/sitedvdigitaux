import type { PaymentMethod } from "./types";

/** Nom enregistré avec les commandes payées par WhatsApp. */
export const WHATSAPP = "whatsapp";

export const methodLabels: Record<PaymentMethod, string> = {
  wave: "Wave",
  "orange-money": "Orange Money",
  carte: "Carte bancaire",
};
