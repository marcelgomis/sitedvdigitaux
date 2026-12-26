import { describe, expect, it } from "vitest";
import { createSupabaseStore } from "@/lib/commandes/supabase-store";
import { categories } from "@/lib/data/demo";
import { products } from "@/lib/data/demo-products";
import { createLocalCatalogue } from "@/lib/data/local-catalogue";
import { defaultQuery, type ProductQuery } from "@/lib/data/query";
import { createSupabaseCatalogue } from "@/lib/data/supabase-catalogue";
import { getSupabaseConfig } from "@/lib/env";
import { createServerClient } from "@/lib/supabase/clients";
import { testCatalogue } from "../unit/catalogue-contract";
import { testOrderStore } from "../unit/commandes-contract";

/*
 * À lancer sur une base de développement remplie avec supabase/seed.sql.
 * Les commandes créées ici portent une référence CMD-TEST.
 */
const config = getSupabaseConfig();
if (!config) {
  throw new Error("Renseignez les trois valeurs Supabase dans .env.local");
}

const visitor = createServerClient(config.url, config.publishableKey);
const server = createServerClient(config.url, config.secretKey);
const local = createLocalCatalogue(products, categories);
const remote = createSupabaseCatalogue(visitor);

testCatalogue("catalogue Supabase", remote);
testOrderStore("commandes Supabase", createSupabaseStore(server));

describe("Supabase renvoie exactement les données locales", () => {
  it.each<Partial<ProductQuery>>([
    {},
    { page: 2 },
    { page: 99 },
    { page: 3, search: "zzz" },
    { sort: "notes" },
    { sort: "notes", page: 2 },
    { sort: "prix-asc" },
    { sort: "prix-desc" },
    { search: "Vidéos téléphone" },
    { formats: ["ebook", "modele"], categories: ["commerce"], onSale: true },
    { maxPrice: 2000 },
  ])("recherche %o", async (change) => {
    const query = { ...defaultQuery, ...change };
    expect(await remote.listProducts(query)).toEqual(
      await local.listProducts(query),
    );
  });

  it("rayons, adresses et produits proches", async () => {
    expect(await remote.listCategories()).toEqual(await local.listCategories());
    expect(await remote.getCategory("inconnu")).toBeUndefined();
    expect(await remote.listProductSlugs()).toEqual(
      await local.listProductSlugs(),
    );
    const [product] = products;
    expect(await remote.listRelated(product, 10)).toEqual(
      await local.listRelated(product, 10),
    );
  });
});

describe("avec la clé publique", () => {
  it.each([
    "orders",
    "order_items",
    "payments",
    "product_files",
    "admins",
  ] as const)("%s est illisible", async (table) => {
    // product_files et admins ne sont pas dans les types de l'application.
    const { data, error } = await visitor.from(table as "orders").select("*");
    expect(data).toBeNull();
    expect(error?.code).toBe("42501");
  });

  it("on ne crée pas de commande et on ne change pas un prix", async () => {
    const order = await visitor.rpc("create_order", { new_order: {} });
    expect(order.error?.code).toBe("42501");
    const price = await visitor
      .from("products")
      .update({ price: 1 })
      .eq("slug", products[0].slug);
    expect(price.error?.code).toBe("42501");
  });

  it("on ne liste ni ne télécharge un fichier vendu", async () => {
    const { data } = await visitor.storage.from("fichiers").list();
    expect(data ?? []).toEqual([]);
    const file = await visitor.storage.from("fichiers").download("x.pdf");
    expect(file.data).toBeNull();
  });
});
