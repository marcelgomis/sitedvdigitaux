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

Les commandes sont gardées en mémoire et disparaissent quand le serveur redémarre, jusqu'à l'arrivée de Supabase en phase 3.

## Vérifier

| Commande                         | Vérifie                                     |
| -------------------------------- | ------------------------------------------- |
| `npm run lint`                   | Règles de code                              |
| `npm run format:check`           | Mise en forme                               |
| `npm run typecheck`              | Types TypeScript                            |
| `npm test`                       | Tests unitaires                             |
| `npm run build`, puis `test:e2e` | Parcours dans un navigateur (Edge en local) |

Les mêmes vérifications tournent dans GitHub Actions à chaque envoi.
