# Backend MDD — API REST

## À quoi sert ce projet

Ce dossier contient le **backend de MDD**, une application full-stack de « réseau social de développeurs ». L’API REST est consommée par le front Angular situé dans `../front`.

Technologies principales :

- **Spring Boot 4.1.1** / **Java 25** (`pom.xml`) ;
- **Spring Web MVC**, **Spring Data JPA** et **MySQL 9.7** ;
- **Liquibase** pour les migrations de schéma ;
- **Spring Security** avec authentification **JWT HS512** et mots de passe hachés en **BCrypt** ;
- **Validation Jakarta** et réponses d’erreur JSON homogènes ;
- **JUnit 5**, **Mockito**, **MockMvc** et **Testcontainers** pour les tests ;
- **springdoc-openapi** et **Swagger UI** pour la documentation OpenAPI de l’API ;
- **JaCoCo** avec un seuil de couverture de 80 % en instructions lors de `mvn verify`.

L’API écoute par défaut sur `http://localhost:8080` et la base de développement sur `localhost:3306/mdd_db`.

---

## Principales fonctionnalités

### Authentification et profil

| Méthode | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Crée un compte (email, username, mot de passe) et renvoie un token JWT. |
| `POST` | `/api/auth/login` | Vérifie les identifiants et renvoie un token JWT. |
| `GET` | `/api/users/me` | Renvoie le profil de l’utilisateur connecté. |
| `PUT` | `/api/users/me` | Met à jour email/username et, optionnellement, le mot de passe ; renvoie un nouveau JWT. |

- Email et username doivent être uniques (conflit `409`).
- Le mot de passe doit contenir au moins 8 caractères, dont une minuscule, une majuscule, un chiffre et un caractère spécial.
- La modification de mot de passe est facultative : un champ vide ou absent conserve le mot de passe actuel.

### Thèmes et abonnements

| Méthode | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/topics` | Liste les thèmes avec l’état d’abonnement de l’utilisateur. |
| `POST` | `/api/topics/{id}/subscribe` | S’abonner à un thème (`201`). |
| `DELETE` | `/api/topics/{id}/subscribe` | Se désabonner d’un thème (`204`). |

Les thèmes initiaux sont insérés par une migration Liquibase (Angular, Spring Boot, Tests, Java, Docker, etc.).

### Articles et fil d’actualité

| Méthode | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/posts` | Crée un article dans un thème (`201`). |
| `GET` | `/api/posts` (`?order=desc` ou `asc`) | Liste les articles des **thèmes abonnés**, triés par date (`desc` par défaut). |
| `GET` | `/api/posts/{id}` | Renvoie le détail d’un article, même si le thème n’est pas abonné. |

### Commentaires

| Méthode | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/posts/{postId}/comments` | Ajoute un commentaire à un article (`201`). |
| `GET` | `/api/posts/{postId}/comments` | Liste les commentaires d’un article, du plus ancien au plus récent. |

### Sécurité, CORS et erreurs

- Seules les routes `/api/auth/**` sont publiques ; toutes les autres exigent un en-tête `Authorization: Bearer <token>`.
- Les sessions sont désactivées (`STATELESS`) et CSRF est inutile pour cette API sans cookies.
- Les origines CORS autorisées sont configurables via `cors.allowed-origins` (par défaut `http://localhost:4200` ; plusieurs origines séparées par des virgules).
- Les erreurs sont renvoyées sous la forme `{"status": 404, "message": "Post not found"}` avec des codes cohérents : `400`, `401`, `404`, `405`, `409`, `415`, etc.

---

## Prérequis

- **JDK 25** (la version est déclarée dans `pom.xml`) ;
- Le wrapper Maven fourni : utiliser `./mvnw`, aucune installation globale de Maven n’est nécessaire ;
- **Docker** pour démarrer MySQL via `compose.yaml` (ou une MySQL 9.7 locale accessible sur `localhost:3306`) ;
- Pour les tests d’intégration : Docker doit être démarré, car `BaseIntegrationTest` lance un conteneur `mysql:9.7` via Testcontainers.

---

## Configuration : quels fichiers et quelles variables

La configuration est répartie en **deux niveaux** :

1. les fichiers **versionnés** contenant les valeurs par défaut et les profils Spring ;
2. les fichiers **locaux et ignorés par Git** contenant les secrets et les identifiants.

### 1. Fichiers versionnés

| Fichier | Rôle | Valeurs notables |
| --- | --- | --- |
| `src/main/resources/application.properties` | Configuration commune et profils actifs par défaut. | `spring.profiles.active=dev,local`, `spring.liquibase.contexts=base`, `jwt.expiration=86400000` (24 h), `cors.allowed-origins=http://localhost:4200` |
| `src/main/resources/application-dev.properties` | Profil `dev` : accès à la base de développement. | `spring.datasource.url=jdbc:mysql://localhost:3306/mdd_db`, `spring.liquibase.change-log=classpath:db/changelog/db.changelog-master.yaml`, `spring.jpa.hibernate.ddl-auto=none`, `spring.jpa.show-sql=true` |
| `src/main/resources/application-local.properties.example` | **Modèle** du fichier local à créer. | `spring.datasource.username`, `spring.datasource.password`, `jwt.secret` |
| `src/main/resources/application-e2e.properties` | Profil `e2e`, à activer **en plus** de `dev,local`. | `spring.datasource.url=jdbc:mysql://localhost:3306/${E2E_DB_NAME:mdd_db_e2e}`, `spring.liquibase.contexts=e2e`, `spring.jpa.show-sql=false` |
| `src/test/resources/application-test.properties` | Profil `test`, utilisé automatiquement par les tests. | Liquibase désactivé, `ddl-auto=create-drop`, secret et expiration JWT dédiés aux tests |
| `.env.example` | **Modèle** du fichier d’environnement pour Docker Compose et les scripts. | `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_ROOT_PASSWORD`, `DB_HOST`, `DB_PORT` |
| `compose.yaml` | Démarre le conteneur MySQL `back_mysql` et publie le port `3306`. | Consomme `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_ROOT_PASSWORD` depuis `.env` |

Le schéma est créé uniquement par Liquibase (`ddl-auto=none`) : les changements de tables doivent donc passer par un changeset dans `src/main/resources/db/changelog/`.

### 2. Fichiers locaux à créer

```bash
cd back

# 1) Identifiants et secret JWT lus par l'application Spring Boot
cp src/main/resources/application-local.properties.example \
   src/main/resources/application-local.properties

# 2) Variables lues par Docker Compose et les scripts E2E
cp .env.example .env
```

Renseigner ensuite `application-local.properties` :

```properties
spring.datasource.username=<utilisateur MySQL>
spring.datasource.password=<mot de passe MySQL>
jwt.secret=<secret Base64>
```

Générer un secret JWT adapté à HS512 avec :

```bash
openssl rand -base64 64
```

> `application-local.properties` et `.env` sont ignorés par Git. Ne jamais les committer.
> Si `jwt.secret` est absent, le démarrage échoue avec une erreur de type
> `Could not resolve placeholder 'jwt.secret'`.

Renseigner ensuite `.env` :

| Variable | Utilisée par | Rôle |
| --- | --- | --- |
| `DB_NAME` | `docker compose` | Nom de la base créée par MySQL (`mdd_db` par défaut). La base E2E est gérée séparément via `E2E_DB_NAME`. |
| `DB_USER` / `DB_PASSWORD` | `docker compose`, `init-e2e-db.sh` | Utilisateur MySQL créé dans le conteneur. **Doit correspondre** à `spring.datasource.username` / `.password`. |
| `DB_ROOT_PASSWORD` | `docker compose`, `init-e2e-db.sh` | Mot de passe root du conteneur. |
| `DB_HOST` / `DB_PORT` | Documentation du modèle | Présents dans `.env.example` mais **non utilisés** par `compose.yaml` (port fixé à `3306`) ni par l’API (URL JDBC dans `application-dev.properties`). |
| `E2E_DB_NAME` | Profil Spring `e2e`, scripts E2E et Cypress | Nom de la base E2E, `mdd_db_e2e` par défaut. |
| `E2E_DB_CONTAINER` | Scripts E2E et Cypress | Nom du conteneur, `back_mysql` par défaut. |
| `E2E_DB_USER` / `E2E_DB_PASSWORD` | `reset-e2e-db.sh` et Cypress | Identifiants pour réinitialiser la base E2E ; valeurs par défaut `user_one` / `password_usr_one` si non définis. |

Points importants :

- **Spring Boot ne lit pas `.env`.** Le fichier est lu automatiquement par `docker compose` et est explicitement sourcé par `scripts/init-e2e-db.sh` et `scripts/reset-e2e-db.sh` (`set -a; source .env; set +a`).
- Les secrets peuvent aussi être fournis par variables d’environnement classiques, par exemple `JWT_SECRET`, `SPRING_DATASOURCE_USERNAME` et `SPRING_DATASOURCE_PASSWORD`, ou par arguments de ligne de commande. Ces valeurs remplacent celles du fichier local.

Exemple de surcharge ponctuelle sans modifier les fichiers :

```bash
./mvnw spring-boot:run \
  -Dspring-boot.run.arguments="--spring.datasource.url=jdbc:mysql://localhost:3306/mdd_db --cors.allowed-origins=http://localhost:4200,http://localhost:4300"
```

---

## Lancer l’application en développement

```bash
cd back

# Démarrer MySQL (lit automatiquement back/.env)
docker compose up -d mysql

# Démarrer l'API avec les profils dev + local
./mvnw spring-boot:run
```

L’API est alors disponible sur `http://localhost:8080/api`. Au démarrage, Liquibase applique les migrations du contexte `base` (le seed E2E est exclu).

### Documentation OpenAPI / Swagger UI

Une fois l’API démarrée :

- interface Swagger UI : `http://localhost:8080/swagger-ui.html` ;
- spécification OpenAPI JSON : `http://localhost:8080/v3/api-docs` ;
- spécification OpenAPI YAML : `http://localhost:8080/v3/api-docs.yaml`.

Les pages de documentation sont publiques ; les endpoints `/api/**` restent protégés par JWT. Pour essayer un endpoint protégé depuis Swagger UI, cliquer sur **Authorize** et saisir le token JWT obtenu via `/api/auth/login` (sans préfixe `Bearer`).

Pour arrêter la base :

```bash
docker compose down
```

---

## Lancer l’environnement E2E

La base E2E est séparée de la base de développement afin de pouvoir être réinitialisée avant chaque scénario Cypress.

```bash
cd back

# Crée mdd_db_e2e et donne les droits à DB_USER (source .env automatiquement)
./scripts/init-e2e-db.sh

# Démarre l'API avec le profil e2e en plus des profils habituels
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev,local,e2e

# Réinitialise la base E2E avec le seed 900-e2e-seed.sql
./scripts/reset-e2e-db.sh
```

Depuis le front, le script `npm run back:e2e` dans `../front` enchaîne l’initialisation de la base et le démarrage du backend avec ces trois profils.

Comptes de test créés par le seed (mot de passe `E2ePassword1!`) :

- `e2e@mdd.test` / `e2e_user` — abonné à Angular et Spring Boot ;
- `e2e.author@mdd.test` / `e2e_author` — auteur d’articles.

Le profil `e2e` active le contexte Liquibase `e2e`, ce qui applique le seed de façon idempotente (`runAlways:true` et gardes `WHERE NOT EXISTS`).

---

## Tests

```bash
cd back

# Tests unitaires + tests d'intégration (MockMvc + Testcontainers)
./mvnw test

# Ajoute la vérification de couverture JaCoCo (minimum 80 % en instructions)
./mvnw verify
```

Les tests utilisent le profil `test` : Liquibase est désactivé, Hibernate crée le schéma dans un conteneur MySQL jetable, et le secret JWT est propre aux tests. Aucun fichier `.env` ni `application-local.properties` n’est nécessaire pour les tests.

---

## Dépannage rapide

| Symptôme | Piste |
| --- | --- |
| `Could not resolve placeholder 'jwt.secret'` | `application-local.properties` absent ou variable `JWT_SECRET` non définie. |
| `Access denied for user ...` | Alignement à vérifier entre `.env` (`DB_USER` / `DB_PASSWORD`) et `application-local.properties`. |
| Connexion refusée sur `3306` | Conteneur MySQL non démarré (`docker compose up -d mysql`) ou port occupé. |
| Requête front bloquée par CORS | Vérifier `cors.allowed-origins` (valeur par défaut : `http://localhost:4200`). |
| `401 Unauthorized` sur une route `/api/...` | Token absent, invalide ou expiré ; seules les routes `/api/auth/**` sont publiques. |
| Données E2E inchangées | Lancer `./scripts/reset-e2e-db.sh` avant le scénario Cypress. |
