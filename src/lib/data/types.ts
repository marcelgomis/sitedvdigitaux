export type ProductFormat = "ebook" | "formation" | "modele";

export type CoverTheme =
  "foret" | "nuit" | "brique" | "ocean" | "prune" | "citron";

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
  cover: { theme: CoverTheme; title: string };
};

export type OrderStatus =
  "en_attente" | "payee" | "a_verifier" | "echouee" | "expiree" | "remboursee";

export type Order = {
  reference: string;
  email: string;
  createdAt: string;
  status: OrderStatus;
  method: string;
  products: Product[];
};

export type Review = {
  author: string;
  rating: number;
  text: string;
  createdAt: string;
};
