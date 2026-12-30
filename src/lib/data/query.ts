import type { ProductFormat } from "./types";

export const PAGE_SIZE = 12;

export const sorts = [
  { value: "recents", label: "Plus récents" },
  { value: "notes", label: "Mieux notés" },
  { value: "prix-asc", label: "Prix croissant" },
  { value: "prix-desc", label: "Prix décroissant" },
] as const;

export type Sort = (typeof sorts)[number]["value"];

const productFormats: ProductFormat[] = ["ebook", "formation", "modele"];

export type ProductQuery = {
  search: string;
  formats: ProductFormat[];
  categories: string[];
  maxPrice?: number;
  onSale: boolean;
  sort: Sort;
  page: number;
};

export type RawParams = Record<string, string | string[] | undefined>;

export const defaultQuery: ProductQuery = {
  search: "",
  formats: [],
  categories: [],
  onSale: false,
  sort: "recents",
  page: 1,
};

const all = (value: string | string[] | undefined) =>
  value === undefined ? [] : [...new Set([value].flat())];

const positiveInteger = (value: string | undefined) => {
  if (!value || !/^\d{1,9}$/.test(value)) return undefined;
  return Number(value) || undefined;
};

/** Lit l'adresse. Une valeur inconnue est ignorée, jamais une erreur. */
export function parseProductQuery(params: RawParams): ProductQuery {
  const sort = all(params.tri)[0];
  return {
    // Sans caractère invisible : la base refuse par exemple le caractère nul.
    search: (all(params.q)[0] ?? "")
      .replace(/\p{Cc}/gu, " ")
      .trim()
      .slice(0, 80),
    formats: productFormats.filter((format) =>
      all(params.format).includes(format),
    ),
    categories: all(params.rayon)
      .filter((slug) => /^[a-z0-9-]{1,60}$/.test(slug))
      .slice(0, 20),
    maxPrice: positiveInteger(all(params.prix)[0]),
    onSale: all(params.promo)[0] === "1",
    sort: sorts.find(({ value }) => value === sort)?.value ?? "recents",
    page: positiveInteger(all(params.page)[0]) ?? 1,
  };
}

/** Adresse d'une recherche, sans les valeurs par défaut. */
export function catalogueHref(basePath: string, query: ProductQuery): string {
  const params = new URLSearchParams();
  if (query.search) params.set("q", query.search);
  query.formats.forEach((format) => params.append("format", format));
  query.categories.forEach((slug) => params.append("rayon", slug));
  if (query.maxPrice) params.set("prix", String(query.maxPrice));
  if (query.onSale) params.set("promo", "1");
  if (query.sort !== "recents") params.set("tri", query.sort);
  if (query.page > 1) params.set("page", String(query.page));
  const text = params.toString();
  return text ? `${basePath}?${text}` : basePath;
}

export function hasFilters(query: ProductQuery): boolean {
  return (
    query.search !== "" ||
    query.formats.length > 0 ||
    query.categories.length > 0 ||
    query.maxPrice !== undefined ||
    query.onSale
  );
}
