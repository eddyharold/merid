# Merid

**Situer chaque pays sur les grands indicateurs du développement.**

Merid est un site open source (MIT), gratuit et multilingue (français et anglais). Pour chaque pays, il montre où il se place parmi les autres, comment il évolue et à qui il ressemble. Chaque semaine, il publie des « actualités des données » : qui progresse, qui recule, quelles valeurs ont été révisées.

## Ce que l'on y trouve

- **Une fiche par pays** : valeur la plus récente de chaque indicateur, rang mondial et régional, tendance sur 1, 5 et 10 ans, comparaison avec les voisins et les pays semblables.
- **Des classements** par indicateur, avec le sens favorable pris en compte (moins de mortalité infantile est une bonne nouvelle).
- **Des comparaisons** entre pays, des regroupements par région et par thème, et une liste personnelle de pays suivis.
- **Des actualités des données** chaque semaine, détectées automatiquement en comparant au dernier run publié.
- **Un quiz** pour tester ses repères.
- **Une page Méthode** qui explique les sources, les calculs et leurs limites.

Les indicateurs couvrent la population, le revenu, l'emploi, la santé, l'éducation, le numérique, l'énergie, l'environnement et la monnaie. Ils viennent de la Banque mondiale (API Data360), du FMI (World Economic Outlook) et de l'Organisation mondiale de la santé.

## Principes

- **Les mêmes règles pour tous les pays.** Aucun pays n'est codé en dur : rangs, tendances et groupes de comparaison sont calculés partout de la même façon.
- **Pas d'IA générative pour les textes.** Les actualités sont stockées en valeurs et mises en forme par des modèles ICU traduits, donc vérifiables et retraduisibles.
- **Mieux vaut ne rien publier qu'une publication fausse.** Le pipeline échoue bruyamment, et chaque run est relu par le mainteneur avant publication.
- **Un site rapide et statique.** Le site ne lit jamais la base de données en production : il lit un instantané JSON versionné.

## Comment ça marche

Chaque lundi, le pipeline collecte les données, les nettoie, calcule les rangs et les tendances, détecte les actualités et exporte un instantané JSON. Une pull request relue par le mainteneur publie le run, puis le site est redéployé.

```text
Data360, FMI, OMS  →  Postgres  →  calculs et actualités  →  instantané JSON  →  site Next.js
```

Stack : TypeScript, Next.js, PostgreSQL, Drizzle, pnpm et Turborepo, en Clean Architecture.

## Prérequis

- Node 24 ou plus
- pnpm 12.x (`packageManager` dans `package.json`)
- Docker, pour Postgres 17 (nécessaire seulement pour le pipeline)

## Démarrage rapide

### Sans base de données (instantané factice)

```bash
pnpm install
pnpm run dev:fixture
```

Ouvrir http://localhost:3000/fr. Le script génère 15 pays et 9 indicateurs dans `apps/web/.fixture` (ignoré par git), puis lance le site dessus.

### Avec de vraies données

```bash
pnpm install
cp .env.example .env
pnpm run db:up
pnpm run db:migrate
pnpm run pipeline:run     # environ 4 min, écrit l'instantané dans apps/web/public/data
pnpm run dev
```

Le site ne lit jamais la base : il lit l'instantané JSON produit par le pipeline. Sans instantané, il affiche un message « données non publiées ».

## Variables d'environnement

Le fichier `.env` est lu par le pipeline. Voir `.env.example`.

| Variable            | Rôle                                                                               |
| ------------------- | ---------------------------------------------------------------------------------- |
| `DATABASE_URL`      | Base Postgres du pipeline (port 5433 en local)                                     |
| `DATABASE_URL_TEST` | Active les tests d'intégration (créer d'abord `merid_test`)                        |
| `SNAPSHOT_DIR`      | Dossier de l'instantané JSON, lu par le site et écrit par le pipeline (facultatif) |

## Scripts

Toutes les commandes se lancent depuis la racine avec `pnpm run <script>`.

| Script                               | Action                                                  |
| ------------------------------------ | ------------------------------------------------------- |
| `dev`                                | Site en développement                                   |
| `dev:fixture`                        | Site sur l'instantané factice                           |
| `fixture`                            | Génère l'instantané factice sans lancer le site         |
| `build`                              | Build de tous les paquets (Turbo)                       |
| `start`                              | Site en production, après `build`                       |
| `lint`                               | ESLint sur tout le dépôt                                |
| `typecheck`                          | TypeScript, tous les paquets                            |
| `test`                               | Tests, tous les paquets                                 |
| `format`                             | Prettier                                                |
| `db:up` / `db:down`                  | Démarre et arrête Postgres (Docker)                     |
| `db:migrate`                         | Applique les migrations                                 |
| `db:generate`                        | Génère une migration après un changement de `schema.ts` |
| `pipeline`                           | Le CLI du pipeline, avec ses arguments                  |
| `pipeline:check`                     | Vérifie que les 23 codes existent dans Data360          |
| `pipeline:collect [indicateur]`      | Collecte, nettoyage et couverture                       |
| `pipeline:stats <ISO3> [indicateur]` | Calculs pour un pays                                    |
| `pipeline:run`                       | Un run complet, qui se termine en `staged`              |
| `pipeline:news --run <id>`           | Relire les actualités d'un run                          |
| `pipeline:export --run <id>`         | Réécrit l'instantané JSON                               |
| `pipeline:publish --run <id>`        | Publie le run                                           |
| `pipeline:reject --run <id>`         | Rejette le run                                          |

Les arguments se passent après le nom du script, par exemple `pnpm run pipeline:stats SEN SP.DYN.LE00.IN`. Utiliser toujours `pnpm run` : `pnpm pipeline` seul est une commande intégrée à pnpm 12.

## Structure

```text
apps/web          Site Next.js (présentation et racine de composition)
apps/pipeline     CLI du pipeline hebdomadaire
packages/domain   Règles métier en TypeScript pur
packages/application   Cas d'usage et ports
packages/infrastructure   Adaptateurs : Data360, Drizzle, instantané JSON
packages/config   Configuration TypeScript partagée
```

Les dépendances pointent vers l'intérieur : `apps` vers `infrastructure` vers `application` vers `domain`. ESLint le vérifie.

## Contribuer

- Commits au format Conventional Commits, avec les types `feat|fix|refactor|perf|test|docs|chore|ci|data` et les portées `domain|app|infra|web|pipeline|ui|i18n|db`.
- Prettier et ESLint s'exécutent avant chaque commit (lefthook).
- Le code, ses identifiants et ses commentaires sont en anglais.

## Licence

[MIT](LICENSE).
