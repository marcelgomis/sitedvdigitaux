import "server-only";
import { randomUUID } from "node:crypto";
import type { PaymentCheck, PaymentProvider, PaymentRequest } from "./types";

type SimulatedPayment = PaymentCheck & Pick<PaymentRequest, "returnPath">;

export const outcomes = ["paye", "echoue", "montant-incorrect"] as const;
export type Outcome = (typeof outcomes)[number];

/*
 * Gardé sur globalThis : Next.js charge ce module plusieurs fois (pages,
 * actions, routes). Tout est perdu au redémarrage, ce qui suffit pour une
 * simulation.
 */
const key = Symbol.for("boutique.paiements-simules");
const holder = globalThis as { [key]?: Map<string, SimulatedPayment> };
const payments = (holder[key] ??= new Map());

export const simulation: PaymentProvider = {
  name: "simulation",

  async createCheckout({ orderReference, amount, returnPath }) {
    const providerRef = randomUUID();
    payments.set(providerRef, {
      status: "en_attente",
      amount,
      currency: "XOF",
      orderReference,
      returnPath,
    });
    return { providerRef, redirectUrl: `/paiement-simule/${providerRef}` };
  },

  async verifyPayment(providerRef) {
    const payment = payments.get(providerRef);
    if (!payment) throw new Error("Paiement simulé introuvable");
    const { status, amount, currency, orderReference } = payment;
    return { status, amount, currency, orderReference };
  },

  // La simulation n'envoie pas de notification.
  readNotification: () => undefined,
};

export function getSimulatedPayment(ref: string): SimulatedPayment | undefined {
  return payments.get(ref);
}

/** Décision prise sur la fausse page de paiement. Un seul choix possible. */
export function decideSimulatedPayment(ref: string, outcome: Outcome) {
  const payment = payments.get(ref);
  if (!payment || payment.status !== "en_attente") return;
  payments.set(ref, {
    ...payment,
    status: outcome === "echoue" ? "echoue" : "paye",
    amount:
      outcome === "montant-incorrect" ? payment.amount - 100 : payment.amount,
  });
}
