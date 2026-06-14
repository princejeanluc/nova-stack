# Nova Stack

Boilerplate full-stack production-ready — **tout Docker, du local au VPS**.

## Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 App Router · React 18 · Tailwind CSS · NextAuth |
| Backend | NestJS 10 · TypeScript · Passport.js |
| Database | PostgreSQL 16 · Prisma ORM |
| Cache / Queue | Redis 7 · Bull |
| Storage | MinIO (S3-compatible) |
| Real-time | Socket.io WebSocket |
| Reverse proxy | Traefik v3 (local: inclus / VPS: **externe préexistant**) |
| CI/CD | Jenkins · Docker Compose |

---

## Stratégie environnements

```
Local dev   →  docker-compose.dev.yml          (Traefik inclus, HTTP)
VPS staging →  docker-compose.yml --env-file .env.staging  (Traefik externe, HTTPS)
VPS prod    →  docker-compose.yml --env-file .env.prod     (Traefik externe, HTTPS)
```

**Sur VPS, le projet ne gère pas Traefik.** Il part du principe qu'un conteneur Traefik
tourne déjà (géré séparément sur le serveur) et connecte ses services au network externe.

---

## 1. Local dev

### Prérequis
- Docker Desktop installé

- Ajouter à `/etc/hosts` (Linux/Mac) ou `C:\Windows\System32\drivers\etc\hosts` (Windows) :
  ```
  127.0.0.1  nova.localhost api.nova.localhost traefik.localhost
  ```

### Démarrage
```bash
# Google OAuth uniquement si tu en as besoin en local
cp .env.dev.example .env.dev

docker compose -f docker-compose.dev.yml up --build
# ou: make dev
```

| URL | Service |
|---|---|
| http://nova.localhost | Frontend (Next.js hot reload) |
| http://api.nova.localhost/api/docs | Backend Swagger |
| http://traefik.localhost:8080 | Dashboard Traefik local |
| http://localhost:8025 | Mailpit — intercepte tous les emails |
| http://localhost:9001 | MinIO Console |
| localhost:5432 | PostgreSQL (Prisma Studio, pgAdmin…) |

> **Fallback sans hosts** : frontend sur `:3000`, backend sur `:4000` directement.

### Migrations & seed
```bash
make migrate-dev   # prisma migrate dev
make seed-dev      # crée admin@example.com / Admin1234!
make studio        # Prisma Studio sur http://localhost:5555
```

---

## 2. Déploiement VPS via Jenkins

Le déploiement repose sur **deux sources d'information distinctes** :

| Source | Contenu | Stockage |
|---|---|---|
| `deploy/staging.env` | Config non-sensible (domaines, user DB, SMTP host…) | **Committé** dans le repo |
| Jenkins credentials | Secrets (mots de passe, JWT secrets, OAuth…) | **Jenkins uniquement**, jamais sur disque |

Les variables d'environnement shell injectées par Jenkins ont la priorité sur le fichier `deploy/*.env`, donc les secrets ne le touchent jamais.

### Prérequis VPS
- Docker + plugin Compose installés
- **Un conteneur Traefik actif** connecté à un réseau Docker
- Ports 80 et 443 ouverts
- DNS pointant vers l'IP du VPS :
  - `example.com` → frontend
  - `api.example.com` → backend
  - `storage.example.com` → MinIO

### 1. Config non-sensible (une seule fois)

Éditer `deploy/staging.env` et `deploy/prod.env` avec les valeurs propres à ton infra (domaines, user DB, SMTP host, nom du réseau Traefik…). Ces fichiers sont committés — **aucun secret dedans**.

```bash
# Vérifier le nom du réseau Traefik sur le VPS
docker network ls
# puis ajuster TRAEFIK_NETWORK dans deploy/staging.env
```

### 2. Credentials Jenkins (une seule fois)

Dans **Jenkins → Manage Jenkins → Credentials → Global → Add Credentials** :

> Type : **Secret text** pour tous

| Credential ID | Description |
|---|---|
| `nova-staging-postgres-password` | Mot de passe PostgreSQL staging |
| `nova-staging-redis-password` | Mot de passe Redis staging |
| `nova-staging-jwt-secret` | `openssl rand -hex 64` |
| `nova-staging-jwt-refresh-secret` | `openssl rand -hex 64` (différent) |
| `nova-staging-nextauth-secret` | `openssl rand -base64 32` |
| `nova-staging-minio-secret-key` | Secret MinIO staging |
| `nova-staging-smtp-password` | Mot de passe SMTP staging |
| `nova-prod-*` | Mêmes noms avec `-prod-` pour la prod |
| `nova-google-client-id` | Partagé entre envs |
| `nova-google-client-secret` | Partagé entre envs |

```bash
# Générer les valeurs JWT/NextAuth
make generate-secrets
```

### 3. Pipeline Jenkins

Créer un **Pipeline Job** dans Jenkins pointant sur ce repo. Le `Jenkinsfile` à la racine :
- Propose un paramètre `ENVIRONMENT` (staging / prod)
- Lit la config depuis `deploy/${ENVIRONMENT}.env`
- Bind les credentials Jenkins comme variables d'environnement shell
- Lance `docker compose --env-file deploy/${ENVIRONMENT}.env up -d`
- Les secrets passent uniquement en mémoire de process, jamais écrits sur disque

```
Jenkins Pipeline
  └─ withCredentials([...])        ← secrets injectés en env vars
       └─ docker compose           ← lit deploy/staging.env + env vars shell
            ├─ deploy/staging.env  → valeurs non-sensibles (fichier)
            └─ $JWT_SECRET, etc.   → secrets (mémoire process uniquement)
```

### Migrations
Jenkins les lance automatiquement après le deploy. Manuellement :
```bash
make migrate-staging
make migrate-prod
```

---

## Architecture

```
nova-stack/
├── traefik/
│   ├── traefik.dev.yml        # Config Traefik LOCAL uniquement (HTTP, dashboard)
│   └── dynamic/
│       └── middleware.yml     # Middlewares pour le Traefik local (dev)
├── backend/                   # NestJS API (port 4000)
│   ├── prisma/                # Schema, migrations, seed
│   └── src/
│       ├── modules/
│       │   ├── auth/          # JWT + refresh httpOnly + Google OAuth
│       │   └── notifications/ # WebSocket gateway + email queue (Bull)
│       └── shared/
│           ├── decorators/    # @CurrentUser, @Public, @Roles
│           ├── filters/       # HttpExceptionFilter global
│           └── guards/        # JwtAuthGuard, RolesGuard
├── frontend/                  # Next.js 14 App Router (port 3000)
│   └── src/
│       ├── app/
│       │   ├── (auth)/        # /login, /register (public)
│       │   └── (app)/         # /dashboard, /profile (protégé)
│       ├── core/
│       │   ├── http/          # Axios + auto-refresh 401
│       │   └── auth/tokens/   # NextAuth → Axios token bridge
│       ├── features/
│       │   ├── auth/          # API, composants, hooks, types
│       │   └── notifications/ # NotificationCenter + hooks React Query
│       └── shared/
│           ├── components/    # RealtimeSocketBridge
│           └── hooks/         # useSocket, useAuth
├── scripts/
│   ├── postgres-init.sql
│   └── backup.sh
├── docker-compose.dev.yml     # Stack locale (Traefik inclus)
├── docker-compose.yml         # Stack VPS  (branchement Traefik externe via labels)
├── .env.dev.example
├── .env.example               # Template à copier en .env.staging / .env.prod
├── Makefile
└── Jenkinsfile                # CI/CD (paramétré staging/prod)
```

---

## Comment le branchement Traefik VPS fonctionne

Le compose VPS **ne démarre pas Traefik**, il se branche sur le Traefik externe via :

1. **Network externe partagé** — chaque service exposé rejoint `traefik_network` :
   ```yaml
   networks:
     traefik_network:
       external: true
       name: ${TRAEFIK_NETWORK:-traefik}
   ```

2. **Labels Docker** — chaque service annonce ses routes et middlewares :
   ```yaml
   labels:
     - "traefik.enable=true"
     - "traefik.docker.network=${TRAEFIK_NETWORK:-traefik}"
     - "traefik.http.routers.nova-frontend.rule=Host(`${DOMAIN}`)"
     - "traefik.http.routers.nova-frontend.entrypoints=websecure"
     - "traefik.http.routers.nova-frontend.tls.certresolver=letsencrypt"
   ```

3. **Middlewares inline** — définis directement dans les labels, pas de fichier externe :
   ```yaml
     - "traefik.http.middlewares.nova-security.headers.stsSeconds=31536000"
     - "traefik.http.middlewares.nova-ratelimit.rateLimit.average=100"
   ```

4. **Services internes non exposés** — `postgres` et `redis` sont sur `nova_net` uniquement, invisibles de Traefik.

---

## Patterns clés

### Auth
- Access token JWT (15m) **en mémoire uniquement** (XSS-safe, jamais localStorage)
- Refresh token (7d) en **cookie httpOnly** (inaccessible au JS)
- `AuthTokensBridge` : synchronise NextAuth session → Axios à chaque changement
- Intercepteur Axios : queue de refresh sur 401, évite les race conditions

### Ajouter un module backend
```
src/modules/mon-module/
├── mon-module.module.ts
├── mon-module.controller.ts
├── mon-module.service.ts
└── dto/create-mon-module.dto.ts
```
Importer dans `app.module.ts`.

### Ajouter une feature frontend
```
src/features/ma-feature/
├── api/index.ts        # api.get<T>(), api.post<T>()
├── components/
├── hooks/              # useQuery / useMutation
└── types/index.ts
```

---

## Commandes Makefile

```bash
make help            # Toutes les commandes
make dev             # Stack dev locale
make migrate-dev     # Migrations Prisma dev
make seed-dev        # Seed BDD
make studio          # Prisma Studio
make staging         # Deploy VPS staging
make prod            # Deploy VPS prod
make migrate-prod    # Migrations prod
make check-network   # Vérifier que le réseau Traefik existe
make generate-secrets # Générer JWT/NextAuth secrets
make hosts-hint      # Afficher les entrées /etc/hosts à ajouter
```
