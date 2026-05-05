# Style-up (Style Hub)

Style-up is a small full-stack storefront demo: catalog browsing, cart, authentication, and an **Analyze / AI Face Fit** page that runs MediaPipe-style detection in the browser. The **catalog (products, colors, sizes, images, descriptions)** is stored in PostgreSQL and served by a NestJS API. The storefront is a Next.js App Router app.

## What is in the product

- **Web (`web/`)** — Next.js 15 shop at `http://localhost:4000` by default: home, shop by category, product detail, cart, auth, analyze.
- **API (`api/`)** — NestJS app at `http://localhost:4001` by default, global prefix **`/api`** (for example products list: `GET /api/products`).
- **Database** — Prisma targets PostgreSQL. Application tables live in the **`style_up`** schema (see `api/prisma/schema.prisma`).
- **Catalog model** — `Product` rows link to master **`Color`** and **`Size`** tables (`color_id`, `size_id`), include **`description`**, and store image URLs (`product_image`, `image_url`).
- **Seeding** — `api/prisma/seed.ts` loads master colors/sizes, then fills products. If the machine can reach the network, it prefers **real title + description + thumbnail** pairs from public product JSON (DummyJSON). If that fails, it falls back to a larger synthetic catalog. Running the seed **clears cart lines and replaces** products (and master lists) — see commands below.

## Prerequisites

- Node.js 20+ recommended (project uses Next 15 / Nest 11).
- PostgreSQL reachable with a database your env points at.
- Yarn 1.x or npm (this repo has both lockfiles at the root).

## Environment

1. **API** — copy `api/.env.example` → `api/.env` and set DB + `JWT_SECRET`, `PORT`, `CORS_ORIGIN` as needed.
2. **Web** — copy `web/.env.example` → `web/.env.local` (or `.env`) so `NEXT_PUBLIC_API_URL` matches your API (default `http://localhost:4001/api`).

Do not commit real secrets.

## Install dependencies

From the **repository root** (`Style-up/`):

```bash
yarn install
# or: npm install
```

## Run development servers

From **root** (API + web together):

```bash
yarn dev
# or: npm run dev
```

Or run workspaces separately:

```bash
yarn dev:api
yarn dev:web
# or: npm run dev:api  /  npm run dev:web
```

From **`api/`**:

```bash
yarn start:dev
# or: npm run start:dev
```

From **`web/`**:

```bash
yarn dev
# or: npm run dev
```

## Production build

From **root**:

```bash
yarn build
# or: npm run build
```

From **`api/`**:

```bash
yarn build && yarn start:prod
# or: npm run build && npm run start:prod
```

From **`web/`**:

```bash
yarn build && yarn start
# or: npm run build && npm start
```

## Database and Prisma (from `api/`)

Regenerate the Prisma client after schema changes:

```bash
yarn prisma:generate
# or: npm run prisma:generate
# or: npx prisma generate
```

Apply the current schema to the database (**non-destructive** when possible; may fail if existing rows block new required columns):

```bash
yarn db:push
# or: npm run db:push
# or: npx prisma db push
```

Open Prisma Studio:

```bash
yarn prisma:studio
# or: npm run prisma:studio
```

Deploy migrations (if you use migrate in your workflow):

```bash
yarn prisma:migrate
# or: npm run prisma:migrate
```

### Seed the database (catalog + masters)

Clears **`cart_items`**, **`products`**, **`colors`**, and **`sizes`**, then reinserts masters and products:

```bash
yarn db:seed
# or: npm run db:seed
# or: npx prisma db seed
```

The seed command is configured in `api/prisma.config.ts` (`npx tsx prisma/seed.ts`).

### Reset database schema (destructive)

**Warning: this wipes the database contents** for that datasource. Use only on local/dev databases.

Prisma may block this when run from automated tools; when you run it yourself in a terminal:

```bash
cd api
npx prisma db push --force-reset
```

After a reset, run the seed again:

```bash
yarn db:seed
```

If your database was migrated manually earlier and `db push` disagrees with reality, fix drift in a dedicated migration or align the DB to `schema.prisma` before relying on seed.

## Lint

From **`api/`**:

```bash
yarn lint
# or: npm run lint
```

From **`web/`**:

```bash
yarn lint
# or: npm run lint
```

## Useful URLs (defaults)

| App | URL |
| --- | --- |
| Web | `http://localhost:4000` |
| API | `http://localhost:4001` |
| Products JSON | `http://localhost:4001/api/products` |

## Project layout

```text
Style-up/
├── api/                 # NestJS + Prisma
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── seed.ts      # DB seed (masters + products)
│   │   └── seed-data.ts # color/size lists, image helpers
│   └── src/
├── web/                 # Next.js App Router
│   └── src/
└── package.json         # workspaces + root dev/build scripts
```
