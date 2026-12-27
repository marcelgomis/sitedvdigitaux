export const productFormats = ["ebook", "formation", "modele"] as const;
export type ProductFormat = (typeof productFormats)[number];

export const coverThemes = [
  "foret",
  "nuit",
  "brique",
  "ocean",
  "prune",
  "citron",
] as const;
export type CoverTheme = (typeof coverThemes)[number];

export type Category = {
  slug: string;
  name: string;
  description: string;
};

export type Product = {
  slug: string;
  /** Date de mise en ligne, au format AAAA-MM-JJ. */
  publishedAt: string;
  title: string;
  summary: string;
  description: string[];
  format: ProductFormat;
  categorySlug: string;
  /** Montants en FCFA entiers. */
  price: number;
  compareAt?: number;
  rating?: { average: number; count: number };
  file: { type: string; size: string; content: string };
  highlights: string[];
  outline: string[];
  excerpt: string;
  /** Sans image, la couverture est dessinée avec le thème et le titre court. */
  cover: { theme: CoverTheme; title: string; image?: string };
};

export const orderStatuses = [
  "en_attente",
  "payee",
  "a_verifier",
  "echouee",
  "expiree",
  "remboursee",
] as const;
export type OrderStatus = (typeof orderStatuses)[number];

export type Review = {
  author: string;
  rating: number;
  text: string;
  createdAt: string;
};
