"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";

/**
 * Envoie un formulaire GET sans recharger la page et sans champ vide dans
 * l'adresse. Sans JavaScript, le navigateur l'envoie normalement.
 */
export function useQueryForm() {
  const router = useRouter();
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const params = new URLSearchParams();
    for (const [name, value] of new FormData(form)) {
      if (typeof value === "string" && value.trim()) {
        params.append(name, value.trim());
      }
    }
    const action = form.getAttribute("action") ?? "/produits";
    const query = params.toString();
    router.push(query ? `${action}?${query}` : action);
  };
}
