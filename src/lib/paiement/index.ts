import "server-only";
import { parseEnv } from "@/lib/env";
import { simulation } from "./simulation";
import type { PaymentProvider } from "./types";

/**
 * Prestataire actif, ou undefined si aucun n'est configuré.
 * Hors développement, la simulation doit être demandée explicitement :
 * un oubli de configuration ne doit jamais rendre les produits gratuits.
 */
export function getPaymentProvider(
  source: Record<string, string | undefined> = process.env,
): PaymentProvider | undefined {
  const env = parseEnv(source);
  const isSimulated =
    env.PAYMENT_PROVIDER === "simulation" ||
    (env.NODE_ENV === "development" && env.VERCEL_ENV === undefined);
  return isSimulated ? simulation : undefined;
}
