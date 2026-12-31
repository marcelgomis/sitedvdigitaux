"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { checkoutPath, loginPath } from "@/lib/auth/paths";
import { getUser } from "@/lib/auth/session";
import { liveCatalogue } from "@/lib/data/source";
import { getSupabaseConfig } from "@/lib/env";
import { getPaymentProvider } from "@/lib/paiement";
import {
  type FormState,
  invalid,
  text,
  TOO_MANY,
  UNAVAILABLE,
} from "@/lib/formulaire";
import { allowAttempt } from "@/lib/securite/limites";
import { checkoutSchema } from "@/lib/validation/commande";
import { resetSchema } from "@/lib/validation/compte";
import { emailDependencies, orderStore, rememberOrder } from ".";
import { sendAccessLinks } from "./recu";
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
  const values = {
    email: text(formData, "email"),
    phone: text(formData, "phone"),
    method: text(formData, "method"),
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
    if (!(await allowAttempt("commande"))) {
      return { values, message: TOO_MANY };
    }
    const user = await getUser();
    if (!user && getSupabaseConfig()) {
      // Un compte est obligatoire : ici, la session s'est terminée entre-temps.
      const { slugs } = parsed.data;
      redirectUrl = loginPath(
        checkoutPath(slugs.length === 1 ? slugs[0] : undefined),
      );
    } else {
      const result = await createOrder(parsed.data, {
        catalogue: liveCatalogue,
        store: orderStore,
        provider,
        userId: user?.id,
      });
      if (!result.ok) return { values, message: messages[result.reason] };
      await rememberOrder(result.token);
      redirectUrl = result.redirectUrl;
    }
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

/** Même réponse qu'il existe une commande ou non : on ne révèle rien. */
export async function requestAccessLinks(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = { email: text(formData, "email") };
  const parsed = resetSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const { email } = parsed.data;

  try {
    if (!(await allowAttempt("suivi", email))) {
      return { error: TOO_MANY, values };
    }
  } catch (error) {
    console.error("Suivi : opération impossible", error);
    return { error: UNAVAILABLE, values };
  }
  // Après la réponse : sa durée ne révèle pas si une commande existe.
  after(async () => {
    try {
      await sendAccessLinks(email, emailDependencies());
    } catch (error) {
      console.error("Liens d'accès non envoyés", error);
    }
  });
  return {
    success: `Si une commande payée existe avec ${email}, un lien arrive dans quelques minutes. Pensez à regarder dans les indésirables.`,
  };
}
