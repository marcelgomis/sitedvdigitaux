# ZENTROsn

Boutique de produits digitaux en français, avec paiement Wave et Orange Money. Next.js 16, Supabase, Tailwind CSS.

Le plan complet et l'avancement sont dans [PLAN.md](PLAN.md).

## Démarrer

Node 26 est nécessaire.

1. `npm install`
2. Copier `.env.example` en `.env.local`
3. `npm run dev`, puis ouvrir http://localhost:3000

## Tester un achat

Le paiement est simulé : aucun argent ne circule. Après « Payer », une page propose d'accepter, de refuser ou de laisser le paiement en attente.

La simulation est active avec `npm run dev`. Avec `npm start`, elle demande `PAYMENT_PROVIDER=simulation`. Elle est refusée en production.

Sans Supabase configuré, les commandes sont gardées en mémoire et disparaissent quand le serveur redémarre.

## Base de données

Sans les trois valeurs `SUPABASE_*`, le site utilise des produits de démonstration. Pour relier un projet Supabase **de développement** :

1. `npm run supabase -- login`
2. `npm run supabase -- link <référence du projet>`
3. `npm run supabase -- db push --remote --include-seed` crée les tables et ajoute les produits fictifs
4. Remplir `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` et `SUPABASE_SECRET_KEY` dans `.env.local`
5. `npm run test:supabase` vérifie que tout répond comme prévu

La base de développement actuelle a été créée depuis l'éditeur SQL, sans la CLI. Avant le prochain `db push`, faire les étapes 1 et 2, puis déclarer une seule fois les migrations déjà en place :

`npm run supabase -- migration repair --remote --status applied 20261226180000 20261226180100 20261226180200`

Ne jamais utiliser `--include-seed` sur la base de production : ces produits sont fictifs.

Après une modification des tables, ajouter un fichier dans `supabase/migrations`, refaire l'étape 3, puis lancer `npm run db:types`.

## Vérifier

| Commande                         | Vérifie                                     |
| -------------------------------- | ------------------------------------------- |
| `npm run lint`                   | Règles de code                              |
| `npm run format:check`           | Mise en forme                               |
| `npm run typecheck`              | Types TypeScript                            |
| `npm test`                       | Tests unitaires et règles d'accès à la base |
| `npm run test:supabase`          | Lecture et écriture sur un vrai Supabase    |
| `npm run build`, puis `test:e2e` | Parcours dans un navigateur (Edge en local) |

Les mêmes vérifications tournent dans GitHub Actions à chaque envoi.
