# Style-up (Style Hub)

Style-up is a full-stack fashion storefront demo with catalog browsing, authentication, a persisted shopping cart, and an **AI Face Fit / Analyze** experience that runs face and pose detection in the browser. Product data lives in **PostgreSQL** and is served by a **NestJS** API. The storefront is a **Next.js** App Router application.

---

## Table of contents

- [What this project does](#what-this-project-does)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [How it works](#how-it-works)
- [Project structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Environment files](#environment-files)
- [Project setup](#project-setup)
- [Database setup (PostgreSQL + pgAdmin)](#database-setup-postgresql--pgadmin)
- [Running the application](#running-the-application)
- [All commands reference](#all-commands-reference)
- [API reference](#api-reference)
- [Data model](#data-model)
- [Sequence diagrams](#sequence-diagrams)
- [Troubleshooting](#troubleshooting)
- [Security notes](#security-notes)

---

## What this project does

| Area | Description |
|------|-------------|
| **Shop** | Browse products by category (clothing, accessories, footwear, grooming, makeup), view detail pages, see related items. |
| **Auth** | Register, login, view/update profile. JWT stored in browser `localStorage`. |
| **Cart** | Add, update quantity, remove items. Cart is per-user in PostgreSQL (requires login). |
| **Analyze** | Upload a photo or use live camera; MediaPipe detects face/pose landmarks client-side and recommends styles. Optionally fetches clothing products from the API for suggestions. |
| **Catalog** | Seeded via Prisma with master **colors** and **sizes**; products link to both. Seed can pull real product metadata from DummyJSON when network is available. |

The repo is a **monorepo-style layout** with two independent apps:

```
Style_up/
├── api/     # NestJS 11 + Prisma 7 + PostgreSQL
└── web/     # Next.js 15 + React 19 + Tailwind CSS 4
```

There is no root `package.json`; install and run **`api`** and **`web`** separately (or in two terminals).

---

## Tech stack

### API (`api/`)

| Layer | Technology | Version (approx.) |
|-------|------------|-------------------|
| Runtime | Node.js | 20+ recommended |
| Framework | NestJS | 11 |
| Language | TypeScript | 5.7 |
| ORM | Prisma | 7 |
| Database driver | `pg` + `@prisma/adapter-pg` | 8 / 7 |
| Database | PostgreSQL | 14+ (16 recommended) |
| Auth | JWT (`@nestjs/jwt`) + Passport (`passport-jwt`) | — |
| Password hashing | bcrypt | 5 |
| Validation | class-validator + class-transformer | — |
| Config | dotenv + `@nestjs/config` | — |

### Web (`web/`)

| Layer | Technology | Version (approx.) |
|-------|------------|-------------------|
| Framework | Next.js (App Router) | 15 |
| UI | React | 19 |
| Styling | Tailwind CSS | 4 |
| Animation | GSAP | 3.12 |
| Client AI | MediaPipe Tasks Vision (`@mediapipe/tasks-vision`) | 0.10 |
| Font | DM Sans (Google Fonts) | — |

### Tooling

| Tool | Purpose |
|------|---------|
| **pgAdmin 4** | GUI to create/manage the local PostgreSQL database |
| **Prisma Studio** | Optional DB browser (`yarn prisma:studio` in `api/`) |
| **Yarn / npm** | Package manager (both lockfiles may exist per workspace) |

---

## Architecture

### High-level system diagram

```mermaid
flowchart TB
  subgraph Browser["Browser (Next.js web)"]
    Pages["App Router pages\n/ · /shop · /cart · /analyze · /login"]
  Ctx["React Context\nAuthProvider · CartProvider"]
    MP["MediaPipe\n(face + pose, client-only)"]
    LS["localStorage\nJWT token"]
    Pages --> Ctx
    Pages --> MP
    Ctx --> LS
  end

  subgraph API["NestJS API :4001"]
    Prefix["Global prefix /api"]
    AuthM["AuthModule"]
    ProdM["ProductsModule"]
    CartM["CartModule"]
    PrismaM["PrismaModule"]
    Prefix --> AuthM
    Prefix --> ProdM
    Prefix --> CartM
    AuthM --> PrismaM
    ProdM --> PrismaM
    CartM --> PrismaM
  end

  subgraph DB["PostgreSQL"]
    Schema["schema: style_up"]
    Tables["users · products · colors · sizes · cart_items"]
    Schema --> Tables
  end

  Ctx -->|"HTTP + Bearer JWT"| API
  Pages -->|"SSR fetch (products)"| API
  PrismaM -->|"Prisma + pg adapter"| DB
```

### Request flow (typical page load)

```mermaid
flowchart LR
  A[User opens /shop] --> B[Next.js Server Component]
  B --> C["fetchProductsList()\nGET /api/products"]
  C --> D[ProductsController]
  D --> E[ProductsService]
  E --> F[Prisma → PostgreSQL]
  F --> E --> D --> B --> G[Rendered HTML + product cards]
```

### Module dependency (API)

```mermaid
flowchart TD
  Main["main.ts\nCORS · ValidationPipe · prefix /api"]
  App["AppModule"]
  Config["ConfigModule (global)"]
  Prisma["PrismaModule"]
  Auth["AuthModule\nJWT + Passport"]
  Products["ProductsModule"]
  Cart["CartModule\nJwtAuthGuard"]

  Main --> App
  App --> Config
  App --> Prisma
  App --> Auth
  App --> Products
  App --> Cart
  Auth --> Prisma
  Products --> Prisma
  Cart --> Prisma
  Cart -.->|uses guard from| Auth
```

---

## How it works

### 1. Catalog (products)

- Products, colors, and sizes are stored in PostgreSQL under the **`style_up`** schema.
- The web app loads lists via **server-side fetch** (`web/src/lib/products-server.ts`) for shop pages.
- The API maps Prisma entities to a flat JSON shape (`product.mapper.ts`) with `color` and `size` as strings.

### 2. Authentication

- **Register / login** → API returns `{ user, accessToken }`.
- Web stores the token in `localStorage` (`style-up-token`).
- Protected routes send `Authorization: Bearer <token>`.
- `GET/PATCH /api/auth/me` require a valid JWT.

### 3. Shopping cart

- All `/api/cart/*` endpoints are guarded by `JwtAuthGuard`.
- Cart rows are stored in `cart_items` with a unique constraint on `(user_id, product_id)`.
- `CartProvider` refreshes cart when the logged-in user changes.

### 4. Analyze / AI Face Fit

- Runs **entirely in the browser** using MediaPipe (no ML on the server).
- `StyleDetector` processes face/pose landmarks; `recommendations.ts` maps geometry to style hints.
- Logged-in users with profile data (gender, date of birth) get boosted recommendations.
- May call `GET /api/products?category=CLOTHING&limit=6` to show purchasable suggestions.

### 5. Database access

- Prisma client is generated to `api/src/generated/prisma` (gitignored; must run `prisma generate`).
- Runtime uses `@prisma/adapter-pg` with a `pg` connection pool (`PrismaService`).
- Connection URL comes from `DATABASE_URL` or composed `PG_*` variables (see [Environment files](#environment-files)).

---

## Project structure

### Repository root

```text
Style_up/
├── README.md           # This file
├── .gitignore
├── api/                # Backend (NestJS + Prisma)
└── web/                # Frontend (Next.js)
```

### API (`api/`)

```text
api/
├── prisma/
│   ├── schema.prisma       # PostgreSQL models (schema: style_up)
│   ├── seed.ts             # Catalog seed (clears + repopulates products)
│   └── seed-data.ts        # Color/size master lists, image helpers
├── prisma.config.ts        # Prisma 7 config (datasource URL, seed command)
├── src/
│   ├── main.ts             # Bootstrap: CORS, /api prefix, validation
│   ├── app.module.ts       # Root module graph
│   ├── auth/               # Register, login, profile, JWT strategy
│   ├── cart/               # Cart CRUD (authenticated)
│   ├── products/           # Public product listing + detail
│   ├── prisma/             # PrismaService (pg pool + adapter)
│   ├── shared/config/      # ENV helper (env var names + defaults)
│   └── generated/prisma/   # Generated Prisma client (not in git)
├── .env.example
└── package.json
```

**Mental model (API)**

| Folder | Responsibility |
|--------|----------------|
| `auth/`, `cart/`, `products/` | Feature modules: controller → service → Prisma |
| `prisma/` | DB client lifecycle (`$connect` / `$disconnect`) |
| `shared/config/` | Single source for env var names (`env.ts`) |

### Web (`web/`)

```text
web/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── page.tsx            # Home
│   │   ├── shop/               # Catalog + [id] product detail
│   │   ├── cart/
│   │   ├── analyze/            # AI Face Fit
│   │   ├── login/ · register/ · account/
│   │   └── layout.tsx          # AuthProvider, CartProvider, Header
│   ├── components/             # UI components
│   ├── context/                # auth-context, cart-context
│   ├── lib/
│   │   ├── api.ts              # Client fetch + JWT header
│   │   ├── products-server.ts  # Server-side product fetch
│   │   └── analysis/           # MediaPipe detector + recommendations
│   └── shared/config/env.ts    # NEXT_PUBLIC_API_URL
├── .env.example
└── package.json
```

**Mental model (Web)**

| Folder | Responsibility |
|--------|----------------|
| `app/` | Routes and server components |
| `context/` | Client auth + cart state |
| `lib/api.ts` | Browser API client with JWT |
| `lib/analysis/` | Client-only ML / heuristics |

---

## Prerequisites

- **Node.js** 20 or newer
- **PostgreSQL** installed locally (or reachable instance)
- **pgAdmin 4** (recommended for DB management)
- **Yarn** or **npm**
- Network access when running seed (optional — falls back to synthetic catalog if DummyJSON is unreachable)

---

## Environment files

Never commit real `.env` files. Examples live in `*.env.example`.

### `api/.env`

Create from `api/.env.example`. The API reads configuration via `api/src/shared/config/env.ts`.

**Recommended for local PostgreSQL + pgAdmin** — use a single connection string:

```env
# App
ENV=dev
PORT=4001

# PostgreSQL (match pgAdmin → Connection tab)
# Encode special characters in password (@ → %40, # → %23, etc.)
DATABASE_URL=postgresql://postgres:your_password@127.0.0.1:5432/style_up

# Auth
JWT_SECRET=change-this-to-a-long-random-string
JWT_EXPIRES=7d

# Must match Next.js dev URL (web runs on port 3000)
CORS_ORIGIN=http://localhost:3000
```

**Alternative — split variables** (password can contain `@` without URL encoding):

```env
ENV=dev
PORT=4001

PG_DATABASE_HOST=localhost
PG_DATABASE_PORT=5432
PG_DATABASE_USER=postgres
PG_DATABASE_PASSWORD=your_password
PG_DATABASE_NAME=style_up

JWT_SECRET=change-this-to-a-long-random-string
JWT_EXPIRES=7d
CORS_ORIGIN=http://localhost:3000
```

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DATABASE_URL` | No* | — | Full Postgres URL; **takes precedence** over `PG_*` if set |
| `PG_DATABASE_HOST` | No | `localhost` | Postgres host |
| `PG_DATABASE_PORT` | No | `5432` | Postgres port |
| `PG_DATABASE_USER` | No | `postgres` | Postgres user |
| `PG_DATABASE_PASSWORD` | No | `postgres` | Postgres password |
| `PG_DATABASE_NAME` | No | `style_up` | Database name |
| `ENV` / `APP_ENV` | No | `dev` | Environment label |
| `PORT` | No | `4001` | API listen port |
| `JWT_SECRET` | Yes (prod) | dev fallback | JWT signing secret |
| `JWT_EXPIRES` / `JWT_EXPIRATION_TIME` | No | `7d` | Token lifetime |
| `CORS_ORIGIN` | No | `http://localhost:3000` | Comma-separated allowed origins |

\* At least one of `DATABASE_URL` or the `PG_*` set must resolve to a valid database.

### `web/.env.local`

Create from `web/.env.example`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4001/api
```

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `NEXT_PUBLIC_API_URL` | No | `http://localhost:4001/api` | Base URL for all API calls (includes `/api` prefix) |

The web app has **no database variables** — it only talks to the API over HTTP.

---

## Project setup

### 1. Clone and install API dependencies

```bash
cd api
yarn install
# or: npm install
```

### 2. Install web dependencies

```bash
cd ../web
yarn install
# or: npm install
```

### 3. Create environment files

```bash
cp api/.env.example api/.env
cp web/.env.example web/.env.local
```

Edit `api/.env` with your PostgreSQL credentials (see [Environment files](#environment-files)).

---

## Database setup (PostgreSQL + pgAdmin)

### Step 1 — Install PostgreSQL and pgAdmin

- Install PostgreSQL locally (Postgres.app, Homebrew, or official installer).
- Install **pgAdmin 4** for GUI management.

### Step 2 — Create the database in pgAdmin

1. Connect to your local server in pgAdmin.
2. **Databases** → right-click → **Create** → **Database**.
3. Name: **`style_up`**.

You do **not** need to create the `style_up` **schema** manually — Prisma creates it on `db:push`.

### Step 3 — Generate Prisma client (required before first API start)

```bash
cd api
yarn prisma:generate
# or: npm run prisma:generate
```

This writes `api/src/generated/prisma/`. Without it, `yarn start:dev` fails with `Cannot find module '../generated/prisma/client'`.

### Step 4 — Apply schema

```bash
cd api
yarn db:push
# or: npm run db:push
```

### Step 5 — Seed catalog data

```bash
cd api
yarn db:seed
# or: npm run db:seed
```

**Warning:** Seeding **deletes** existing `cart_items`, `products`, `colors`, and `sizes`, then repopulates masters and products.

### Optional — Prisma Studio

```bash
cd api
yarn prisma:studio
```

### Optional — Reset database (destructive)

```bash
cd api
npx prisma db push --force-reset
yarn db:seed
```

Use only on local/dev databases.

---

## Running the application

Use **two terminals** (no root workspace script).

**Terminal 1 — API**

```bash
cd api
yarn prisma:generate   # first time or after schema changes
yarn start:dev
# or: npm run start:dev
```

**Terminal 2 — Web**

```bash
cd web
yarn dev
# or: npm run dev
```

### Default URLs

| Service | URL |
|---------|-----|
| Web storefront | http://localhost:3000 |
| API base | http://localhost:4001/api |
| Products (JSON) | http://localhost:4001/api/products |
| Prisma Studio | http://localhost:5555 (when running) |

### Production build

**API**

```bash
cd api
yarn build        # prisma generate + nest build
yarn start:prod   # node dist/main
```

**Web**

```bash
cd web
yarn build
yarn start
```

---

## All commands reference

### API (`api/`)

| Command | Description |
|---------|-------------|
| `yarn install` | Install dependencies |
| `yarn prisma:generate` | Generate Prisma client → `src/generated/prisma` |
| `yarn db:push` | Push `schema.prisma` to PostgreSQL |
| `yarn db:seed` | Seed colors, sizes, products (destructive to catalog) |
| `yarn prisma:migrate` | Deploy migrations (`prisma migrate deploy`) |
| `yarn prisma:studio` | Open Prisma Studio |
| `yarn start:dev` | NestJS watch mode |
| `yarn build` | `prisma generate` + compile to `dist/` |
| `yarn start:prod` | Run compiled `dist/main` |
| `yarn lint` | ESLint on `src/**/*.ts` |

### Web (`web/`)

| Command | Description |
|---------|-------------|
| `yarn install` | Install dependencies |
| `yarn dev` | Next.js dev server on port **3000** |
| `yarn build` | Production build |
| `yarn start` | Start production server on port **3000** |
| `yarn lint` | Next.js ESLint |

---

## API reference

Global prefix: **`/api`**. Validation uses `class-validator` DTOs.

### Auth — `/api/auth`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/auth/register` | Public | Create account; returns `user` + `accessToken` |
| `POST` | `/auth/login` | Public | Login; returns `user` + `accessToken` |
| `GET` | `/auth/me` | JWT | Current user profile |
| `PATCH` | `/auth/me` | JWT | Update profile |

### Products — `/api/products`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/products` | Public | List products. Query: `category`, `exclude` (UUID), `limit` (1–100) |
| `GET` | `/products/:id` | Public | Product detail |

**Categories:** `CLOTHING`, `ACCESSORIES`, `FOOTWEAR`, `GROOMING`, `MAKEUP`

### Cart — `/api/cart`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/cart` | JWT | List cart items |
| `POST` | `/cart/items` | JWT | Add or increment item (`productId`, `quantity`) |
| `PATCH` | `/cart/items/:cartItemId` | JWT | Update quantity |
| `DELETE` | `/cart/items/:cartItemId` | JWT | Remove line item |

---

## Data model

PostgreSQL database: **`style_up`** (name) · PostgreSQL schema: **`style_up`** (namespace for tables).

```mermaid
erDiagram
  User ||--o{ CartItem : has
  Product ||--o{ CartItem : in
  Color ||--o{ Product : color
  Size ||--o{ Product : size

  User {
    uuid id PK
    string user_name
    string email UK
    string password_hash
    date date_of_birth
    enum gender
  }

  Product {
    uuid id PK
    string name
    enum category
    decimal price
    uuid color_id FK
    uuid size_id FK
    string product_image
  }

  Color {
    uuid id PK
    string name UK
    string hex_code
  }

  Size {
    uuid id PK
    string label UK
  }

  CartItem {
    uuid id PK
    uuid user_id FK
    uuid product_id FK
    int quantity
  }
```

---

## Sequence diagrams

### Login and authenticated request

```mermaid
sequenceDiagram
  actor User
  participant Web as Next.js (browser)
  participant API as NestJS API
  participant DB as PostgreSQL

  User->>Web: Submit login form
  Web->>API: POST /api/auth/login { email, password }
  API->>DB: find user by email
  DB-->>API: user row
  API->>API: bcrypt compare + sign JWT
  API-->>Web: { accessToken, user }
  Web->>Web: localStorage.setItem("style-up-token")

  User->>Web: Open /cart
  Web->>API: GET /api/cart (Authorization: Bearer token)
  API->>API: JwtAuthGuard validates token
  API->>DB: find cart items for userId
  DB-->>API: cart rows + products
  API-->>Web: { items: [...] }
  Web-->>User: Render cart
```

### Add to cart

```mermaid
sequenceDiagram
  actor User
  participant Web as Next.js
  participant API as NestJS API
  participant DB as PostgreSQL

  User->>Web: Click "Add to cart"
  Web->>API: POST /api/cart/items { productId, quantity }
  API->>DB: find product
  API->>DB: upsert or create cart_item
  DB-->>API: cart line
  API-->>Web: updated item
  Web->>Web: refreshCart()
  Web-->>User: Updated cart badge
```

### Shop page (server-rendered catalog)

```mermaid
sequenceDiagram
  actor User
  participant Web as Next.js Server
  participant API as NestJS API
  participant DB as PostgreSQL

  User->>Web: GET /shop
  Web->>API: GET /api/products (server fetch, no JWT)
  API->>DB: product.findMany + color + size
  DB-->>API: rows
  API-->>Web: ProductDto[]
  Web-->>User: HTML with product grid
```

### Analyze flow (client-side ML)

```mermaid
sequenceDiagram
  actor User
  participant Web as AnalyzeView (browser)
  participant MP as MediaPipe
  participant API as NestJS API

  User->>Web: Upload photo / start camera
  Web->>MP: FaceLandmarker + PoseLandmarker
  MP-->>Web: landmarks
  Web->>Web: StyleDetector + recommendations
  opt Logged in + clothing suggestions
    Web->>API: GET /api/products?category=CLOTHING&limit=6
    API-->>Web: products
  end
  Web-->>User: Face/body type cards + product links
```

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| `Cannot find module '../generated/prisma/client'` | Prisma client not generated | `cd api && yarn prisma:generate` |
| `DATABASE_URL is not set` / connection refused | Wrong `.env` or Postgres not running | Check `api/.env`; start PostgreSQL; verify port in pgAdmin |
| Password auth failed | Credentials mismatch | Align `api/.env` with pgAdmin connection |
| `DATABASE_URL` parse error | Special chars in password (`@`, `#`) | URL-encode password or use `PG_*` vars only |
| CORS error in browser | `CORS_ORIGIN` wrong | Set `CORS_ORIGIN=http://localhost:3000` |
| Empty shop | DB not seeded | `cd api && yarn db:push && yarn db:seed` |
| Cart 401 | Not logged in or expired token | Login again; check `localStorage` token |
| Seed slow / fails network | DummyJSON unreachable | Seed falls back to synthetic data; check logs |

---

## Security notes

- Do **not** commit `api/.env`, `web/.env.local`, or any file containing real passwords or `JWT_SECRET`.
- Change `JWT_SECRET` for any shared or production deployment.
- JWT is stored in `localStorage` (demo pattern); consider httpOnly cookies for production hardening.
- Product and auth endpoints use standard validation; cart routes always require authentication.

---

## Key entry points (when you are lost)

| File | Why it matters |
|------|----------------|
| `api/src/main.ts` | CORS, global `/api` prefix, validation pipe |
| `api/src/app.module.ts` | Module imports (auth, cart, products, prisma) |
| `api/src/shared/config/env.ts` | Env var names and `DATABASE_URL` composition |
| `api/prisma/schema.prisma` | Database models and `style_up` schema |
| `api/prisma.config.ts` | Prisma CLI datasource + seed command |
| `web/src/lib/api.ts` | Client HTTP + JWT attachment |
| `web/src/shared/config/env.ts` | `NEXT_PUBLIC_API_URL` |
| `web/src/app/layout.tsx` | Root providers and layout |

---

## License

Private project (`"private": true` in package manifests). Add a license file if you intend to open-source.
