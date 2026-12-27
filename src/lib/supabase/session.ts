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

/** Client Supabase qui agit au nom du visiteur, avec les droits de son compte. */
export function createSessionClient(
  config: { url: string; publishableKey: string },
  cookies: CookieMethodsServer,
): Client {
  return createServerClient<Database>(config.url, config.publishableKey, {
    cookies,
    cookieOptions: { ...cookieOptions(), name: SESSION_COOKIE },
    global: { fetch: fetchWithTimeout },
  });
}
