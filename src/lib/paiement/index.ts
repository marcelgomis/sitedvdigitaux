import "server-only";
import { parseEnv } from "@/lib/env";
import { createPaydunya } from "./paydunya";
import { simulation } from "./simulation";
import type { PaymentProvider } from "./types";
import { whatsapp } from "./whatsapp";

/**
 * Prestataire actif, ou undefined si aucun n'est configuré.
 * Hors développement, la simulation doit être demandée explicitement :
 * un oubli de configuration ne doit jamais rendre les produits gratuits.
 */
export function getPaymentProvider(
  source: Record<string, string | undefined> = process.env,
): PaymentProvider | undefined {
  const env = parseEnv(source);
  if (env.PAYMENT_PROVIDER === "paydunya") {
    // parseEnv garantit que ces quatre valeurs sont remplies.
    return createPaydunya({
      mode: env.PAYDUNYA_MODE!,
      masterKey: env.PAYDUNYA_MASTER_KEY!,
      privateKey: env.PAYDUNYA_PRIVATE_KEY!,
      token: env.PAYDUNYA_TOKEN!,
      siteUrl: new URL(env.NEXT_PUBLIC_SITE_URL).origin,
    });
  }
  if (env.PAYMENT_PROVIDER === "whatsapp") return whatsapp;
  const isSimulated =
    env.PAYMENT_PROVIDER === "simulation" ||
    (env.NODE_ENV === "development" && env.VERCEL_ENV === undefined);
  return isSimulated ? simulation : undefined;
}
