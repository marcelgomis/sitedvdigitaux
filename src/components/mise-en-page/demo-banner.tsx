import { parseEnv } from "@/lib/env";

/** Visible tant que la boutique n'est pas ouverte. */
export function DemoBanner() {
  const { PAYMENT_PROVIDER, PAYDUNYA_MODE, VERCEL_ENV } = parseEnv(process.env);
  const isWhatsapp = PAYMENT_PROVIDER === "whatsapp";
  if (isWhatsapp && VERCEL_ENV === "production") return null;
  if (PAYMENT_PROVIDER === "paydunya" && PAYDUNYA_MODE === "live") return null;
  return (
    <aside
      aria-label="Information"
      className="bg-ink px-4 py-2 text-center text-sm font-medium text-white"
    >
      {isWhatsapp
        ? "Site d’essai : n’envoyez pas d’argent"
        : "Démonstration : aucun paiement réel"}
    </aside>
  );
}
