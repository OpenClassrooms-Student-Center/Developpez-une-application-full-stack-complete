# MDD — réseau social de développeurs (application full-stack)

Ce dépôt contient **MDD**, une application web de type « réseau social de développeurs » : les utilisateurs s’inscrivent, s’abonnent à des thèmes, publient des articles et commentent ceux des autres membres. Le projet est découpé en une API REST Spring Boot et une SPA Angular.

```
Navigateur (Angular, http://localhost:4200)
        │  HTTP/JSON + JWT Bearer
        ▼
API REST Spring Boot (http://localhost:8080/api)
        │  JDBC
        ▼
MySQL 9.7 (Docker, localhost:3306)
```

Le front n’accède **jamais** directement à la base : seul le backend dialogue avec MySQL et le schéma est géré par Liquibase. Le front dépend uniquement du contrat d’API.

## Stack technique

| Couche | Technologie |
| --- | --- |
| Front | Angular 22.2.1 (standalone, Signals, zoneless, `OnPush`), Angular Material 22 / CDK, TypeScript 6, RxJS |
| Back | Spring Boot 4.1.1, Java 25, Spring Web, Spring Data JPA, Spring Security, validation Jakarta, Liquibase |
| Sécurité | JWT HS512 (`jjwt`), mots de passe hachés en BCrypt, API stateless, CORS configurable |
| Base | MySQL 9.7 via Docker Compose, migrations Liquibase, contexte `e2e` pour le seed de test |
| Tests unitaires / intégration | JUnit 5 + Mockito + MockMvc + Testcontainers (back), Vitest + jsdom (front), JaCoCo et couverture Vitest à 80 % |
| Tests E2E | Cypress + Mochawesome, base E2E dédiée réinitialisée avant chaque scénario |

## Structure du dépôt

```
.
├── back/                  # API Spring Boot (voir back/README.md)
└── front/                 # Application Angular (voir front/README.md)
```

## Fonctionnalités principales

- **Authentification** : inscription, connexion, JWT stocké côté front, profil modifiable (email, username, mot de passe optionnel).
- **Thèmes** : liste des thèmes (Angular, Spring Boot, Tests, Java, DevOps…) et abonnement / désabonnement.
- **Articles** : création, fil d’actualité limité aux thèmes abonnés et triable, détail accessible à tout utilisateur connecté.
- **Commentaires** : ajout et consultation sur un article.
- **Sécurité** : routes `/api/auth/**` publiques, toutes les autres protégées, erreurs JSON homogènes, CORS limité à `http://localhost:4200` par défaut.

La liste détaillée des endpoints et des pages est dans les READMEs de `back/` et `front/`.

## Prérequis

- **JDK 25** (le wrapper Maven `./mvnw` est fourni) ;
- **Node.js >= 22.22.3**, version épinglée dans `front/.nvmrc` (`nvm use`) ;
- **Docker** pour MySQL, les tests d’intégration Testcontainers et les tests E2E ;
- `openssl` pour générer le secret JWT.

## Démarrage rapide

### 1. Configuration locale

Deux fichiers locaux (ignorés par Git) sont à créer dans `back/` :

```bash
cd back

# Variables lues par Docker Compose et les scripts E2E
cp .env.example .env

# Identifiants MySQL et secret JWT lus par l'application Spring Boot
cp src/main/resources/application-local.properties.example \
   src/main/resources/application-local.properties
```

À renseigner :

- dans `back/.env` : `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_ROOT_PASSWORD` ;
- dans `back/src/main/resources/application-local.properties` : `spring.datasource.username` et `spring.datasource.password` (identiques à `DB_USER` / `DB_PASSWORD`) et `jwt.secret` (généré avec `openssl rand -base64 64`).

> **Spring Boot ne lit pas le fichier `.env`** et **Angular n’a pas de `.env`** : l’URL de l’API est une constante compilée dans `front/src/environments/`. Voir les READMEs des modules pour le détail des profils et variables (`DB_*`, `E2E_DB_*`).

### 2. Lancer la base, l’API et le front

```bash
# Base de données MySQL (lit back/.env)
cd back
docker compose up -d mysql
./mvnw spring-boot:run          # profils dev,local -> http://localhost:8080/api

# Dans un second terminal
cd front
nvm use
npm install
npm start                       # http://localhost:4200
```

Liquibase applique automatiquement le schéma au démarrage de l’API. Pour arrêter la base : `cd back && docker compose down`.

## Tests et vérifications

```bash
# Backend : unitaires + intégration (Docker requis), puis seuil JaCoCo 80 %
cd back && ./mvnw verify

# Frontend : Vitest (jsdom), couverture 80 %, lint
cd front && npm run test:ci && npm run lint
```

### Tests end-to-end

La base E2E (`mdd_db_e2e`) est séparée de la base de développement et réinitialisée avant chaque scénario Cypress.

```bash
# Terminal 1 : initialise la base E2E et lance l'API avec les profils dev,local,e2e
cd front && npm run back:e2e

# Terminal 2 : lance le serveur Angular et Cypress
cd front && npm run e2e          # ou npm run e2e:open pour l'interface interactive
```

`npm run e2e:report` génère en plus un rapport Mochawesome fusionné dans `front/cypress/reports/`.

## Documentation complémentaire

- `back/README.md` — fonctionnalités de l’API, profils Spring, variables et configuration, dépannage.
- `front/README.md` — pages et services Angular, environnements, variables E2E, commandes npm.

