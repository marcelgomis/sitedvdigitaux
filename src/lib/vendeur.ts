import "server-only";
import { parseEnv } from "@/lib/env";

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
