import type { ProductQuery } from "./query";
import type { Category, Product } from "./types";

export type ProductPage = {
  products: Product[];
  total: number;
  /** Page réellement servie : ramenée à la dernière si elle n'existe pas. */
  page: number;
  pageCount: number;
};

/**
 * Contrat d'accès au catalogue. Les pages ne connaissent que lui :
 * la version locale sera remplacée par Supabase en phase 3, et les mêmes
 * tests (tests/unit/catalogue-contract.ts) vérifieront les deux.
 */
export type Catalogue = {
  listProducts(query: ProductQuery): Promise<ProductPage>;
  getProduct(slug: string): Promise<Product | undefined>;
  /** Dans l'ordre demandé, sans les produits introuvables. */
  getProducts(slugs: string[]): Promise<Product[]>;
  listProductSlugs(): Promise<string[]>;
  listRelated(product: Product, limit: number): Promise<Product[]>;
  listCategories(): Promise<Category[]>;
  getCategory(slug: string): Promise<Category | undefined>;
};
