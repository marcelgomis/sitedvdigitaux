import { products } from "./demo-products";
import type { Category, Order, Product, Review } from "./types";

/*
 * Données fictives. Rayons et produits servent aussi de données de départ à la
 * base de développement (supabase/seed.sql). Les exemples de commandes, d'avis
 * et de ventes disparaîtront avec les vraies pages, en phases 4 et 5.
 */

export const categories: Category[] = [
  {
    slug: "commerce",
    name: "Commerce en ligne",
    description: "Vendre, livrer et suivre ses clients depuis son téléphone.",
  },
  {
    slug: "creation",
    name: "Création visuelle",
    description: "Photos, affiches et vidéos pour présenter ses produits.",
  },
  {
    slug: "gestion",
    name: "Gestion",
    description: "Budget, factures et organisation de tous les jours.",
  },
];

export const reviews: Review[] = [
  {
    author: "Client de démonstration A",
    rating: 5,
    text: "Texte d’exemple : les avis réels viendront des acheteurs, après vérification de l’achat.",
    createdAt: "2026-12-02T10:00:00Z",
  },
  {
    author: "Client de démonstration B",
    rating: 4,
    text: "Texte d’exemple plus court.",
    createdAt: "2026-11-21T16:30:00Z",
  },
];

function pick(...slugs: string[]): Product[] {
  return products.filter((product) => slugs.includes(product.slug));
}

export const demoPurchases = pick("vendre-sur-whatsapp", "budget-de-commerce");

export const demoOrders: Order[] = [
  {
    reference: "CMD-1042",
    email: "awa@example.com",
    createdAt: "2026-12-24T18:12:00Z",
    status: "payee",
    method: "Wave",
    products: pick("vendre-sur-whatsapp", "budget-de-commerce"),
  },
  {
    reference: "CMD-1041",
    email: "moussa@example.com",
    createdAt: "2026-12-24T09:40:00Z",
    status: "en_attente",
    method: "Orange Money",
    products: pick("monter-ses-videos"),
  },
  {
    reference: "CMD-1040",
    email: "fatou@example.com",
    createdAt: "2026-12-23T20:05:00Z",
    status: "a_verifier",
    method: "Wave",
    products: pick("affiches-a-personnaliser"),
  },
  {
    reference: "CMD-1039",
    email: "ibrahima@example.com",
    createdAt: "2026-12-22T11:27:00Z",
    status: "payee",
    method: "Carte",
    products: pick("photographier-ses-produits"),
  },
  {
    reference: "CMD-1038",
    email: "aminata@example.com",
    createdAt: "2026-12-21T15:51:00Z",
    status: "remboursee",
    method: "Orange Money",
    products: pick("factures-et-devis"),
  },
];

export const demoSales = [
  { title: "Vendre sur WhatsApp, pas à pas", count: 34 },
  { title: "Monter ses premières vidéos au téléphone", count: 21 },
  { title: "Tableau de budget pour petit commerce", count: 17 },
  { title: "Photographier ses produits à la maison", count: 9 },
];

export function sumPrices(items: Product[]): number {
  return items.reduce((total, product) => total + product.price, 0);
}
