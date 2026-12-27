import { describe, expect, it } from "vitest";
import type { Catalogue } from "@/lib/data/catalogue";
import { defaultQuery, PAGE_SIZE, type ProductQuery } from "@/lib/data/query";

/**
 * Règles que toute source de données doit respecter, avec les 20 produits de
 * démonstration. Les versions locale et Supabase passent les mêmes tests.
 */
export function testCatalogue(name: string, catalogue: Catalogue) {
  const list = (query: Partial<ProductQuery> = {}) =>
    catalogue.listProducts({ ...defaultQuery, ...query });

  describe(name, () => {
    it("pagine sans doublon ni oubli", async () => {
      const first = await list();
      const second = await list({ page: 2 });
      expect(first).toMatchObject({ total: 20, page: 1, pageCount: 2 });
      expect(first.products).toHaveLength(PAGE_SIZE);
      const slugs = [...first.products, ...second.products].map((p) => p.slug);
      expect(new Set(slugs).size).toBe(20);
    });

    it("ramène une page trop grande à la dernière", async () => {
      expect((await list({ page: 999 })).page).toBe(2);
    });

    it("cherche sans tenir compte des accents ni des majuscules", async () => {
      const plain = await list({ search: "videos telephone" });
      const accented = await list({ search: "VIDÉOS téléphone" });
      expect(plain.total).toBeGreaterThan(0);
      expect(accented.products).toEqual(plain.products);
    });

    it("exige tous les mots de la recherche", async () => {
      const one = await list({ search: "photos" });
      const both = await list({ search: "photos zzz" });
      expect(one.total).toBeGreaterThan(0);
      expect(both).toMatchObject({ total: 0, page: 1, pageCount: 1 });
    });

    it("traite les caractères spéciaux comme du texte", async () => {
      expect((await list({ search: "%" })).total).toBe(0);
      expect((await list({ search: "_" })).total).toBe(0);
    });

    it("combine les filtres", async () => {
      const { products, total } = await list({
        formats: ["ebook", "modele"],
        categories: ["commerce"],
        maxPrice: 2500,
        onSale: true,
      });
      expect(total).toBeGreaterThan(0);
      for (const product of products) {
        expect(["ebook", "modele"]).toContain(product.format);
        expect(product.categorySlug).toBe("commerce");
        expect(product.price).toBeLessThanOrEqual(2500);
        expect(product.compareAt).toBeGreaterThan(product.price);
      }
    });

    it("trie par prix et par date", async () => {
      const prices = (await list({ sort: "prix-asc" })).products.map(
        ({ price }) => price,
      );
      expect(prices).toEqual([...prices].sort((a, b) => a - b));
      const dates = (await list()).products.map((p) => p.publishedAt);
      expect(dates).toEqual([...dates].sort().reverse());
    });

    it("rend les produits dans l'ordre demandé, sans les inconnus", async () => {
      const found = await catalogue.getProducts([
        "budget-de-commerce",
        "inconnu",
        "vendre-sur-whatsapp",
        "budget-de-commerce",
      ]);
      expect(found.map(({ slug }) => slug)).toEqual([
        "budget-de-commerce",
        "vendre-sur-whatsapp",
      ]);
      expect(await catalogue.getProduct("inconnu")).toBeUndefined();
      expect(await catalogue.listReviews("inconnu")).toEqual([]);
    });

    it("propose d'abord des produits du même rayon", async () => {
      const product = (await catalogue.getProduct("vendre-sur-whatsapp"))!;
      const related = await catalogue.listRelated(product, 4);
      expect(related).toHaveLength(4);
      expect(related[0].categorySlug).toBe(product.categorySlug);
      expect(related.map(({ slug }) => slug)).not.toContain(product.slug);
    });
  });
}
