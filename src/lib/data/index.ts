import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Catalogue } from "./catalogue";
import type { ProductQuery } from "./query";
import { liveCatalogue } from "./source";
import type { Product } from "./types";

/** Invalidé quand l'administration change un produit ou publie un avis. */
export const CATALOGUE_TAG = "catalogue";

/** Une modification faite dans Supabase apparaît au bout d'environ une minute. */
function cacheCatalogue() {
  cacheLife("minutes");
  cacheTag(CATALOGUE_TAG);
}

async function listProducts(query: ProductQuery) {
  "use cache";
  cacheCatalogue();
  return liveCatalogue.listProducts(query);
}

async function getProduct(slug: string) {
  "use cache";
  cacheCatalogue();
  return liveCatalogue.getProduct(slug);
}

async function listProductSlugs() {
  "use cache";
  cacheCatalogue();
  return liveCatalogue.listProductSlugs();
}

async function listRelated(product: Product, limit: number) {
  "use cache";
  cacheCatalogue();
  return liveCatalogue.listRelated(product, limit);
}

async function listReviews(slug: string) {
  "use cache";
  cacheCatalogue();
  return liveCatalogue.listReviews(slug);
}

async function listCategories() {
  "use cache";
  cacheCatalogue();
  return liveCatalogue.listCategories();
}

async function getCategory(slug: string) {
  "use cache";
  cacheCatalogue();
  return liveCatalogue.getCategory(slug);
}

/** Catalogue des pages publiques, en cache et commun à tous les visiteurs. */
export const catalogue: Omit<Catalogue, "getProducts"> = {
  listProducts,
  getProduct,
  listProductSlugs,
  listRelated,
  listReviews,
  listCategories,
  getCategory,
};
