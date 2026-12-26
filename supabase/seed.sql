-- Données FICTIVES, pour le développement et les tests. Jamais en production.
-- Fichier généré : modifier src/lib/data/demo*.ts, puis lancer npm run db:seed.

insert into public.categories (slug, name, description, position)
select c ->> 'slug', c ->> 'name', c ->> 'description', n
from jsonb_array_elements($donnees$[
 {
  "slug": "commerce",
  "name": "Commerce en ligne",
  "description": "Vendre, livrer et suivre ses clients depuis son téléphone."
 },
 {
  "slug": "creation",
  "name": "Création visuelle",
  "description": "Photos, affiches et vidéos pour présenter ses produits."
 },
 {
  "slug": "gestion",
  "name": "Gestion",
  "description": "Budget, factures et organisation de tous les jours."
 }
]$donnees$::jsonb)
  with ordinality as t (c, n)
on conflict (slug) do nothing;

insert into public.products (
  slug, category_id, status, published_at, title, summary, description, format,
  price, compare_at, rating_average, rating_count,
  file_type, file_size, file_content,
  highlights, outline, excerpt, cover_theme, cover_title
)
select
  p ->> 'slug', c.id, 'publie', (p ->> 'publishedAt')::date,
  p ->> 'title', p ->> 'summary',
  array(select jsonb_array_elements_text(p -> 'description')),
  (p ->> 'format')::public.product_format,
  (p ->> 'price')::integer, (p ->> 'compareAt')::integer,
  (p -> 'rating' ->> 'average')::numeric,
  coalesce((p -> 'rating' ->> 'count')::integer, 0),
  p -> 'file' ->> 'type', p -> 'file' ->> 'size', p -> 'file' ->> 'content',
  array(select jsonb_array_elements_text(p -> 'highlights')),
  array(select jsonb_array_elements_text(p -> 'outline')),
  p ->> 'excerpt',
  (p -> 'cover' ->> 'theme')::public.cover_theme, p -> 'cover' ->> 'title'
from jsonb_array_elements($donnees$[
 {
  "slug": "vendre-sur-whatsapp",
  "publishedAt": "2026-12-20",
  "title": "Vendre sur WhatsApp, pas à pas",
  "summary": "Catalogue, messages types et suivi des commandes, sans site web ni logiciel.",
  "description": [
   "Ce guide montre comment organiser une activité de vente dans WhatsApp Business : créer un catalogue clair, répondre vite et ne plus perdre une commande dans les conversations.",
   "Chaque chapitre se termine par une action à faire sur son téléphone."
  ],
  "format": "ebook",
  "categorySlug": "commerce",
  "price": 2500,
  "compareAt": 5000,
  "rating": {
   "average": 4.8,
   "count": 12
  },
  "file": {
   "type": "PDF",
   "size": "6 Mo",
   "content": "84 pages"
  },
  "highlights": [
   "Créer un catalogue lisible sur petit écran",
   "Écrire des réponses rapides pour les questions courantes",
   "Suivre les commandes avec les étiquettes",
   "Relancer un client sans le déranger"
  ],
  "outline": [
   "Préparer son compte professionnel",
   "Construire le catalogue",
   "Répondre et conclure une vente",
   "Organiser les livraisons",
   "Garder le contact après l’achat"
  ],
  "excerpt": "Un bon catalogue répond à trois questions avant que le client ne les pose : qu’est-ce que c’est, combien ça coûte, et comment je le reçois.",
  "cover": {
   "theme": "foret",
   "title": "Vendre sur WhatsApp"
  }
 },
 {
  "slug": "monter-ses-videos",
  "publishedAt": "2026-12-18",
  "title": "Monter ses premières vidéos au téléphone",
  "summary": "Une formation courte pour filmer, couper et publier avec une application gratuite.",
  "description": [
   "Douze leçons courtes, à suivre dans l’ordre, pour passer d’une idée à une vidéo publiée.",
   "Le matériel se limite à un téléphone et à une fenêtre bien éclairée."
  ],
  "format": "formation",
  "categorySlug": "creation",
  "price": 7000,
  "rating": {
   "average": 5,
   "count": 4
  },
  "file": {
   "type": "Vidéo MP4",
   "size": "850 Mo",
   "content": "12 leçons, 1 h 40"
  },
  "highlights": [
   "Cadrer et éclairer sans matériel",
   "Couper les temps morts",
   "Ajouter des sous-titres lisibles",
   "Exporter au bon format"
  ],
  "outline": [
   "Filmer",
   "Trier ses séquences",
   "Monter",
   "Habiller",
   "Publier"
  ],
  "excerpt": "Filmez toujours trois secondes de plus que prévu : c’est cette marge qui sauve un montage.",
  "cover": {
   "theme": "nuit",
   "title": "Premières vidéos"
  }
 },
 {
  "slug": "budget-de-commerce",
  "publishedAt": "2026-12-15",
  "title": "Tableau de budget pour petit commerce",
  "summary": "Un tableur prêt à remplir pour suivre ses ventes, ses achats et sa marge.",
  "description": [
   "Le tableur calcule les totaux du mois à partir des ventes et des dépenses saisies chaque jour.",
   "Il s’ouvre dans Excel et dans Google Sheets."
  ],
  "format": "modele",
  "categorySlug": "gestion",
  "price": 3500,
  "file": {
   "type": "Excel",
   "size": "1 Mo",
   "content": "5 feuilles"
  },
  "highlights": [
   "Saisie quotidienne en moins de deux minutes",
   "Marge calculée par produit",
   "Résumé mensuel à imprimer"
  ],
  "outline": [
   "Mode d’emploi",
   "Ventes",
   "Dépenses",
   "Stock",
   "Résumé du mois"
  ],
  "excerpt": "Commencez par une seule semaine de saisie. Les habitudes comptent plus que les formules.",
  "cover": {
   "theme": "citron",
   "title": "Budget de commerce"
  }
 },
 {
  "slug": "photographier-ses-produits",
  "publishedAt": "2026-12-12",
  "title": "Photographier ses produits à la maison",
  "summary": "Fond, lumière et retouche rapide pour des photos nettes et fidèles.",
  "description": [
   "Un e-book illustré pour installer un petit coin photo chez soi et obtenir des images régulières.",
   "Les réglages sont donnés pour l’appareil photo d’un téléphone."
  ],
  "format": "ebook",
  "categorySlug": "creation",
  "price": 1600,
  "compareAt": 2000,
  "rating": {
   "average": 4.5,
   "count": 8
  },
  "file": {
   "type": "PDF",
   "size": "14 Mo",
   "content": "62 pages"
  },
  "highlights": [
   "Fabriquer un fond avec deux feuilles",
   "Choisir la bonne heure de la journée",
   "Corriger les couleurs sans les fausser"
  ],
  "outline": [
   "Le coin photo",
   "La lumière",
   "Les angles",
   "La retouche"
  ],
  "excerpt": "La lumière d’une fenêtre le matin vaut mieux que la plupart des lampes.",
  "cover": {
   "theme": "brique",
   "title": "Photos de produits"
  }
 },
 {
  "slug": "ouvrir-sa-boutique-en-ligne",
  "publishedAt": "2026-12-08",
  "title": "Ouvrir sa boutique en ligne",
  "summary": "Les décisions à prendre avant de lancer un site, dans le bon ordre.",
  "description": [
   "Produits, prix, paiement, livraison, service client : le livre aborde chaque décision avec ses avantages et ses limites."
  ],
  "format": "ebook",
  "categorySlug": "commerce",
  "price": 4000,
  "rating": {
   "average": 4.2,
   "count": 5
  },
  "file": {
   "type": "PDF",
   "size": "9 Mo",
   "content": "132 pages"
  },
  "highlights": [
   "Fixer un prix qui couvre tous les frais",
   "Comparer les moyens de paiement",
   "Préparer les questions des clients"
  ],
  "outline": [
   "L’offre",
   "Le prix",
   "Le paiement",
   "La livraison",
   "Le suivi"
  ],
  "excerpt": "Une boutique avec cinq produits bien décrits inspire plus confiance qu’une boutique avec cinquante fiches vides.",
  "cover": {
   "theme": "ocean",
   "title": "Ouvrir sa boutique"
  }
 },
 {
  "slug": "affiches-a-personnaliser",
  "publishedAt": "2026-12-05",
  "title": "30 affiches à personnaliser",
  "summary": "Des modèles pour promotions, ouvertures et événements.",
  "description": [
   "Trente modèles à modifier dans Canva : textes, couleurs et photos se remplacent en quelques minutes."
  ],
  "format": "modele",
  "categorySlug": "creation",
  "price": 5000,
  "compareAt": 7500,
  "file": {
   "type": "Liens Canva",
   "size": "2 Mo",
   "content": "30 modèles"
  },
  "highlights": [
   "Formats carré, story et A4",
   "Textes en français, faciles à remplacer",
   "Utilisables avec un compte gratuit"
  ],
  "outline": [
   "Promotions",
   "Ouvertures",
   "Événements",
   "Annonces"
  ],
  "excerpt": "Une affiche se lit en trois secondes : une idée, une date, un contact.",
  "cover": {
   "theme": "prune",
   "title": "30 affiches"
  }
 },
 {
  "slug": "factures-et-devis",
  "publishedAt": "2026-12-01",
  "title": "Modèles de factures et de devis",
  "summary": "Des documents propres à remplir dans Word ou Google Docs.",
  "description": [
   "Quatre modèles sobres, avec les rubriques habituelles d’une facture et d’un devis."
  ],
  "format": "modele",
  "categorySlug": "gestion",
  "price": 1500,
  "file": {
   "type": "Word",
   "size": "1 Mo",
   "content": "4 modèles"
  },
  "highlights": [
   "Numérotation simple",
   "Version avec et sans taxe",
   "Mise en page prête à imprimer"
  ],
  "outline": [
   "Devis",
   "Facture",
   "Reçu",
   "Bon de livraison"
  ],
  "excerpt": "Numérotez chaque facture dès la première, sans jamais sauter.",
  "cover": {
   "theme": "ocean",
   "title": "Factures et devis"
  }
 },
 {
  "slug": "bien-decrire-ses-produits",
  "publishedAt": "2026-11-28",
  "title": "Bien décrire ses produits",
  "summary": "Écrire des fiches claires qui répondent aux vraies questions.",
  "description": [
   "Une méthode en cinq questions pour rédiger une fiche produit honnête et complète."
  ],
  "format": "ebook",
  "categorySlug": "commerce",
  "price": 1000,
  "file": {
   "type": "PDF",
   "size": "3 Mo",
   "content": "38 pages"
  },
  "highlights": [
   "Partir des questions des clients",
   "Choisir des mots précis",
   "Relire en une minute"
  ],
  "outline": [
   "Écouter",
   "Décrire",
   "Préciser",
   "Relire"
  ],
  "excerpt": "« Belle qualité » ne dit rien. « Coton épais, lavable à 40 » dit tout.",
  "cover": {
   "theme": "brique",
   "title": "Bien décrire"
  }
 },
 {
  "slug": "livraison-sans-stress",
  "publishedAt": "2026-11-25",
  "title": "Organiser ses livraisons sans stress",
  "summary": "Préparer, confier et suivre ses colis en ville comme en région.",
  "description": [
   "Préparer, confier et suivre ses colis en ville comme en région. Produit fictif, créé pour la démonstration."
  ],
  "format": "ebook",
  "categorySlug": "commerce",
  "price": 2000,
  "rating": {
   "average": 4.4,
   "count": 7
  },
  "file": {
   "type": "PDF",
   "size": "5 Mo",
   "content": "56 pages"
  },
  "highlights": [
   "Choisir entre livreur et point relais",
   "Annoncer un délai réaliste",
   "Gérer un colis non remis"
  ],
  "outline": [
   "Préparer",
   "Confier",
   "Suivre",
   "Résoudre"
  ],
  "excerpt": "Un délai tenu vaut mieux qu’un délai court.",
  "cover": {
   "theme": "foret",
   "title": "Livrer sans stress"
  }
 },
 {
  "slug": "messages-clients",
  "publishedAt": "2026-11-22",
  "title": "60 réponses prêtes pour ses clients",
  "summary": "Des messages polis à copier pour les questions de tous les jours.",
  "description": [
   "Des messages polis à copier pour les questions de tous les jours. Produit fictif, créé pour la démonstration."
  ],
  "format": "modele",
  "categorySlug": "commerce",
  "price": 1500,
  "compareAt": 2500,
  "rating": {
   "average": 4.6,
   "count": 9
  },
  "file": {
   "type": "Word",
   "size": "1 Mo",
   "content": "60 messages"
  },
  "highlights": [
   "Demandes de prix",
   "Retards de livraison",
   "Réclamations"
  ],
  "outline": [
   "Accueillir",
   "Informer",
   "Rassurer",
   "Conclure"
  ],
  "excerpt": "Répondre vite, même pour dire qu’on répondra plus tard.",
  "cover": {
   "theme": "prune",
   "title": "60 réponses clients"
  }
 },
 {
  "slug": "debuter-sur-canva",
  "publishedAt": "2026-11-19",
  "title": "Débuter sur Canva",
  "summary": "Apprendre les bases de Canva pour créer ses propres visuels.",
  "description": [
   "Apprendre les bases de Canva pour créer ses propres visuels. Produit fictif, créé pour la démonstration."
  ],
  "format": "formation",
  "categorySlug": "creation",
  "price": 6000,
  "compareAt": 9000,
  "rating": {
   "average": 4.7,
   "count": 11
  },
  "file": {
   "type": "Vidéo MP4",
   "size": "620 Mo",
   "content": "9 leçons, 1 h 10"
  },
  "highlights": [
   "Choisir un format",
   "Aligner et espacer",
   "Exporter proprement"
  ],
  "outline": [
   "Découvrir",
   "Composer",
   "Décliner",
   "Exporter"
  ],
  "excerpt": "Deux polices suffisent, et souvent une seule.",
  "cover": {
   "theme": "citron",
   "title": "Débuter sur Canva"
  }
 },
 {
  "slug": "tarifs-et-marges",
  "publishedAt": "2026-11-16",
  "title": "Fixer ses tarifs et ses marges",
  "summary": "Calculer un prix qui couvre les achats, les frais et le temps passé.",
  "description": [
   "Calculer un prix qui couvre les achats, les frais et le temps passé. Produit fictif, créé pour la démonstration."
  ],
  "format": "ebook",
  "categorySlug": "gestion",
  "price": 3000,
  "rating": {
   "average": 4.9,
   "count": 6
  },
  "file": {
   "type": "PDF",
   "size": "4 Mo",
   "content": "72 pages"
  },
  "highlights": [
   "Lister tous ses coûts",
   "Calculer une marge",
   "Accorder une remise sans perdre"
  ],
  "outline": [
   "Les coûts",
   "La marge",
   "Le prix",
   "Les remises"
  ],
  "excerpt": "Un prix se calcule d’abord, il se compare ensuite.",
  "cover": {
   "theme": "nuit",
   "title": "Tarifs et marges"
  }
 },
 {
  "slug": "logos-simples",
  "publishedAt": "2026-11-13",
  "title": "20 logos simples à adapter",
  "summary": "Des bases de logos à modifier avec son nom et ses couleurs.",
  "description": [
   "Des bases de logos à modifier avec son nom et ses couleurs. Produit fictif, créé pour la démonstration."
  ],
  "format": "modele",
  "categorySlug": "creation",
  "price": 4500,
  "file": {
   "type": "Liens Canva",
   "size": "1 Mo",
   "content": "20 modèles"
  },
  "highlights": [
   "Versions claire et foncée",
   "Formats carré et horizontal",
   "Modifiables gratuitement"
  ],
  "outline": [
   "Lettres",
   "Symboles",
   "Badges"
  ],
  "excerpt": "Un bon logo reste lisible à la taille d’un ongle.",
  "cover": {
   "theme": "brique",
   "title": "20 logos simples"
  }
 },
 {
  "slug": "filmer-en-exterieur",
  "publishedAt": "2026-11-10",
  "title": "Filmer en extérieur",
  "summary": "Gérer le soleil, le vent et le bruit avec un simple téléphone.",
  "description": [
   "Gérer le soleil, le vent et le bruit avec un simple téléphone. Produit fictif, créé pour la démonstration."
  ],
  "format": "formation",
  "categorySlug": "creation",
  "price": 5500,
  "rating": {
   "average": 4.3,
   "count": 3
  },
  "file": {
   "type": "Vidéo MP4",
   "size": "540 Mo",
   "content": "7 leçons, 55 min"
  },
  "highlights": [
   "Se placer par rapport au soleil",
   "Réduire le bruit du vent",
   "Stabiliser son téléphone"
  ],
  "outline": [
   "La lumière",
   "Le son",
   "Les mouvements"
  ],
  "excerpt": "Tournez le dos au soleil, pas votre sujet.",
  "cover": {
   "theme": "ocean",
   "title": "Filmer dehors"
  }
 },
 {
  "slug": "carnet-de-stock",
  "publishedAt": "2026-11-07",
  "title": "Carnet de stock à imprimer",
  "summary": "Un carnet simple pour noter les entrées et les sorties à la main.",
  "description": [
   "Un carnet simple pour noter les entrées et les sorties à la main. Produit fictif, créé pour la démonstration."
  ],
  "format": "modele",
  "categorySlug": "gestion",
  "price": 1000,
  "file": {
   "type": "PDF",
   "size": "2 Mo",
   "content": "40 pages"
  },
  "highlights": [
   "Une page par produit",
   "Seuil de réapprovisionnement",
   "Format A5 ou A4"
  ],
  "outline": [
   "Mode d’emploi",
   "Fiches produit",
   "Inventaire"
  ],
  "excerpt": "Comptez le même jour chaque semaine.",
  "cover": {
   "theme": "foret",
   "title": "Carnet de stock"
  }
 },
 {
  "slug": "suivre-ses-clients",
  "publishedAt": "2026-11-04",
  "title": "Suivre ses clients dans un tableur",
  "summary": "Un fichier pour retrouver qui a acheté quoi, et quand le relancer.",
  "description": [
   "Un fichier pour retrouver qui a acheté quoi, et quand le relancer. Produit fictif, créé pour la démonstration."
  ],
  "format": "modele",
  "categorySlug": "commerce",
  "price": 2500,
  "compareAt": 4000,
  "rating": {
   "average": 4.1,
   "count": 5
  },
  "file": {
   "type": "Excel",
   "size": "1 Mo",
   "content": "3 feuilles"
  },
  "highlights": [
   "Historique des achats",
   "Rappels de relance",
   "Recherche par numéro"
  ],
  "outline": [
   "Mode d’emploi",
   "Clients",
   "Achats"
  ],
  "excerpt": "Notez une seule information utile par échange.",
  "cover": {
   "theme": "nuit",
   "title": "Suivi des clients"
  }
 },
 {
  "slug": "organiser-sa-semaine",
  "publishedAt": "2026-11-01",
  "title": "Organiser sa semaine quand on travaille seul",
  "summary": "Une méthode légère pour répartir production, vente et administratif.",
  "description": [
   "Une méthode légère pour répartir production, vente et administratif. Produit fictif, créé pour la démonstration."
  ],
  "format": "ebook",
  "categorySlug": "gestion",
  "price": 1800,
  "rating": {
   "average": 4.5,
   "count": 4
  },
  "file": {
   "type": "PDF",
   "size": "3 Mo",
   "content": "44 pages"
  },
  "highlights": [
   "Regrouper les tâches similaires",
   "Protéger deux demi-journées",
   "Faire un bilan court"
  ],
  "outline": [
   "Observer",
   "Répartir",
   "Tenir",
   "Ajuster"
  ],
  "excerpt": "Une semaine réussie commence par ce que l’on refuse.",
  "cover": {
   "theme": "citron",
   "title": "Organiser sa semaine"
  }
 },
 {
  "slug": "comptabilite-de-base",
  "publishedAt": "2026-10-28",
  "title": "Les bases de la comptabilité",
  "summary": "Comprendre recettes, dépenses et trésorerie sans jargon.",
  "description": [
   "Comprendre recettes, dépenses et trésorerie sans jargon. Produit fictif, créé pour la démonstration."
  ],
  "format": "formation",
  "categorySlug": "gestion",
  "price": 8000,
  "compareAt": 12000,
  "rating": {
   "average": 4.8,
   "count": 10
  },
  "file": {
   "type": "Vidéo MP4",
   "size": "780 Mo",
   "content": "11 leçons, 1 h 30"
  },
  "highlights": [
   "Séparer argent personnel et professionnel",
   "Classer ses justificatifs",
   "Lire sa trésorerie"
  ],
  "outline": [
   "Recettes",
   "Dépenses",
   "Trésorerie",
   "Bilan"
  ],
  "excerpt": "Votre solde bancaire n’est pas votre bénéfice.",
  "cover": {
   "theme": "prune",
   "title": "Bases de la compta"
  }
 },
 {
  "slug": "ecrire-ses-publications",
  "publishedAt": "2026-10-24",
  "title": "Écrire ses publications pour les réseaux",
  "summary": "Trouver des idées et rédiger des textes courts et clairs.",
  "description": [
   "Trouver des idées et rédiger des textes courts et clairs. Produit fictif, créé pour la démonstration."
  ],
  "format": "ebook",
  "categorySlug": "commerce",
  "price": 2200,
  "rating": {
   "average": 4,
   "count": 3
  },
  "file": {
   "type": "PDF",
   "size": "4 Mo",
   "content": "58 pages"
  },
  "highlights": [
   "Dix points de départ",
   "Une structure en trois phrases",
   "Un calendrier simple"
  ],
  "outline": [
   "Trouver",
   "Rédiger",
   "Relire",
   "Planifier"
  ],
  "excerpt": "Écrivez comme vous parlez à un client au comptoir.",
  "cover": {
   "theme": "brique",
   "title": "Écrire ses posts"
  }
 },
 {
  "slug": "retoucher-ses-photos",
  "publishedAt": "2026-10-20",
  "title": "Retoucher ses photos en cinq minutes",
  "summary": "Recadrer, éclaircir et nettoyer une photo sur son téléphone.",
  "description": [
   "Recadrer, éclaircir et nettoyer une photo sur son téléphone. Produit fictif, créé pour la démonstration."
  ],
  "format": "formation",
  "categorySlug": "creation",
  "price": 4000,
  "rating": {
   "average": 4.6,
   "count": 8
  },
  "file": {
   "type": "Vidéo MP4",
   "size": "390 Mo",
   "content": "6 leçons, 40 min"
  },
  "highlights": [
   "Recadrer droit",
   "Éclaircir sans brûler",
   "Garder des couleurs fidèles"
  ],
  "outline": [
   "Recadrer",
   "Éclaircir",
   "Nettoyer",
   "Exporter"
  ],
  "excerpt": "La meilleure retouche est celle qu’on ne remarque pas.",
  "cover": {
   "theme": "ocean",
   "title": "Photos en 5 minutes"
  }
 }
]$donnees$::jsonb) as t (p)
join public.categories c on c.slug = p ->> 'categorySlug'
on conflict (slug) do nothing;
