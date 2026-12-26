import type { Category, Order, Product, Review } from "./types";

/*
 * Données fictives, uniquement pour construire l'interface.
 * Elles seront remplacées par Supabase en phase 3.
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

export const products: Product[] = [
  {
    slug: "vendre-sur-whatsapp",
    title: "Vendre sur WhatsApp, pas à pas",
    summary:
      "Catalogue, messages types et suivi des commandes, sans site web ni logiciel.",
    description: [
      "Ce guide montre comment organiser une activité de vente dans WhatsApp Business : créer un catalogue clair, répondre vite et ne plus perdre une commande dans les conversations.",
      "Chaque chapitre se termine par une action à faire sur son téléphone.",
    ],
    format: "ebook",
    categorySlug: "commerce",
    price: 2500,
    compareAt: 5000,
    rating: { average: 4.8, count: 12 },
    file: { type: "PDF", size: "6 Mo", content: "84 pages" },
    highlights: [
      "Créer un catalogue lisible sur petit écran",
      "Écrire des réponses rapides pour les questions courantes",
      "Suivre les commandes avec les étiquettes",
      "Relancer un client sans le déranger",
    ],
    outline: [
      "Préparer son compte professionnel",
      "Construire le catalogue",
      "Répondre et conclure une vente",
      "Organiser les livraisons",
      "Garder le contact après l’achat",
    ],
    excerpt:
      "Un bon catalogue répond à trois questions avant que le client ne les pose : qu’est-ce que c’est, combien ça coûte, et comment je le reçois.",
    cover: { theme: "foret", title: "Vendre sur WhatsApp" },
  },
  {
    slug: "monter-ses-videos",
    title: "Monter ses premières vidéos au téléphone",
    summary:
      "Une formation courte pour filmer, couper et publier avec une application gratuite.",
    description: [
      "Douze leçons courtes, à suivre dans l’ordre, pour passer d’une idée à une vidéo publiée.",
      "Le matériel se limite à un téléphone et à une fenêtre bien éclairée.",
    ],
    format: "formation",
    categorySlug: "creation",
    price: 7000,
    rating: { average: 5, count: 4 },
    file: { type: "Vidéo MP4", size: "850 Mo", content: "12 leçons, 1 h 40" },
    highlights: [
      "Cadrer et éclairer sans matériel",
      "Couper les temps morts",
      "Ajouter des sous-titres lisibles",
      "Exporter au bon format",
    ],
    outline: ["Filmer", "Trier ses séquences", "Monter", "Habiller", "Publier"],
    excerpt:
      "Filmez toujours trois secondes de plus que prévu : c’est cette marge qui sauve un montage.",
    cover: { theme: "nuit", title: "Premières vidéos" },
  },
  {
    slug: "budget-de-commerce",
    title: "Tableau de budget pour petit commerce",
    summary:
      "Un tableur prêt à remplir pour suivre ses ventes, ses achats et sa marge.",
    description: [
      "Le tableur calcule les totaux du mois à partir des ventes et des dépenses saisies chaque jour.",
      "Il s’ouvre dans Excel et dans Google Sheets.",
    ],
    format: "modele",
    categorySlug: "gestion",
    price: 3500,
    file: { type: "Excel", size: "1 Mo", content: "5 feuilles" },
    highlights: [
      "Saisie quotidienne en moins de deux minutes",
      "Marge calculée par produit",
      "Résumé mensuel à imprimer",
    ],
    outline: ["Mode d’emploi", "Ventes", "Dépenses", "Stock", "Résumé du mois"],
    excerpt:
      "Commencez par une seule semaine de saisie. Les habitudes comptent plus que les formules.",
    cover: { theme: "citron", title: "Budget de commerce" },
  },
  {
    slug: "photographier-ses-produits",
    title: "Photographier ses produits à la maison",
    summary:
      "Fond, lumière et retouche rapide pour des photos nettes et fidèles.",
    description: [
      "Un e-book illustré pour installer un petit coin photo chez soi et obtenir des images régulières.",
      "Les réglages sont donnés pour l’appareil photo d’un téléphone.",
    ],
    format: "ebook",
    categorySlug: "creation",
    price: 1600,
    compareAt: 2000,
    rating: { average: 4.5, count: 8 },
    file: { type: "PDF", size: "14 Mo", content: "62 pages" },
    highlights: [
      "Fabriquer un fond avec deux feuilles",
      "Choisir la bonne heure de la journée",
      "Corriger les couleurs sans les fausser",
    ],
    outline: ["Le coin photo", "La lumière", "Les angles", "La retouche"],
    excerpt:
      "La lumière d’une fenêtre le matin vaut mieux que la plupart des lampes.",
    cover: { theme: "brique", title: "Photos de produits" },
  },
  {
    slug: "ouvrir-sa-boutique-en-ligne",
    title: "Ouvrir sa boutique en ligne",
    summary:
      "Les décisions à prendre avant de lancer un site, dans le bon ordre.",
    description: [
      "Produits, prix, paiement, livraison, service client : le livre aborde chaque décision avec ses avantages et ses limites.",
    ],
    format: "ebook",
    categorySlug: "commerce",
    price: 4000,
    rating: { average: 4.2, count: 5 },
    file: { type: "PDF", size: "9 Mo", content: "132 pages" },
    highlights: [
      "Fixer un prix qui couvre tous les frais",
      "Comparer les moyens de paiement",
      "Préparer les questions des clients",
    ],
    outline: ["L’offre", "Le prix", "Le paiement", "La livraison", "Le suivi"],
    excerpt:
      "Une boutique avec cinq produits bien décrits inspire plus confiance qu’une boutique avec cinquante fiches vides.",
    cover: { theme: "ocean", title: "Ouvrir sa boutique" },
  },
  {
    slug: "affiches-a-personnaliser",
    title: "30 affiches à personnaliser",
    summary: "Des modèles pour promotions, ouvertures et événements.",
    description: [
      "Trente modèles à modifier dans Canva : textes, couleurs et photos se remplacent en quelques minutes.",
    ],
    format: "modele",
    categorySlug: "creation",
    price: 5000,
    compareAt: 7500,
    file: { type: "Liens Canva", size: "2 Mo", content: "30 modèles" },
    highlights: [
      "Formats carré, story et A4",
      "Textes en français, faciles à remplacer",
      "Utilisables avec un compte gratuit",
    ],
    outline: ["Promotions", "Ouvertures", "Événements", "Annonces"],
    excerpt:
      "Une affiche se lit en trois secondes : une idée, une date, un contact.",
    cover: { theme: "prune", title: "30 affiches" },
  },
  {
    slug: "factures-et-devis",
    title: "Modèles de factures et de devis",
    summary: "Des documents propres à remplir dans Word ou Google Docs.",
    description: [
      "Quatre modèles sobres, avec les rubriques habituelles d’une facture et d’un devis.",
    ],
    format: "modele",
    categorySlug: "gestion",
    price: 1500,
    file: { type: "Word", size: "1 Mo", content: "4 modèles" },
    highlights: [
      "Numérotation simple",
      "Version avec et sans taxe",
      "Mise en page prête à imprimer",
    ],
    outline: ["Devis", "Facture", "Reçu", "Bon de livraison"],
    excerpt: "Numérotez chaque facture dès la première, sans jamais sauter.",
    cover: { theme: "ocean", title: "Factures et devis" },
  },
  {
    slug: "bien-decrire-ses-produits",
    title: "Bien décrire ses produits",
    summary: "Écrire des fiches claires qui répondent aux vraies questions.",
    description: [
      "Une méthode en cinq questions pour rédiger une fiche produit honnête et complète.",
    ],
    format: "ebook",
    categorySlug: "commerce",
    price: 1000,
    file: { type: "PDF", size: "3 Mo", content: "38 pages" },
    highlights: [
      "Partir des questions des clients",
      "Choisir des mots précis",
      "Relire en une minute",
    ],
    outline: ["Écouter", "Décrire", "Préciser", "Relire"],
    excerpt:
      "« Belle qualité » ne dit rien. « Coton épais, lavable à 40 » dit tout.",
    cover: { theme: "brique", title: "Bien décrire" },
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

export const demoCart = pick("vendre-sur-whatsapp", "budget-de-commerce");
export const demoFavorites = pick(
  "monter-ses-videos",
  "affiches-a-personnaliser",
  "photographier-ses-produits",
);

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

export function findProduct(slug: string): Product | undefined {
  return products.find((product) => product.slug === slug);
}

export function findCategory(slug: string): Category | undefined {
  return categories.find((category) => category.slug === slug);
}

export function sumPrices(items: Product[]): number {
  return items.reduce((total, product) => total + product.price, 0);
}
