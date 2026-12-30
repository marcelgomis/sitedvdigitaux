import { parseEnv } from "@/lib/env";

/** Visible tant que les paiements ne sont pas réels. */
export function DemoBanner() {
  const { PAYMENT_PROVIDER, PAYDUNYA_MODE } = parseEnv(process.env);
  if (PAYMENT_PROVIDER === "paydunya" && PAYDUNYA_MODE === "live") return null;
  return (
    <aside
      aria-label="Information"
      className="bg-ink px-4 py-2 text-center text-sm font-medium text-white"
    >
      Démonstration : aucun paiement réel
    </aside>
  );
}
