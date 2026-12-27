"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getUser } from "@/lib/auth/session";
import { liveCatalogue } from "@/lib/data/source";
import { getPaymentProvider } from "@/lib/paiement";
import { checkoutSchema } from "@/lib/validation/commande";
import { orderStore, rememberOrder } from ".";
import { createOrder } from "./service";

export type CheckoutState = {
  message?: string;
  fieldErrors?: { email?: string[]; phone?: string[]; method?: string[] };
  /** Saisie renvoyée au formulaire, que React vide après chaque envoi. */
  values?: { email: string; phone: string; method: string };
};

const messages = {
  "produit-indisponible":
    "Un produit n’est plus en vente. Actualisez la page pour mettre la commande à jour.",
  "prix-modifie":
    "Un prix a changé. Actualisez la page pour voir le nouveau total avant de payer.",
};

export async function startCheckout(
  _previous: CheckoutState,
  formData: FormData,
): Promise<CheckoutState> {
  const text = (name: string) => String(formData.get(name) ?? "");
  const values = {
    email: text("email"),
    phone: text("phone"),
    method: text("method"),
  };

  const parsed = checkoutSchema.safeParse({
    ...values,
    slugs: formData.getAll("slug"),
    expectedTotal: formData.get("expectedTotal"),
  });
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    return {
      values,
      fieldErrors,
      message: fieldErrors.slugs?.[0] ?? "Vérifiez les champs signalés.",
    };
  }

  const provider = getPaymentProvider();
  if (!provider) {
    return { values, message: "Le paiement est indisponible pour le moment." };
  }

  let redirectUrl: string;
  try {
    const result = await createOrder(parsed.data, {
      catalogue: liveCatalogue,
      store: orderStore,
      provider,
      userId: (await getUser())?.id,
    });
    if (!result.ok) return { values, message: messages[result.reason] };
    await rememberOrder(result.token);
    redirectUrl = result.redirectUrl;
  } catch (error) {
    console.error("Création de commande impossible", error);
    return {
      values,
      message:
        "Le paiement n’a pas pu démarrer. Aucun montant n’a été débité, réessayez.",
    };
  }
  redirect(redirectUrl);
}
