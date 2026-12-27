import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { getSupabaseConfig } from "@/lib/env";
import { createServerClient, unwrap } from "@/lib/supabase/clients";

const MINUTE = 60;
const HOUR = 60 * MINUTE;

/** [essais permis, durée en secondes], par appareil et par adresse e-mail. */
const limits = {
  connexion: { ip: [30, 15 * MINUTE], email: [10, 15 * MINUTE] },
  email: { ip: [10, HOUR], email: [3, HOUR] },
  lien: { ip: [30, HOUR] },
  suivi: { ip: [10, HOUR], email: [3, HOUR] },
  // Chaque commande crée une facture chez le prestataire.
  // Limite haute : en mobile, beaucoup de clients partagent une adresse.
  commande: { ip: [300, HOUR] },
} as const;

/** Compte un essai. Faux : il y en a eu trop, il faut refuser. */
export async function allowAttempt(
  action: keyof typeof limits,
  email?: string,
): Promise<boolean> {
  const config = getSupabaseConfig();
  // Données locales : rien à protéger, et aucun e-mail ne part.
  if (!config) return true;
  const { url, secretKey } = config;
  const client = createServerClient(url, secretKey);
  // Vercel remplace cet en-tête : un visiteur ne peut pas le falsifier.
  const forwarded = (await headers()).get("x-forwarded-for") ?? "";
  const values = { ip: forwarded.split(",")[0].trim(), email };

  const results = await Promise.all(
    Object.entries(limits[action]).map(async ([kind, [max, seconds]]) => {
      const value = values[kind as "ip" | "email"] ?? "";
      // Une empreinte à clé : la table ne révèle ni adresse ni e-mail.
      const key = createHmac("sha256", secretKey)
        .update(`${action}:${kind}:${value}`)
        .digest("hex");
      return unwrap(
        await client.rpc("hit_rate_limit", {
          limit_key: key,
          max_hits: max,
          window_seconds: seconds,
        }),
      );
    }),
  );
  return results.every(Boolean);
}
