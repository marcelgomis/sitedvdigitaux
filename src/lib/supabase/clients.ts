import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";

export type Client = SupabaseClient<Database>;

const TIMEOUT = 10_000;

/**
 * Supabase répond en JSON. Une page HTML vient d'un intermédiaire, comme un
 * pare-feu : sans cette trace, on ne verrait qu'une erreur de lecture.
 */
async function logHtml(response: Response) {
  const { headers, status, url } = response;
  if (!headers.get("content-type")?.includes("text/html")) return;
  const page = await response.clone().text();
  console.error("Supabase a répondu par une page HTML", {
    status,
    // Sans les paramètres, qui peuvent contenir une adresse.
    path: URL.parse(url)?.pathname,
    title: /<title>([^<]{0,100})/i.exec(page)?.[1],
    server: headers.get("server"),
    mitigated: headers.get("cf-mitigated"),
    ray: headers.get("cf-ray"),
    retryAfter: headers.get("retry-after"),
  });
}

/** Une base muette ne doit pas bloquer la page indéfiniment. */
export const fetchWithTimeout: typeof fetch = async (input, init) => {
  const response = await fetch(input, {
    ...init,
    signal: init?.signal ?? AbortSignal.timeout(TIMEOUT),
  });
  await logHtml(response);
  return response;
};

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
