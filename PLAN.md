# Plan d'implémentation : boutique de produits digitaux

Version 1.5, 27 décembre 2026. Boutique nommée ZENTROsn, Next.js 16. Phases 0 à 3 faites. Prochaine étape : phase 4, authentification.

## 1. Ce qu'on construit

Une boutique en ligne en français, pensée d'abord pour le téléphone, où un client trouve un e-book, une formation ou un fichier, le paie en FCFA avec Wave ou Orange Money, et le télécharge tout de suite.

**Le parcours qui doit marcher à tous les coups :**
produit → panier → paiement → confirmation vérifiée → téléchargement → fichier retrouvable plus tard.

### Dans la version 1

| Côté client | Côté propriétaire |
|---|---|
| Accueil, catalogue, recherche, filtres, tri, pagination | Ajouter, modifier, publier, retirer un produit |
| Fiche produit : galerie, extrait, avis vérifiés | Envoyer les images et les fichiers vendus |
| Favoris et panier, conservés sur l'appareil | Voir les commandes et les paiements |
| Achat avec un compte gratuit, obligatoire | Renvoyer un accès, révoquer un accès |
| Téléchargement sécurisé, « Mes achats », suivi de commande | Modérer les avis |
| Compte : inscription, connexion, mot de passe oublié | Chiffre du jour, ventes par produit |
| Pages légales, aide, contact | |

### Hors version 1

Marketplace avec plusieurs vendeurs, codes promo, affiliation, abonnements, lecteur vidéo intégré, multi-devise, application mobile. Le schéma de données n'empêche aucun de ces ajouts.

## 2. Décisions à valider

Le plan est écrit avec l'option recommandée. Changer une réponse modifie les phases indiquées.

| # | Décision | Recommandation | Impact si tu changes |
|---|---|---|---|
| D1 | Version de Next.js | **Validé : 16.5.3 au lieu de 14** (détail ci-dessous) | Phase 0 |
| D2 | Un vendeur ou plusieurs | **Un seul : toi** | Phases 3 à 5 : inscription vendeur, vérification d'identité, commissions, reversements |
| D3 | Prestataire de paiement | **PayDunya** (Wave + Orange Money + carte), à confirmer après lecture de sa doc officielle | Phase 5, un seul fichier adaptateur |
| D4 | Achat sans compte | **Non** : compte obligatoire, choisi par le vendeur le 30 décembre 2026. L'inscription ramène à la commande. Le reçu garde son lien d'accès sécurisé | Phases 4 et 5 |
| D5 | Nom, logo, domaine | Nom : ZENTROsn. Logo dans `marque/`. Domaine à fournir | Phases 1, 6 et 8 |

### D1 : pourquoi je déconseille Next.js 14

J'ai lancé `npm audit` sur les deux versions le 26 décembre 2026 :

| | `next@14.2.35` (dernière 14) | `next@16.5.3` |
|---|---|---|
| Statut officiel | Non supportée | Active LTS |
| Avis de sécurité ouverts | 26 sur Next.js, dont 3 critiques | 0 |

Les trois avis critiques sont des exécutions de code à distance sans authentification : [images SVG](https://github.com/advisories/GHSA-2464-fhr4-w9xw), [images AVIF](https://github.com/advisories/GHSA-2xp9-vwfh-vxw4) et [serveurs sous Windows](https://github.com/advisories/GHSA-p293-qw3h-jr36). Les correctifs listés existent en 15 et 16, aucun en 14.

Nuance honnête : les avis ne disent pas si un site hébergé sur Vercel est exposé, et les failles d'images se contournent en mettant à jour `sharp`. Mais d'autres avis de niveau élevé (déni de service sur les Server Actions) concernent directement un site comme celui-ci. Pour un site qui encaisse de l'argent, partir sur une version non supportée est un mauvais choix.

**Ce que ça change pour toi : rien de visible.** Même App Router, mêmes pages, même Tailwind, même Vercel. Si tu imposes la 14, le plan reste valable avec `middleware.ts` au lieu de `proxy.ts`, `params` synchrones, React 18, et le risque ci-dessus.

## 3. À préparer de ton côté

Ces éléments dépendent de tiers. **Commence par le compte de paiement**, c'est le délai que personne ne contrôle.

| Élément | Nécessaire pour | Remarque |
|---|---|---|
| Compte marchand PayDunya | Phase 5 (test), phase 8 (réel) | Demander par écrit : frais Wave et Orange Money, documents, délai de reversement, remboursements |
| Nom de domaine | Phase 5 (e-mails) | Indispensable pour que les e-mails n'arrivent pas en spam |
| Compte GitHub et dépôt privé vide | Phase 0 | |
| Compte Supabase, 2 projets (dev et prod) | Phase 3 | Le gratuit met en pause un projet peu actif pendant 7 jours : offre payante pour la prod |
| Compte Vercel | Phase 5 | L'offre Hobby interdit l'usage commercial : **offre Pro obligatoire** pour vendre |
| Compte e-mail (Resend) | Phase 4 | L'e-mail intégré de Supabase est limité à 2 messages par heure et n'écrit qu'aux membres de ton équipe |
| Produits réels : fichiers, couvertures, textes, prix | Phase 6 | Il faut avoir les droits de revente sur chaque fichier |
| Identité légale, contact, politique de remboursement | Phase 6 | |

Tu crées ces comptes et saisis les clés secrètes toi-même. Je te donne à chaque fois l'endroit exact.

## 4. Choix techniques

| Besoin | Choix | Raison |
|---|---|---|
| Framework | Next.js 16 App Router, TypeScript strict | Pages rendues côté serveur, rapides en 3G/4G |
| Style | Tailwind CSS 4, composants maison, Radix pour menu, dialogues et listes | Accessibilité clavier sans imposer un style |
| Icônes, police | Lucide, Inter via `next/font` | Très proches des captures |
| Base, auth, fichiers | Supabase (Postgres, Auth, Storage) | Ta demande |
| Validation | Zod, partagée client et serveur | Une seule règle par donnée |
| État client | Zustand avec persistance locale | Panier et favoris seulement |
| E-mails | Resend, modèles en HTML simple | Reçu, lien d'accès, e-mails d'authentification |
| Tests | Vitest, PGlite, Playwright, axe | Voir section 11 |
| Erreurs | Sentry, données personnelles masquées | Savoir qu'un paiement échoue avant le client |

**Principe central :** le navigateur ne décide jamais d'un prix, d'un paiement ou d'un droit d'accès. Il affiche et il demande, le serveur vérifie.

### Contraintes de ta machine

Node 26, npm et Git sont installés. Docker, GitHub CLI, Supabase CLI et Vercel CLI sont absents. Conséquences :

- Supabase en local demande Docker. Les migrations et les règles d'accès se testent donc ici avec **PGlite**, un Postgres embarqué, et le Supabase complet dans **GitHub Actions**, qui fournit Docker. Le site utilise le **projet Supabase de dev** hébergé.
- Les CLI s'utilisent avec `npx`, sans installation globale.
- Node 26 est fixé dans le projet : c'est la version par défaut de Vercel et celle de ta machine.

## 5. Design tiré des captures

### Couleurs mesurées

| Rôle | Mesure | Valeur du projet |
|---|---|---|
| Fond de page, cartes | `#F5F5F5` | `#F5F5F5` |
| Panneau principal | `#FFFFFF` | `#FFFFFF` |
| Action principale | `#C3410D` | `#C2410C` (contraste avec blanc : 5,2) |
| Badge « Digital » | `#089B6E` | **`#047857`**, assombri : l'original n'a que 3,5 de contraste, sous le minimum de 4,5 |
| Badge promo | `#F43F62` | **`#E11D48`**, assombri pour la même raison (3,7) |
| Violet « Rayon digital » | fond `#F2E9FE` | fond `#F3E8FF`, texte `#7E22CE` |

### Règles de forme

- Un grand panneau blanc arrondi posé sur un fond gris clair ; cartes grises à l'intérieur du panneau blanc, et inversement.
- Rayons : environ 28 px pour les panneaux, 24 px pour les cartes, 16 px pour les images, pilule pour boutons, champs et filtres.
- Presque aucune ombre, réservée aux boutons ronds flottants.
- Prix en gras très visible, rouge s'il y a une promo, ancien prix barré à côté. Le texte rouge utilise `#BE123C`, plus foncé que le badge, pour rester lisible sur fond gris.
- Zones tactiles d'au moins 44 px.

### Correspondance captures → composants

| Capture | Composants | Pages |
|---|---|---|
| Rayon digital | `SiteHeader`, `SearchBar`, `CategoryHero`, `FilterButton`, `SortSelect`, `FormatChips` | `/produits`, `/categories/[slug]` |
| Grille de produits | `ProductCard`, `DiscountBadge`, `Price`, `Rating`, `FavoriteButton` | Catalogue, favoris, accueil |
| Bas de liste | `Pagination`, `MobileTabBar` | Toutes les listes |
| Fiche produit | `Breadcrumb`, `ProductGallery`, `PurchaseCard`, `StickyBuyBar` | `/produits/[slug]` |
| Menu latéral | `NavDrawer`, `CartBadge` | Partout |

Les pages sans capture (panier, paiement, compte, admin, connexion) réutilisent ces mêmes composants.

### Ce qu'on améliore

1. Le bouton favori masque les titres des couvertures : on le réduit et on réserve sa place.
2. La galerie de la fiche est rognée et décalée à droite : format fixe, image entière, points de navigation.
3. Deux barres de recherche se superposent sur le catalogue : une seule.
4. Le texte « Rechercher un e-book, une formatio… » est coupé : texte plus court.
5. « Boutiques » et « Devenir vendeur » disparaissent, puisqu'il y a un seul vendeur. Barre du bas : Accueil, Explorer, Panier, Favoris, Compte.
6. Les captures ne montrent que le mobile. Je conçois la version ordinateur : navigation en haut, filtres dans une colonne, grille de 3 à 4 produits, carte d'achat fixe à droite.

On reprend le **style**, jamais le logo, le nom, les textes ni les couvertures de bcommercy. Aucun faux avis, faux compteur de ventes ni faux prix barré.

## 6. Pages et routes

| Route | Contenu | Accès |
|---|---|---|
| `/` | Landing page | Public |
| `/produits` | Catalogue ; recherche, filtres, tri et page dans l'URL | Public |
| `/produits/[slug]` | Fiche produit | Public |
| `/categories/[slug]` | Rayon | Public |
| `/favoris`, `/panier` | Données de l'appareil | Public |
| `/commande` | E-mail, téléphone, récapitulatif, paiement | Public |
| `/commande/retour` | État réel du paiement après retour du prestataire | Jeton de commande |
| `/commande/acces/[token]` | Lien reçu par e-mail, ouvre les téléchargements | Jeton de commande |
| `/suivi` | Renvoi du lien d'accès par e-mail | Public, limité |
| `/connexion`, `/inscription`, `/mot-de-passe-oublie`, `/nouveau-mot-de-passe` | Authentification | Public |
| `/auth/confirm` | Validation des liens e-mail | Public |
| `/compte`, `/compte/achats`, `/compte/parametres` | Espace client | Connecté |
| `/admin`, `/admin/produits`, `/admin/commandes`, `/admin/avis` | Gestion | Admin |
| `/cgv`, `/confidentialite`, `/mentions-legales`, `/remboursement`, `/aide`, `/contact` | Informations | Public |
| `/api/webhooks/paydunya` | Notification de paiement | Prestataire |
| `/api/telechargement/[id]` | Lien de fichier temporaire | Propriétaire |
| `/api/cron/rapprochement` | Paiements restés en attente | Secret cron |

Chaque page a ses états : chargement, vide, erreur et introuvable. `sitemap.xml`, `robots.txt`, images de partage (WhatsApp, Facebook) et données structurées `Product` sont inclus.

## 7. Organisation du code

```
src/
  app/
    (boutique)/        accueil, produits, panier, commande, favoris
    (auth)/            connexion, inscription, mot de passe
    compte/  admin/    zones protégées
    api/               webhooks, telechargement, cron
  components/
    ui/                bouton, champ, badge, tiroir
    produit/  panier/  mise-en-page/
  lib/
    data/              contrat d'accès aux données + version locale + version Supabase
    paiement/          contrat + adaptateur PayDunya + faux prestataire de test
    commandes/         création, validation, livraison
    supabase/          clients navigateur, serveur, admin (server-only)
    securite/  validation/  format/
  proxy.ts
supabase/  migrations/  tests/  seed.sql
tests/     unit/  e2e/
```

Deux contrats évitent de réécrire l'application en route :

- **`lib/data`** : les pages appellent `listProducts()` ou `getProduct()`. En phase 2 les données sont locales, en phase 3 elles viennent de Supabase. Les pages ne changent pas, et les mêmes tests vérifient les deux versions.
- **`lib/paiement`** : `createCheckout()`, `verifyPayment()`, `parseWebhook()`. Changer de prestataire revient à écrire un adaptateur.

## 8. Base de données

Montants en **entiers FCFA** (pas de décimales). Clés `uuid`, dates en UTC.

| Table | Rôle | Points clés |
|---|---|---|
| `profiles` | Nom, téléphone | Créée à l'inscription |
| `admins` | Liste des administrateurs | Table séparée, non modifiable par l'application |
| `categories` | Rayons | `slug` unique |
| `products` | Catalogue | Prix, ancien prix (`> prix`), format, statut brouillon/publié/archivé, index de recherche en français |
| `product_images` | Galerie | Ordre, texte alternatif |
| `product_files` | Fichiers vendus | **Jamais lisible publiquement**, versionnée |
| `orders` | Commandes | E-mail, `user_id` facultatif, total, statut, empreinte du jeton d'accès |
| `order_items` | Lignes | Titre et prix **copiés** au moment de l'achat |
| `payments` | Tentatives de paiement | Couple prestataire + référence unique |
| `payment_events` | Journal des changements d'état | Une notification répétée ne compte qu'une fois |
| `access_links` | Liens d'accès envoyés par e-mail | Empreinte seule, valables 90 jours |
| `downloads` | Historique des téléchargements | Quota et détection d'abus |
| `reviews` | Avis | Achat requis, un par client et par produit, modération |
| `favorites` | Favoris des clients connectés | Fusionnés à la connexion |
| `rate_limits` | Limitation des abus | Accès serveur uniquement |

Chaque table est créée avec le code qui l'utilise. Phase 3 : `admins`, `categories`, `products`, `product_files`, `orders`, `order_items`, `payments`. Phase 4 : `profiles`, `favorites`, `rate_limits`. Phase 5 : `payment_events`, `access_links`, `downloads`, `reviews`. Phase 6 : `product_images`.

**Droit de télécharger :** il n'a pas de table à lui. Il découle du statut `payee` de la commande : les deux ne peuvent pas se contredire, et un remboursement ferme l'accès aussitôt.

**Statuts d'une commande :** `en_attente` → `payee`, `echouee`, `expiree`, `a_verifier` (montant incohérent) ; puis `remboursee`. Un paiement confirmé après expiration est quand même livré.

### Règles d'accès (RLS), activées sur toutes les tables

| Donnée | Visiteur | Client connecté | Admin |
|---|---|---|---|
| Produits publiés, avis approuvés | Lecture | Lecture | Tout |
| Ses commandes, ses droits | Non | Lecture des siennes | Lecture |
| Ses favoris, son profil | Non | Lecture et écriture des siens | Non |
| Fichiers, paiements, journaux | Non | Non | Lecture |
| Écriture commandes et paiements | Non | Non | Serveur uniquement |

Stockage : un espace **public** pour les couvertures, un espace **privé** pour les fichiers vendus.

## 9. Paiement et livraison

C'est la partie la plus sensible, et elle n'était pas dans ta liste d'étapes : je l'ajoute en phase 5.

```
1. Le client valide son panier
2. Serveur : relit les prix en base, crée la commande « en_attente » et la facture PayDunya
3. Le client paie avec Wave ou Orange Money sur la page PayDunya
4a. PayDunya notifie le webhook  ┐
4b. Le client revient sur le site ├─ même fonction : verifyOrder()
4c. Tâche de rapprochement        ┘
5. Serveur : interroge PayDunya directement, compare référence, montant, devise et mode
6. Une transaction unique en base : commande payée et journal écrit
7. E-mail avec reçu et lien, page de téléchargement affichée
```

**Règles non négociables**

- **La notification ne prouve rien à elle seule.** PayDunya authentifie ses notifications par une empreinte fixe de la clé principale, qui ne protège pas le contenu du message. On s'en sert comme signal, puis on interroge PayDunya.
- La page de retour n'affiche jamais « payé » sans cette vérification.
- L'étape 6 verrouille la commande : deux notifications simultanées livrent une seule fois.
- Montant différent : statut `a_verifier`, aucune livraison, alerte.
- L'e-mail part après l'enregistrement. S'il échoue, le client garde son accès et l'envoi est retenté.
- Le faux prestataire de test refuse de démarrer en production.

**Téléchargement.** `/api/telechargement/[id]` vérifie le droit (compte ou jeton de commande), le quota, enregistre la demande, puis redirige vers une URL signée de courte durée. Le jeton de commande est aléatoire (256 bits) et seule son empreinte est stockée.

**Remboursement.** Manuel en version 1 : tu rembourses chez le prestataire, tu marques la commande, l'accès est révoqué.

### Prestataires étudiés

| | Wave + Orange Money | Environnement de test | Fiabilité de mes informations |
|---|---|---|---|
| **PayDunya** | Oui, et carte | Oui | Doc officielle lue en phase 5 |
| Wave direct | Wave seul | Aucun mentionné | Doc officielle lue ; notifications bien signées, remboursement par API |
| PayTech | À confirmer | À confirmer | **Doc officielle inaccessible (502)** |

D'après la doc officielle : les statuts sont `pending`, `completed`, `cancelled` et `failed`, une facture en attente est annulée après 24 h, et le remboursement est manuel. Reste à demander à PayDunya : le montant minimum et les frais.

**Rapprochement :** `vercel.json` le lance une fois par jour, le maximum de l'offre Vercel gratuite. À rapprocher en phase 8, par exemple toutes les 15 minutes.

## 10. Sécurité

| Risque | Protection |
|---|---|
| Prix modifié dans le navigateur | Prix relu en base, montant vérifié après paiement |
| Accès aux données d'un autre client | RLS sur toutes les tables, plus vérification dans chaque action serveur |
| Protection limitée au middleware | `proxy.ts` ne sert qu'à rafraîchir la session et rediriger ; **chaque page et chaque action revérifie** avec `getUser()`, jamais `getSession()` |
| Client qui se déclare admin | Table `admins` séparée, vérifiée côté serveur et par RLS |
| Fuite de la clé secrète Supabase | Module `server-only`, recherche de secrets en CI, clés différentes en dev et en prod |
| Session servie à un autre client par le cache | Aucune page personnalisée en cache ; le catalogue public ne lit pas les cookies |
| Attaque de mots de passe, spam de commandes | Limitation par IP et par e-mail ; CAPTCHA à décider en phase 7, selon les abus possibles |
| Compte préparé avec l'e-mail d'un autre | Le mot de passe se choisit après avoir ouvert le lien reçu par e-mail |
| Découverte des e-mails inscrits | Mêmes réponses que le compte existe ou non |
| Redirection piégée après connexion | Seuls les chemins internes sont acceptés |
| Fichier dangereux envoyé par l'admin | Types et tailles autorisés, pas de SVG |
| Injection de script | Pas de HTML brut, en-têtes CSP, HSTS, anti-iframe |
| Fichier partagé après achat | Lien court, quota, journal. Aucun système n'empêche totalement la copie |

**Données personnelles.** On collecte le minimum : e-mail, téléphone, achats. La loi sénégalaise 2008-12 et la déclaration à la CDP sont à vérifier avec un professionnel ; mes textes légaux seront des brouillons.

## 11. Tests

| Niveau | Ce qui est vérifié | Quand |
|---|---|---|
| Types, lint, build | Le code compile proprement | Chaque commit poussé |
| Unitaires (Vitest) | Prix, remises, totaux, validation, états de commande | Chaque commit poussé |
| Contrat | Données locales et Supabase renvoient la même chose | Dès la phase 3 |
| Base (PGlite) | Chaque règle RLS, avec visiteur, client A, client B et admin | Chaque commit poussé |
| Paiement | Notification en double, simultanée, fausse, en retard, mauvais montant, prestataire en panne | Dès la phase 5 |
| Bout en bout (Playwright) | Parcours complets, mobile 390 px et ordinateur | Chaque pull request |
| Accessibilité (axe) | Pages principales | Chaque pull request |
| Performance (Lighthouse) | Mobile : LCP < 2,5 s, CLS < 0,1 | Phases 6 et 8 |

Les suites indépendantes tournent en parallèle dans GitHub Actions. Une fusion est bloquée si l'une échoue.

## 12. Phases

Chaque phase se termine par une vérification dans le navigateur, un commit et ton accord avant la suivante.

### Phase 0 : fondations
- [x] Projet Next.js, TypeScript strict, Tailwind, ESLint, Prettier
- [x] Couleurs, rayons et police de la section 5
- [x] Vitest, Playwright, GitHub Actions, `.env.example`, variables validées au démarrage
- [x] Dépôt GitHub privé, premier push

**Terminé quand :** le build et la CI sont verts, aucun secret dans Git.

### Phase 1 : interface d'après les captures
- [x] Composants de base, en-tête, tiroir, barre du bas, pied de page
- [x] Catalogue, fiche produit, panier, paiement, favoris
- [x] Connexion, compte et admin (visuel seulement)
- [x] Version ordinateur, états vides, chargements et erreurs

**Terminé quand :** toutes les pages sont comparées aux captures en 360, 390, 768 et 1280 px, sans débordement, utilisables au clavier.

### Phase 2 : interactions avec données locales
- [x] Une vingtaine de produits de démonstration, clairement marqués comme tels
- [x] Recherche, filtres, tri et pagination dans l'URL
- [x] Panier et favoris conservés après rechargement
- [x] Parcours d'achat complet avec le faux prestataire

**Terminé quand :** un test bout en bout va du catalogue au téléchargement simulé, et aucun lien n'est mort.

### Phase 3 : base de données
- [x] Migrations, index, contraintes, règles RLS, espaces de stockage
- [x] Version Supabase de `lib/data`, recherche en français tolérante aux accents
- [x] Données de départ, types TypeScript écrits à la main et comparés à la vraie base dans la CI
- [x] Tests RLS et tests de contrat

**Terminé quand :** le site fonctionne à l'identique sur Supabase, et un visiteur ne peut lire ni commande ni fichier.

### Phase 4 : authentification
- [x] Inscription, confirmation, connexion, déconnexion, mot de passe oublié
- [x] E-mails en français, prêts pour Resend
- [ ] Envoi réel avec Resend : essai réussi vers l'adresse du vendeur le 30 décembre 2026, depuis le site d'essai ; l'envoi aux clients attend le nom de domaine
- [x] `proxy.ts` et vérification dans chaque page protégée
- [x] Rôle admin, fusion des favoris, rattachement des achats invités (retiré le 31 décembre 2026 : le compte est obligatoire, et l'inscription connecte aussitôt, sans attendre l'e-mail)

**Terminé quand :** les tests prouvent que client A ne voit rien de client B, et qu'un client n'entre pas dans l'admin.

### Phase 5 : paiement, livraison, administration
- [x] Lecture de la doc officielle, adaptateur PayDunya, testé avec de fausses réponses
- [x] Paiement convenu sur WhatsApp et confirmé par l'administrateur : choix du vendeur pour l'ouverture, car PayDunya a fermé ses inscriptions (constaté le 30 décembre 2026). Commande, confirmation et téléchargement essayés par le vendeur sur le site d’essai, dans Chrome sur ordinateur
- [ ] Achat dans l'environnement de test PayDunya : attend tes clés de test
- [ ] Déploiement Vercel de prévisualisation : le webhook exige une adresse publique
- [x] Commande, webhook, retour, rapprochement, livraison unique
- [x] Téléchargement sécurisé, e-mail de reçu, `/suivi`
- [x] Admin : produits, envoi direct des fichiers vers Supabase, commandes, avis

**Terminé quand :** un achat de bout en bout réussit dans l'environnement de test PayDunya et tous les cas de panne de la section 11 passent.

### Phase 6 : landing page et contenus
- [x] Promesse, produits vedettes, catégories, étapes d'achat, garanties, questions fréquentes
- [x] Pages légales, aide, contact
- [x] Référencement, images de partage
- [x] Rayons : création, ordre et suppression dans l'administration
- [ ] Vrais produits et vrais rayons : 3 rayons et 10 e-books en vente sur le site d'essai le 31 décembre 2026 ; à ressaisir sur le vrai site, après relecture des guides de santé par un professionnel
- [ ] Identité du vendeur : variables `SELLER_*` enregistrées dans Vercel le 31 décembre 2026 ; reste la relecture des textes légaux par un juriste

**Terminé quand :** objectifs Lighthouse atteints, aucun texte provisoire, aucune affirmation inventée.

### Phase 7 : revue de bout en bout
- [x] Revue de code et revue de sécurité
- [ ] Tous les parcours sur vrai téléphone, iPhone et Android, connexion lente (sur le site d'essai, commande et ouverture de WhatsApp réussies sur iPhone, essai fait aussi sur Android le 30 décembre 2026, inscription obligatoire réussie sur iPhone le 31 décembre 2026 ; reste la connexion lente)
- [x] Coupure réseau, double clic, retour arrière, session expirée, paiement abandonné : testés dans un navigateur, avec le vrai code PayDunya relié à un faux serveur
- [x] Audit des dépendances
- [x] Sauvegarde et restauration testées sur une base d'essai
- [x] Première sauvegarde de la base de développement, le 30 décembre 2026, puis restaurée sur une base locale : 909 lignes identiques

Défauts trouvés et corrigés :

- une coupure de réseau remplaçait le formulaire par la page d'erreur et effaçait la saisie ;
- après une déconnexion, la dernière commande restait ouverte sur l'appareil ;
- des paiements impossibles à vérifier pouvaient bloquer le rattrapage des autres, et cette tâche pouvait dépasser sa durée permise ;
- un appareil bloqué pouvait continuer à épuiser les essais d'une adresse e-mail ;
- un caractère invisible dans la recherche affichait une erreur ;
- la politique de contenu du navigateur ne limitait pas l'origine des scripts.

**Terminé quand :** aucun défaut bloquant ou important ouvert.

### Phase 8 : mise en production
- [x] Projet prêt pour Vercel : région de Paris, adresse d'essai par branche, procédure écrite dans le README
- [ ] Offre Vercel Pro avant d'ouvrir : l'offre gratuite interdit l'usage commercial
- [ ] Supabase prod, migrations, variables Vercel, domaine, SPF/DKIM/DMARC
- [ ] Sauvegardes régulières : `npm run sauvegarde` chaque semaine, ou offre payante de Supabase
- [x] Limites de connexion de Supabase vérifiées : 150 connexions et 30 liens par 5 minutes pour toute la boutique, assez pour ouvrir
- [ ] Clés de paiement réelles, saisies par toi
- [ ] `SITE_INDEXABLE=true` le jour de l'ouverture, puis envoi du plan du site à Google
- [ ] Déclaration des données personnelles à la CDP
- [x] Alertes par e-mail : page en panne et paiement `a_verifier` (demande `ALERT_EMAIL` et Resend)
- [ ] **Un achat réel à petit montant, effectué par toi**, puis remboursé
- [x] Procédure de retour arrière écrite
- [ ] Nouveau passage de tests sur le site en ligne

**Terminé quand :** l'argent est arrivé sur ton compte marchand, le fichier est téléchargé et l'e-mail reçu.

## 13. Risques principaux

| Risque | Réponse |
|---|---|
| Compte marchand long à valider | Démarrer maintenant ; tout le reste avance avec le mode test |
| PayDunya répond autrement que sa doc | Adaptateur isolé ; achat dans leur environnement de test avant l'ouverture |
| Gros fichiers vidéo | Vérifier les limites de taille et de bande passante Supabase avant de vendre des formations vidéo |
| E-mail mal saisi par un client | Double affichage avant paiement, accès immédiat sur l'appareil ; la correction par l'admin reste à ajouter |
| Client qui paie puis ferme la page | Webhook et rapprochement livrent sans son retour |

## 14. Sources

- [Politique de support Next.js](https://nextjs.org/support-policy) et [documentation `proxy`](https://nextjs.org/docs/app/api-reference/file-conventions/proxy)
- [Supabase côté serveur](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs), [clés d'API](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys), [envoi d'e-mails](https://supabase.com/docs/guides/auth/auth-smtp), [mise en pause](https://supabase.com/docs/guides/platform/free-project-pausing)
- [Règles d'usage Vercel](https://vercel.com/docs/limits/fair-use-guidelines)
- [Wave Checkout](https://docs.wave.com/checkout) et [webhooks Wave](https://docs.wave.com/webhook)
- PayDunya : [documentation officielle de l'API HTTP](https://developers.paydunya.com/doc/FR/http_json)
