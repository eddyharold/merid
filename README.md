# Merid

Site open source (MIT), gratuit et multilingue (FR/EN) qui situe chaque pays sur 23 indicateurs de la Banque mondiale (API Data360). Chaque semaine, il publie des actualités des données générées automatiquement.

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

MIT.
