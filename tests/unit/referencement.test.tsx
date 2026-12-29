// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { JsonLd } from "@/components/mise-en-page/json-ld";
import { products } from "@/lib/data/demo-products";
import { productData } from "@/lib/referencement";
import { categorySchema } from "@/lib/validation/rayon";

const product = {
  ...products[0],
  rating: { average: 4.5, count: 2 },
};

describe("productData", () => {
  it("donne le prix en francs CFA et une adresse complète", () => {
    const { offers, url } = productData(product, true);
    expect(offers).toMatchObject({
      price: product.price,
      priceCurrency: "XOF",
    });
    expect(url).toMatch(/^https?:\/\/.+\/produits\//);
  });

  it("n'annonce une note que si des avis sont affichés", () => {
    expect(productData(product, true).aggregateRating).toBeDefined();
    expect(productData(product, false).aggregateRating).toBeUndefined();
    expect(
      productData({ ...product, rating: undefined }, true).aggregateRating,
    ).toBeUndefined();
  });
});

it("JsonLd empêche un texte de fermer la balise", () => {
  const { container } = render(<JsonLd data={{ name: "</script><b>" }} />);
  expect(container.innerHTML).not.toContain("</script><b>");
});

it("categorySchema refuse un ordre invalide", () => {
  const category = { name: "Cuisine", description: "Recettes." };
  expect(categorySchema.parse({ ...category, position: "3" }).position).toBe(3);
  for (const position of ["-1", "1.5", "abc"]) {
    expect(categorySchema.safeParse({ ...category, position }).success).toBe(
      false,
    );
  }
});
