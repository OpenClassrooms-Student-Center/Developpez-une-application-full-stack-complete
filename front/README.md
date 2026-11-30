# Frontend MDD — application Angular

## À quoi sert ce projet

Ce dossier contient le **frontend de MDD**, une application web de « réseau social de développeurs ». C’est une **SPA Angular standalone** qui consomme l’API REST du backend situé dans `../back`.

Technologies principales :

- **Angular 22.2.1** (composants standalone, **Signals**, *change detection* `OnPush` et **zoneless**) ;
- **Angular Material 22** / CDK pour l’interface, thème Material 3 et design tokens SCSS dans `src/styles/` ;
- **RxJS 7.5** pour les appels HTTP et les streams ;
- **TypeScript 6**, ESLint / angular-eslint, Angular CLI (`@angular/build`) ;
- **Vitest 5** + **jsdom** pour les tests unitaires, avec seuils de couverture à 80 % ;
- **Cypress 16** + **Mochawesome** pour les tests end-to-end.

L’application est servie en développement sur `http://localhost:4200` et dialogue avec l’API sur `http://localhost:8080/api/`.

---

## Principales fonctionnalités

| Route | Page | Description |
| --- | --- | --- |
| `/` | Accueil (`HomeComponent`) | Page d’accueil avec le fil d’actualité pour les utilisateurs connectés. |
| `/login` | Connexion | Formulaire email/mot de passe, redirections sécurisées vers `returnUrl`. |
| `/signup` | Inscription | Création de compte avec validation de la force du mot de passe. |
| `/topics` | Thèmes | Liste des thèmes et abonnement / désabonnement en un clic. |
| `/posts` | Fil d’actualité | Articles des thèmes abonnés, avec bascule du tri (`desc` / `asc`). |
| `/posts/new` | Nouvel article | Création d’un article (titre, contenu, thème) puis redirection vers son détail. |
| `/posts/:id` | Détail d’article | Affichage de l’article, des commentaires et formulaire d’ajout de commentaire. |
| `/profile` | Profil | Modification de email / username / mot de passe et gestion des abonnements. |

Toutes les routes sauf `/`, `/login` et `/signup` sont protégées par `authGuard` : un utilisateur non connecté est redirigé vers `/login?returnUrl=...`.

### Authentification

- Le token JWT est stocké dans `localStorage` sous la clé **`mdd_token`** (`AuthService`).
- `authInterceptor` ajoute `Authorization: Bearer <token>` à toutes les requêtes sauf celles contenant `/auth/` ; en cas de `401`, il déconnecte l’utilisateur et le renvoie vers `/login`.
- La force du mot de passe est validée côté client (`passwordStrengthValidator`) : 8 caractères minimum, avec minuscule, majuscule, chiffre et caractère spécial — les mêmes règles que le backend.
- Après une mise à jour du profil, le nouveau token renvoyé par l’API remplace l’ancien dans le `localStorage`.

### Services HTTP

| Service | Appels à l’API |
| --- | --- |
| `AuthService` | `POST /auth/login`, `POST /auth/register`, gestion du token |
| `TopicService` | `GET /topics`, `POST /topics/{id}/subscribe`, `DELETE /topics/{id}/subscribe` |
| `PostService` | `GET /posts?order=...`, `GET /posts/{id}`, `POST /posts` |
| `CommentService` | `GET /posts/{postId}/comments`, `POST /posts/{postId}/comments` |
| `UserService` | `GET /users/me`, `PUT /users/me` |

Toutes les URL sont construites à partir de `environment.apiUrl`.

---

## Prérequis

- **Node.js >= 22.22.3**, version exacte épinglée dans `.nvmrc` et vérifiée par `engines` dans `package.json` :

```bash
cd front
nvm use
npm install
```

> Sans `nvm use`, `npm install` peut échouer sur la vérification `engines`.

- Le **backend démarré** sur `http://localhost:8080` (voir `../back/README.md`) ;
- **Docker** uniquement pour les tests E2E : Cypress réinitialise la base MySQL du backend via un `docker exec`.

---

## Configuration : quels fichiers et quelles variables

### 1. Fichiers versionnés

| Fichier | Rôle | Valeurs notables |
| --- | --- | --- |
| `.nvmrc` / `package.json` | Version de Node et scripts npm. | Node `22.22.3` ; scripts `start`, `build`, `test`, `test:ci`, `lint`, `cy:run`, `e2e`, `back:e2e`, `report:merge`. |
| `angular.json` | Build, serve, tests et lint. | Builder `@angular/build:application` ; `ng serve` sur `localhost:4200` ; config `production` avec `fileReplacements` de l’environnement et budgets (500 kB / 1 Mo) ; tests avec le runner **Vitest** et couverture activée. |
| `src/environments/environment.ts` | Configuration utilisée en développement et par défaut. | `apiUrl: 'http://localhost:8080/api/'`, `production: false` |
| `src/environments/environment.prod.ts` | Configuration substituée lors du build `production`. | `apiUrl: 'http://localhost:8080/api/'`, `production: true` — **à remplacer par l’URL de l’API déployée** (TODO présent dans le fichier). |
| `vitest.config.ts` | Tests unitaires. | `environment: 'jsdom'`, `setupFiles: ['src/test-setup.ts']`, `include: ['src/**/*.spec.ts']`, seuils lignes / fonctions / branches / instructions à **80 %**. |
| `scripts/check-coverage.mjs` | Vérification complémentaire de la couverture dans `npm run test:ci`. | Lit `coverage/coverage-summary.json` (ou `coverage/front/coverage-summary.json`) et applique les mêmes seuils de 80 %. |
| `cypress.config.ts` | Configuration E2E et reset de base. | `baseUrl: http://localhost:4200`, `apiUrl` exposée à `http://localhost:8080/api`, specs `cypress/e2e/**/*.cy.ts`, 1280×800, 1 retry en `runMode`, rapports Mochawesome dans `cypress/reports/`. |
| `cypress/support/seed.ts` | Identifiants et données de référence des scénarios. | `e2e@mdd.test` / `E2ePassword1!`, thèmes Angular et Spring Boot, etc. |
| `cypress/support/e2e.ts` | Préparation de chaque test. | Appelle `cy.task('resetDb')`, efface sessions, `localStorage` et cookies. |

### 2. Fichiers locaux à créer / à sourcer

**L’application Angular elle-même n’a aucun fichier `.env` et aucune variable d’environnement à sourcer** : `apiUrl` est une constante TypeScript compilée dans le bundle (`fileReplacements` d’`angular.json`). Pour changer d’API, modifier `src/environments/environment.ts` (développement) et/ou `src/environments/environment.prod.ts` (build de production), puis rebuild.

En revanche, les **tests E2E** utilisent des variables d’environnement lues par `cypress.config.ts` (via `process.env`) et par les scripts du backend. Elles peuvent être exportées dans le shell, ou récupérées depuis **`../back/.env`** (fichier local à créer d’après `../back/.env.example`, ignoré par Git) :

```bash
cd front

# Uniquement si vous lancez Cypress manuellement et que les valeurs ne sont pas déjà exportées :
set -a
source ../back/.env
set +a
```

> `npm run back:e2e` et les scripts `e2e:db:init` / `e2e:db:reset` sourcent déjà `../back/.env` de leur côté : aucun `source` manuel n’est nécessaire dans ce cas. Cypress, lui, ne lit pas `.env` tout seul : il faut soit exporter les variables, soit passer par ces scripts.

| Variable | Utilisée par | Valeur par défaut si absente | Rôle |
| --- | --- | --- | --- |
| `E2E_DB_CONTAINER` | `cypress.config.ts`, scripts backend | `back_mysql` | Nom du conteneur MySQL où exécuter le reset/seed. |
| `E2E_DB_NAME` | `cypress.config.ts`, profil Spring `e2e`, scripts backend | `mdd_db_e2e` | Nom de la base E2E (séparée de `mdd_db`). |
| `E2E_DB_USER` | `cypress.config.ts`, `reset-e2e-db.sh` | `user_one` | Utilisateur MySQL pour le `docker exec`. |
| `E2E_DB_PASSWORD` | `cypress.config.ts`, `reset-e2e-db.sh` | `password_usr_one` | Mot de passe correspondant, transmis à `mysql` via `MYSQL_PWD`. |

Ces valeurs doivent rester cohérentes avec `DB_USER`, `DB_PASSWORD` et `DB_ROOT_PASSWORD` définis dans `../back/.env`, et avec le seed du backend. La configuration `expose.apiUrl` de `cypress.config.ts` est une constante (pas une variable d’environnement) : elle doit pointer vers l’API là où les tests `cy.request()` l’appellent.

Aucun secret applicatif n’est stocké dans le frontend : le seul jeton manipulé est le JWT de l’utilisateur, conservé dans le `localStorage` du navigateur.

---

## Lancer l’application en développement

```bash
cd front
nvm use
npm install

# Dans un autre terminal, démarrer le backend (voir ../back/README.md) :
# cd ../back && docker compose up -d mysql && ./mvnw spring-boot:run

# Puis lancer le serveur de développement Angular
npm start
```

Ouvrir ensuite `http://localhost:4200`. Le serveur recharge automatiquement la page à chaque modification des sources.

### Build

```bash
npm run build          # configuration production par défaut -> dist/front/browser/
npm run watch          # build development en continu
```

Le build `production` remplace `environment.ts` par `environment.prod.ts` : penser à y renseigner la vraie URL de l’API avant un déploiement.

---

## Lancer les tests E2E

La base E2E est réinitialisée **avant chaque scénario** : `cy.task('resetDb')` tronque les tables puis applique le seed `../back/src/main/resources/db/changelog/sql/900-e2e-seed.sql` via `docker exec`. Il faut donc Docker démarré, le conteneur `back_mysql` existant et l’API lancée avec le profil `e2e`.

Terminal 1 — backend et base E2E :

```bash
cd front
npm run back:e2e
# équivalent à : cd ../back && ./scripts/init-e2e-db.sh \
#   && ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev,local,e2e
```

Terminal 2 — front et Cypress. Choisir **une** des deux approches :

```bash
cd front

# Option A : le script démarre lui-même le serveur via start-server-and-test
npm run e2e               # Cypress en headless
npm run e2e:open          # interface interactive Cypress
npm run e2e:report        # exécute les tests puis fusionne les rapports Mochawesome

# Option B : garder le serveur ouvert et utiliser Cypress directement
npm start                 # dans un terminal
npm run cy:run            # dans un autre terminal
```

Si la base E2E doit être recréée indépendamment :

```bash
npm run e2e:db:init       # crée la base et les droits
npm run e2e:db:reset      # tronque et réapplique le seed
```

Les scénarios couvrent l’authentification, les abonnements, le fil d’actualité et les articles, le profil et les exigences transverses (`cypress/e2e/01-auth.cy.ts` à `05-transverse.cy.ts`). Les comptes du seed sont définis dans `cypress/support/seed.ts` (mot de passe `E2ePassword1!`). Les rapports HTML/JSON sont générés dans `cypress/reports/`, dossier ignoré par Git.

---

## Tests unitaires et lint

```bash
cd front

npm test                  # Vitest en environment jsdom, sans navigateur à installer
npm test -- --watch       # mode watch
npm run test:ci           # run unique + vérification des seuils de couverture (80 %)
npm run lint              # ESLint / angular-eslint sur src/**/*.ts et src/**/*.html
```

La couverture est produite au format `json-summary`, `html` et `text-summary` dans `coverage/`.

---

## Dépannage rapide

| Symptôme | Piste |
| --- | --- |
| `npm install` échoue sur `engines` | Utiliser la version épinglée : `nvm use` (Node `22.22.3`). |
| Requêtes API en `ERR_CONNECTION_REFUSED` | Backend non démarré ou `apiUrl` incorrect dans `src/environments/environment.ts`. |
| CORS bloqué côté navigateur | Vérifier `cors.allowed-origins` du backend (doit inclure `http://localhost:4200`). |
| `401` et redirection vers `/login` | Token absent/expiré dans `mdd_token` ; se reconnecter. |
| E2E : `docker: command not found` ou conteneur introuvable | Docker doit être actif et `E2E_DB_CONTAINER` doit désigner le conteneur MySQL (`back_mysql` par défaut), créé via `../back/.env`. |
| E2E : accès refusé à la base | Alignement à vérifier entre `E2E_DB_USER` / `E2E_DB_PASSWORD` et `../back/.env`. |
| Données E2E inattendues | `npm run e2e:db:reset` puis relancer ; chaque test appelle déjà `cy.task('resetDb')`. |
| Build de production pointe sur `localhost:8080` | Renseigner l’URL de l’API déployée dans `src/environments/environment.prod.ts`. |

Pour les détails du backend et la configuration de sa base, voir `../back/README.md`.
