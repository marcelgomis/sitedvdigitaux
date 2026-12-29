import type { Product } from "@/lib/data/types";
import { parseEnv } from "@/lib/env";
import { site } from "@/lib/site";

export function absoluteUrl(path: string): string {
  return new URL(path, parseEnv(process.env).NEXT_PUBLIC_SITE_URL).href;
}

/** Fiche d'un produit au format schema.org. */
export function productData(product: Product, hasReviews: boolean) {
  const url = absoluteUrl(`/produits/${product.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.summary,
    url,
    image: product.cover.image,
    // Une note sans avis visible sur la page serait trompeuse.
    aggregateRating:
      hasReviews && product.rating
        ? {
            "@type": "AggregateRating",
            ratingValue: product.rating.average,
            reviewCount: product.rating.count,
          }
        : undefined,
    offers: {
      "@type": "Offer",
      url,
      price: product.price,
      priceCurrency: "XOF",
      availability: "https://schema.org/InStock",
    },
  };
}

export function organizationData() {
  return {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    name: site.name,
    description: site.description,
    url: absoluteUrl("/"),
    logo: absoluteUrl("/apple-icon.png"),
  };
}
