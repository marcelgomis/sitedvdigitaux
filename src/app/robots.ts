import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/referencement";

/**
 * Avant l'ouverture, les pages portent « noindex ». Elles restent lisibles :
 * un robot bloqué ici ne verrait pas cette consigne.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      disallow: [
        "/admin",
        "/api/",
        "/auth/",
        "/commande",
        "/compte",
        "/favoris",
        "/paiement-simule/",
        "/panier",
      ],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
