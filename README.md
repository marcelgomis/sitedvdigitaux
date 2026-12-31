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

## Paiement par WhatsApp

Avec `PAYMENT_PROVIDER=whatsapp` et `SELLER_WHATSAPP`, aucun prestataire n'est nécessaire :

1. Le client passe commande. Un bouton ouvre WhatsApp avec un message prêt : référence, produits et total.
2. Le vendeur répond, et reçoit l'argent sur son compte Wave ou Orange Money.
3. Il vérifie l'argent **dans son application**, jamais sur une capture d'écran, puis ouvre la commande dans l'administration et choisit « Confirmer et livrer ».
4. Le client voit ses fichiers sur la page de sa commande et reçoit son reçu par e-mail.

Une commande impayée expire après sept jours. Un paiement tardif peut encore être confirmé. Le site est construit avec ces textes : après un changement de `PAYMENT_PROVIDER`, il faut le reconstruire.

## Paiement PayDunya

Avec `PAYMENT_PROVIDER=paydunya`, le site utilise PayDunya. Les clés se trouvent dans le compte PayDunya Business, menu « Intégrez notre API ». Commencer par les clés de test et `PAYDUNYA_MODE=test` : aucun argent ne circule.

- PayDunya prévient le site à l'adresse `/api/paiement/notification`. Il faut donc une adresse publique, pas `localhost`. Le retour du client suffit pour essayer en local.
- `/api/taches/rapprochement` rattrape les paiements dont la notification s'est perdue et les reçus non envoyés. Vercel l'appelle chaque jour avec `CRON_SECRET`.
- Un remboursement se fait chez PayDunya, puis se note dans l'administration, ce qui ferme l'accès aux fichiers.

## Base de données

Sans les trois valeurs `SUPABASE_*`, le site utilise des produits de démonstration. Pour relier un projet Supabase **de développement** :

1. `npm run supabase -- login`
2. `npm run supabase -- link <référence du projet>`
3. `npm run supabase -- db push --remote --include-seed` crée les tables et ajoute les produits fictifs
4. Remplir `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` et `SUPABASE_SECRET_KEY` dans `.env.local`
5. `npm run test:supabase` vérifie que tout répond comme prévu

La base de développement actuelle a été créée depuis l'éditeur SQL, sans la CLI. Avant le prochain `db push`, faire les étapes 1 et 2, puis déclarer une seule fois les migrations déjà en place :

`npm run supabase -- migration repair --remote --status applied 20261226180000 20261226180100 20261226180200 20261227120000 20261228100000`

Ne jamais utiliser `--include-seed` sur la base de production : ces produits sont fictifs.

Après une modification des tables, ajouter un fichier dans `supabase/migrations`, refaire l'étape 3, puis lancer `npm run db:types`.

## Sauvegarde

L'offre gratuite de Supabase ne sauvegarde pas la base. Une fois le projet relié (étapes 1 et 2 ci-dessus) :

`npm run sauvegarde`

La copie est écrite dans `sauvegardes`, ignoré par Git. Elle contient les données des clients : la garder dans un endroit privé, et aussi en dehors de cet ordinateur. Elle ne contient pas les fichiers vendus ni les images : garder les originaux.

Pour restaurer, créer un projet Supabase neuf, le relier, puis :

1. `npm run supabase -- db push --remote`, sans `--include-seed`
2. `npm run supabase -- db query --remote --file sauvegardes/<fichier>.sql`
3. Mettre les nouvelles valeurs `SUPABASE_*`, puis renvoyer images et fichiers depuis l'administration

La restauration refuse une base qui contient déjà des données. Les tests de GitHub Actions sauvegardent, effacent et restaurent une vraie base à chaque envoi.

## Comptes et administration

Les comptes demandent Supabase. Le client choisit son mot de passe à l'inscription et il est connecté aussitôt.

Sans clé Resend, aucun e-mail ne part : chaque message est écrit dans le dossier `.emails`, ignoré par Git. Pour de vrais envois, remplir `RESEND_API_KEY` et `EMAIL_FROM` ; Resend demande un nom de domaine vérifié pour écrire à des clients.

Pour devenir administrateur, créer d'abord un compte sur le site, puis exécuter dans l'éditeur SQL de Supabase :

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'votre-adresse';
```

Les tests navigateur de l'administration utilisent `E2E_ADMIN_EMAIL` et `E2E_ADMIN_PASSWORD`, créés par `tests/e2e/creer-admin.mjs`. Ce compte ne doit jamais exister en production.

Les fichiers envoyés vont directement du navigateur à Supabase. L'offre gratuite limite chaque fichier à 50 Mo.

## Identité du vendeur

Les pages légales et la page de contact lisent les variables `SELLER_*` de `.env.example`. Le site refuse de démarrer en production sans nom, adresse, e-mail et téléphone. Ces valeurs sont affichées à tous les visiteurs.

Le site reste caché des moteurs de recherche tant que `SITE_INDEXABLE` ne vaut pas `true`.

## Mise en ligne

### Version d'essai

Sur Vercel, chaque branche autre que `main` reçoit sa propre adresse, réservée par défaut au propriétaire du compte. Pour l'ouvrir à un téléphone ou à PayDunya, ajouter cette seule adresse dans Settings, Deployment Protection, « Deployment Protection Exceptions ».

Variables, à cocher pour « Preview » seulement : les trois `SUPABASE_*` de la base de développement et `PAYMENT_PROVIDER=simulation`, puis PayDunya avec ses clés de test. Laisser `NEXT_PUBLIC_SITE_URL` vide. Vercel prend toujours la toute première construction d'un projet pour le vrai site, même depuis une autre branche : elle échoue, et la suivante donne l'adresse d'essai.

Pour essayer les e-mails sans nom de domaine, ajouter une clé Resend limitée à l'envoi dans `RESEND_API_KEY` et `EMAIL_FROM=ZENTROsn <onboarding@resend.dev>`, aussi pour « Preview » seulement. Resend n'écrit alors qu'à l'adresse de son propre compte : les autres visiteurs ne reçoivent rien.

### Vrai site

Le site refuse de se construire en production s'il manque une valeur importante : `main` reste donc en échec sur Vercel jusqu'à l'ouverture. C'est voulu.

1. Offre Vercel Pro : l'offre gratuite est réservée à un usage non commercial.
2. Un projet Supabase neuf, à Paris, séparé de celui de développement. Le relier, puis `npm run supabase -- db push --remote`, sans `--include-seed`.
3. Nom de domaine relié à Vercel, et vérifié chez Resend (SPF, DKIM, DMARC).
4. Variables « Production » : toutes celles de `.env.example`, avec `PAYMENT_PROVIDER=whatsapp`, ou `paydunya` et `PAYDUNYA_MODE=live`. Enregistrer les clés en type « Secret », et vérifier qu'aucune valeur d'essai n'est cochée pour « Production ».
5. Compte du vendeur créé sur le site, puis ajouté aux administrateurs. Jamais le compte de test.
6. Rayons, produits et fichiers ajoutés depuis l'administration.
7. Un achat réel à petit prix, vérifié jusqu'au compte marchand, puis remboursé.
8. `SITE_INDEXABLE=true`, puis envoi de `/sitemap.xml` à Google.

Supabase limite les connexions par adresse, et celle de Vercel est partagée par beaucoup de sites : le 31 décembre 2026, plus personne ne pouvait se connecter au site d'essai. Le site transmet donc l'adresse du visiteur, avec la clé secrète. **Sur chaque projet Supabase, activer « Enable IP address forwarding »** dans Authentication > Rate Limits. Sans ce réglage, l'adresse transmise est ignorée.

### Revenir en arrière

1. **Le site a un défaut après une mise en ligne :** dans Vercel, ouvrir le projet, puis « Instant Rollback » sur la version précédente. Aucune donnée n'est touchée, mais les variables modifiées depuis ne changent pas.
2. **Il faut arrêter les ventes :** retirer les produits de la vente dans l'administration. Les clients gardent leurs achats.
3. **La base est abîmée :** suivre « Sauvegarde ». Faire une sauvegarde avant chaque modification des tables.

## Vérifier

| Commande                         | Vérifie                                     |
| -------------------------------- | ------------------------------------------- |
| `npm run lint`                   | Règles de code                              |
| `npm run format:check`           | Mise en forme                               |
| `npm run typecheck`              | Types TypeScript                            |
| `npm test`                       | Tests unitaires et règles d'accès à la base |
| `npm run test:supabase`          | Lecture et écriture sur un vrai Supabase    |
| `npm run build`, puis `test:e2e` | Parcours dans un navigateur (Edge en local) |

Les tests navigateur démarrent aussi le site avec le vrai code PayDunya, relié à un faux serveur PayDunya (`tests/e2e/paydunya`).

Les mêmes vérifications tournent dans GitHub Actions à chaque envoi.
