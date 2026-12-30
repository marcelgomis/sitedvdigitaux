import "server-only";
import type { StoredOrder } from "@/lib/commandes/types";
import { parseEnv } from "@/lib/env";
import { methodLabels } from "@/lib/paiement/labels";
import { formatFcfa } from "@/lib/prix";
import { site } from "@/lib/site";

/** Coordonnées publiques du vendeur. Obligatoires seulement en production. */
export function getSeller() {
  const env = parseEnv(process.env);
  return {
    name: env.SELLER_NAME,
    address: env.SELLER_ADDRESS,
    email: env.SELLER_EMAIL,
    phone: env.SELLER_PHONE,
    ninea: env.SELLER_NINEA,
    whatsapp: env.SELLER_WHATSAPP,
    whatsappUrl:
      env.SELLER_WHATSAPP && `https://wa.me/${env.SELLER_WHATSAPP.slice(1)}`,
  };
}

/** Ouvre WhatsApp avec un message qui résume la commande à payer. */
export function getOrderWhatsappUrl(
  order: Pick<StoredOrder, "reference" | "items" | "total" | "method">,
): string | undefined {
  const { whatsappUrl } = getSeller();
  if (!whatsappUrl) return undefined;
  const message = [
    `Bonjour, je veux payer ma commande ${order.reference} sur ${site.name}.`,
    order.items
      .map(({ title, price }) => `- ${title} : ${formatFcfa(price)}`)
      .join("\n"),
    `Total : ${formatFcfa(order.total)}\nPaiement : ${methodLabels[order.method]}`,
  ].join("\n\n");
  return `${whatsappUrl}?text=${encodeURIComponent(message)}`;
}
