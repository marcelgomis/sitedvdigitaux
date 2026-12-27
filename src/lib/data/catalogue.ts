import type { ProductQuery } from "./query";
import type { Category, Product, Review } from "./types";

export type ProductPage = {
  products: Product[];
  total: number;
  /** Page réellement servie : ramenée à la dernière si elle n'existe pas. */
  page: number;
  pageCount: number;
};

/**
 * Contrat d'accès au catalogue. Les pages ne connaissent que lui :
 * la version locale et la version Supabase passent les mêmes tests
 * (tests/unit/catalogue-contract.ts).
 */
export type Catalogue = {
  listProducts(query: ProductQuery): Promise<ProductPage>;
  getProduct(slug: string): Promise<Product | undefined>;
  /** Dans l'ordre demandé, sans les produits introuvables. */
  getProducts(slugs: string[]): Promise<Product[]>;
  listProductSlugs(): Promise<string[]>;
  listRelated(product: Product, limit: number): Promise<Product[]>;
  /** Avis publiés, du plus récent au plus ancien. */
  listReviews(slug: string): Promise<Review[]>;
  listCategories(): Promise<Category[]>;
  getCategory(slug: string): Promise<Category | undefined>;
};
