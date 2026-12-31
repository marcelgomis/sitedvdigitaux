import "server-only";
import { type CookieMethodsServer, createServerClient } from "@supabase/ssr";
import { parseEnv } from "@/lib/env";
import { type Client, fetchWithTimeout } from "./clients";
import type { Database } from "./types";

/** Début du nom des cookies de session, parfois découpés en morceaux. */
export const SESSION_COOKIE = "session";

export function cookieOptions() {
  const { NEXT_PUBLIC_SITE_URL } = parseEnv(process.env);
  return {
    // Le navigateur ne parle jamais à Supabase : JavaScript n'a pas à lire
    // la session.
    httpOnly: true,
    sameSite: "lax",
    secure: NEXT_PUBLIC_SITE_URL.startsWith("https://"),
    path: "/",
  } as const;
}

type Config = { url: string; publishableKey: string; secretKey: string };

/**
 * Supabase limite les connexions par adresse. Sans cela, il compterait celle de
 * Vercel, partagée par beaucoup de sites, et bloquerait tous nos clients. Il
 * n'accepte l'adresse du visiteur qu'avec la clé secrète. Elle ne sert que pour
 * les comptes : pour les données, elle contournerait les règles d'accès.
 */
export function forwardVisitor(
  { url, publishableKey, secretKey }: Config,
  address: string,
): typeof fetch {
  const accounts = new URL("/auth/v1/", url).href;
  return (input, init) => {
    const target = input instanceof Request ? input.url : String(input);
    if (!address || !target.startsWith(accounts)) {
      return fetchWithTimeout(input, init);
    }
    const headers = new Headers(init?.headers);
    headers.set("apikey", secretKey);
    // Un client connecté garde son propre jeton.
    if (headers.get("authorization") === `Bearer ${publishableKey}`) {
      headers.set("authorization", `Bearer ${secretKey}`);
    }
    headers.set("sb-forwarded-for", address);
    return fetchWithTimeout(input, { ...init, headers });
  };
}

/** Client Supabase qui agit au nom du visiteur, avec les droits de son compte. */
export function createSessionClient(
  config: Config,
  cookies: CookieMethodsServer,
  address: string,
): Client {
  return createServerClient<Database>(config.url, config.publishableKey, {
    cookies,
    cookieOptions: { ...cookieOptions(), name: SESSION_COOKIE },
    global: { fetch: forwardVisitor(config, address) },
  });
}
