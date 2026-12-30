import { describe, expect, it } from "vitest";
import {
  catalogueHref,
  defaultQuery,
  hasFilters,
  parseProductQuery,
} from "@/lib/data/query";

describe("parseProductQuery", () => {
  it("ignore les valeurs inconnues au lieu d'échouer", () => {
    expect(
      parseProductQuery({
        format: ["pirate"],
        rayon: "<script>",
        prix: "-5",
        promo: "oui",
        tri: "hasard",
        page: "0",
      }),
    ).toEqual({ ...defaultQuery, maxPrice: undefined });
  });

  it("limite la longueur de la recherche", () => {
    expect(parseProductQuery({ q: "a".repeat(500) }).search).toHaveLength(80);
    expect(parseProductQuery({ q: "bud\u0000get" }).search).toBe("bud get");
  });
});

describe("catalogueHref", () => {
  it("fait l'aller-retour avec l'adresse", () => {
    const query = {
      search: "vidéo & photo",
      formats: ["ebook" as const, "formation" as const],
      categories: ["creation"],
      maxPrice: 4000,
      onSale: true,
      sort: "prix-asc" as const,
      page: 2,
    };
    const params = new URL(catalogueHref("/produits", query), "http://x")
      .searchParams;
    const raw = Object.fromEntries(
      [...params.keys()].map((key) => [key, params.getAll(key)]),
    );
    expect(parseProductQuery(raw)).toEqual(query);
  });

  it("reste courte sans filtre", () => {
    expect(catalogueHref("/produits", defaultQuery)).toBe("/produits");
    expect(hasFilters(defaultQuery)).toBe(false);
  });
});
