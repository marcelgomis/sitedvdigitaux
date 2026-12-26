import { beforeAll, describe, expect, it } from "vitest";
import { categories } from "@/lib/data/demo";
import { products } from "@/lib/data/demo-products";
import { createLocalCatalogue, toWords } from "@/lib/data/local-catalogue";
import { defaultQuery, type ProductQuery } from "@/lib/data/query";
import { createDatabase } from "./base";

let database: Awaited<ReturnType<typeof createDatabase>>;
beforeAll(async () => {
  database = await createDatabase();
}, 60_000);

const local = createLocalCatalogue(products, categories);

/** Tous les résultats de la recherche locale, sans pagination. */
async function localSlugs(query: ProductQuery) {
  const { pageCount } = await local.listProducts(query);
  const pages = await Promise.all(
    Array.from({ length: pageCount }, (_, index) =>
      local.listProducts({ ...query, page: index + 1 }),
    ),
  );
  return pages.flatMap((page) => page.products.map(({ slug }) => slug)).sort();
}

describe("search_products", () => {
  it.each<Partial<ProductQuery>>([
    {},
    { search: "photo" },
    { search: "VIDÉOS téléphone" },
    { search: "creation visuelle" },
    { search: "livre" },
    { search: "modèle facture" },
    { search: "d’" },
    { search: "%" },
    { search: "_" },
    { search: "zzz" },
    { formats: ["ebook"] },
    { formats: ["formation", "modele"], maxPrice: 4500 },
    { categories: ["commerce", "gestion"] },
    { categories: ["inconnu"] },
    { onSale: true },
    { search: "vente", categories: ["commerce"], onSale: true, maxPrice: 2500 },
  ])("trouve la même chose que la version locale : %o", async (change) => {
    const query = { ...defaultQuery, ...change };
    const rows = await database.as<{ slug: string }>(
      "anon",
      `select slug from public.search_products(
        $1, $2::text[]::public.product_format[], $3, $4, $5)`,
      [
        toWords(query.search),
        query.formats,
        query.categories,
        query.maxPrice ?? null,
        query.onSale,
      ],
    );
    expect(rows.map(({ slug }) => slug).sort()).toEqual(
      await localSlugs(query),
    );
  });
});

describe("contraintes des produits", () => {
  const update = (change: string) =>
    database.db.transaction(async (tx) => {
      await tx.exec(`update public.products set ${change}`);
      await tx.rollback();
    });

  it.each([
    ["prix nul", "price = 0", /products_price_check/],
    ["fausse remise", "compare_at = price", /products_compare_at_check/],
    ["publié sans date", "published_at = null", /products_published_at_check/],
    ["note sans avis", "rating_average = 5, rating_count = 0", /rating_check/],
  ])("refusent : %s", async (_, change, message) => {
    await expect(update(change)).rejects.toThrow(message);
  });
});
