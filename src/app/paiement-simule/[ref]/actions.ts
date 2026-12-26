"use server";

import { notFound, redirect } from "next/navigation";
import { getPaymentProvider } from "@/lib/paiement";
import {
  decideSimulatedPayment,
  getSimulatedPayment,
  outcomes,
} from "@/lib/paiement/simulation";

export async function decide(ref: string, formData: FormData) {
  const payment = getSimulatedPayment(ref);
  if (getPaymentProvider()?.name !== "simulation" || !payment) notFound();

  // Tout autre choix, comme « plus tard », laisse le paiement en attente.
  const outcome = outcomes.find((value) => value === formData.get("choix"));
  if (outcome) decideSimulatedPayment(ref, outcome);
  redirect(payment.returnPath);
}
