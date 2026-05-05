import "dotenv/config";
import { defineConfig } from "prisma/config";

/** Lets `prisma generate` run without a real .env; use DATABASE_URL for migrate/push/runtime. */
const datasourceUrl =
  process.env.DATABASE_URL ??
  `postgresql://${process.env.PG_DATABASE_USER ?? "postgres"}:${process.env.PG_DATABASE_PASSWORD ?? "postgres"}@${process.env.PG_DATABASE_HOST ?? "127.0.0.1"}:${process.env.PG_DATABASE_PORT ?? "5432"}/${process.env.PG_DATABASE_NAME ?? "postgres"}`;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "npx tsx prisma/seed.ts",
  },
  datasource: {
    url: datasourceUrl,
  },
});
