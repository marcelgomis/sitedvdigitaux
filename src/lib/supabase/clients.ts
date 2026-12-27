import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";

export type Client = SupabaseClient<Database>;

const TIMEOUT = 10_000;

/** Une base muette ne doit pas bloquer la page indéfiniment. */
export const fetchWithTimeout: typeof fetch = (input, init) =>
  fetch(input, {
    ...init,
    signal: init?.signal ?? AbortSignal.timeout(TIMEOUT),
  });

/**
 * Client pour le serveur, sans session. La clé décide des droits :
 * - publique : seulement ce qu'un visiteur peut voir ;
 * - secrète : contourne les règles d'accès, réservée aux commandes.
 */
export function createServerClient(url: string, key: string): Client {
  return createClient<Database>(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: { fetch: fetchWithTimeout },
  });
}

/** Rend les données, ou lève une erreur que la page d'erreur affichera. */
export function unwrap<T>(result: {
  data: T;
  error: { message: string } | null;
}): NonNullable<T> {
  if (result.error || result.data === null || result.data === undefined) {
    throw new Error(`Supabase : ${result.error?.message ?? "réponse vide"}`);
  }
  return result.data;
}
