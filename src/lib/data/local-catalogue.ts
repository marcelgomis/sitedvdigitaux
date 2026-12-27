import { discountPercent } from "@/lib/prix";
import type { Catalogue } from "./catalogue";
import { PAGE_SIZE, type Sort } from "./query";
import type { Category, Product, Review } from "./types";

const formatWords = {
  ebook: "e-book ebook livre",
  formation: "formation video cours",
  modele: "modele template",
};

/** Minuscules sans accents : « Vidéo » et « video » se valent. */
function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** Mots cherchés. Chacun doit être présent dans le produit. */
export function toWords(search: string): string[] {
  return normalize(search).split(/\s+/).filter(Boolean);
}

/** Compare octet par octet, comme la base : localeCompare ignore les tirets. */
const bySlug = (a: Product, b: Product) => (a.slug < b.slug ? -1 : 1);

const comparators: Record<Sort, (a: Product, b: Product) => number> = {
  recents: (a, b) => b.publishedAt.localeCompare(a.publishedAt),
  notes: (a, b) =>
    (b.rating?.average ?? 0) - (a.rating?.average ?? 0) ||
    (b.rating?.count ?? 0) - (a.rating?.count ?? 0),
  "prix-asc": (a, b) => a.price - b.price,
  "prix-desc": (a, b) => b.price - a.price,
};

export function createLocalCatalogue(
  products: Product[],
  categories: Category[],
  reviews: Review[] = [],
): Catalogue {
  const categoryName = new Map(categories.map((c) => [c.slug, c.name]));

  function matches(product: Product, words: string[]): boolean {
    const text = normalize(
      [
        product.title,
        product.summary,
        formatWords[product.format],
        categoryName.get(product.categorySlug),
      ].join(" "),
    );
    return words.every((word) => text.includes(word));
  }

  return {
    async listProducts(query) {
      const words = toWords(query.search);
      const found = products
        .filter(
          (product) =>
            matches(product, words) &&
            (query.formats.length === 0 ||
              query.formats.includes(product.format)) &&
            (query.categories.length === 0 ||
              query.categories.includes(product.categorySlug)) &&
            (query.maxPrice === undefined || product.price <= query.maxPrice) &&
            (!query.onSale ||
              discountPercent(product.price, product.compareAt) !== null),
        )
        // Le slug départage les égalités, pour une pagination stable.
        .sort((a, b) => comparators[query.sort](a, b) || bySlug(a, b));

      const pageCount = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
      const page = Math.min(query.page, pageCount);
      return {
        products: found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
        total: found.length,
        page,
        pageCount,
      };
    },

    async getProduct(slug) {
      return products.find((product) => product.slug === slug);
    },

    async getProducts(slugs) {
      return [...new Set(slugs)].flatMap(
        (slug) => products.find((product) => product.slug === slug) ?? [],
      );
    },

    async listProductSlugs() {
      return products.map(({ slug }) => slug);
    },

    async listRelated(product, limit) {
      const isSameCategory = (item: Product) =>
        Number(item.categorySlug === product.categorySlug);
      return products
        .filter(({ slug }) => slug !== product.slug)
        .sort(
          (a, b) =>
            isSameCategory(b) - isSameCategory(a) ||
            comparators.recents(a, b) ||
            bySlug(a, b),
        )
        .slice(0, limit);
    },

    async listReviews(slug) {
      const product = products.find((item) => item.slug === slug);
      return product?.rating ? reviews : [];
    },

    async listCategories() {
      return categories;
    },

    async getCategory(slug) {
      return categories.find((category) => category.slug === slug);
    },
  };
}
