import type { PaymentMethod } from "./types";

export const methodLabels: Record<PaymentMethod, string> = {
  wave: "Wave",
  "orange-money": "Orange Money",
  carte: "Carte bancaire",
};
