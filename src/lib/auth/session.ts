import "server-only";
import { createHash } from "node:crypto";
import type { CookieMethodsServer } from "@supabase/ssr";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { io } from "next/cache";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { getSupabaseConfig } from "@/lib/env";
import { visitorAddress } from "@/lib/securite/adresse";
import { type Client, unwrap } from "@/lib/supabase/clients";
import {
  cookieOptions,
  createSessionClient,
  SESSION_COOKIE,
} from "@/lib/supabase/session";
import { MARKER_COOKIE } from "./marker";
import { loginPath } from "./paths";

/** `client` porte les droits du compte : les règles d'accès s'appliquent. */
export type CurrentUser = { id: string; email: string; client: Client };

/** Client du visiteur, ou undefined sans Supabase : pas de comptes alors. */
export async function getSessionClient(): Promise<Client | undefined> {
  const config = getSupabaseConfig();
  if (!config) return undefined;
  const store = await cookies();
  // Supabase lit l'heure : jamais pendant un préchargement de page.
  await io();
  const address = visitorAddress(await headers());
  const methods: CookieMethodsServer = {
    getAll: () => store.getAll(),
    setAll(changes) {
      try {
        for (const { name, value, options } of changes) {
          store.set(name, value, options);
        }
      } catch {
        // Une page ne peut pas écrire de cookie : proxy.ts s'en est chargé.
      }
    },
  };
  return createSessionClient(config, methods, address);
}

/** Client connecté, vérifié auprès de Supabase, ou undefined. */
export const getUser = cache(async (): Promise<CurrentUser | undefined> => {
  const store = await cookies();
  if (!store.getAll().some(({ name }) => name.startsWith(SESSION_COOKIE))) {
    return undefined;
  }
  const client = await getSessionClient();
  if (!client) return undefined;
  const { data, error } = await client.auth.getUser();
  // Une panne n'est pas une déconnexion : on affiche la page d'erreur.
  if (isAuthRetryableFetchError(error)) throw error;
  if (!data.user?.email) return undefined;
  return { id: data.user.id, email: data.user.email, client };
});

/** À appeler dans chaque page réservée, avant de lire la moindre donnée. */
export async function requireUser(path: string): Promise<CurrentUser> {
  return (await getUser()) ?? redirect(loginPath(path));
}

export async function isAdmin({ client }: CurrentUser): Promise<boolean> {
  return unwrap(await client.rpc("is_admin"));
}

/** Pour un simple client, la page d'administration n'existe pas. */
export async function requireAdmin(path: string): Promise<CurrentUser> {
  const user = await requireUser(path);
  return (await isAdmin(user)) ? user : notFound();
}

const ONE_HOUR = 60 * 60;

/** Vrai si la session vient d'un lien reçu par e-mail il y a moins d'une heure. */
export async function hasRecentLink(client: Client): Promise<boolean> {
  const { data } = await client.auth.getClaims();
  const now = Date.now() / 1000;
  return (data?.claims.amr ?? []).some(
    (entry) =>
      typeof entry === "object" &&
      entry.method === "otp" &&
      now - entry.timestamp < ONE_HOUR,
  );
}

export async function setMarker(userId: string) {
  const value = createHash("sha256").update(userId).digest("hex").slice(0, 16);
  (await cookies()).set(MARKER_COOKIE, value, {
    ...cookieOptions(),
    httpOnly: false,
    maxAge: 60 * 60 * 24 * 400,
  });
}

export async function clearMarker() {
  (await cookies()).delete(MARKER_COOKIE);
}
