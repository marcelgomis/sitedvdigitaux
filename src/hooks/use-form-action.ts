"use client";

import { unstable_rethrow } from "next/navigation";
import { useActionState } from "react";
import { typedValues } from "@/lib/formulaire";
import { useHydrated } from "./use-hydrated";

type Action<State> = (
  previous: Awaited<State>,
  formData: FormData,
) => Promise<State>;

/**
 * useActionState, sans perdre la saisie quand la demande n'arrive pas au
 * serveur : sinon, une coupure de réseau remplace le formulaire par la page
 * d'erreur.
 */
export function useFormAction<State>(
  action: Action<State>,
  initialState: Awaited<State>,
  onFailure: (values: Record<string, string>) => State,
) {
  const hydrated = useHydrated();
  const safeAction: Action<State> = async (previous, formData) => {
    try {
      return await action(previous, formData);
    } catch (error) {
      // Une redirection arrive aussi comme une erreur : Next.js s'en occupe.
      unstable_rethrow(error);
      console.error("Formulaire non envoyé", error);
      return onFailure(typedValues(formData));
    }
  };
  // Dans le HTML du serveur, l'action d'origine : envoyé avant l'arrivée de
  // JavaScript, le formulaire part quand même, et jamais dans l'adresse.
  return useActionState<State, FormData>(
    hydrated ? safeAction : action,
    initialState,
  );
}
