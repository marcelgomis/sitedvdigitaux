import type { Category, Review } from "./types";

/*
 * Données fictives. Rayons et produits servent aussi de données de départ à la
 * base de développement (supabase/seed.sql). Les avis ne servent que sans
 * Supabase.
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
