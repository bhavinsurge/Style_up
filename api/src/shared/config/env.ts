import * as dotenv from "dotenv";

dotenv.config();

export const ENV = {
  APP_ENV: process.env.APP_ENV ?? process.env.ENV ?? "dev",
  get IS_PROD() {
    return this.APP_ENV === "prod";
  },

  PORT: parseInt(process.env.PORT ?? "4001", 10),

  PG_DATABASE_HOST: process.env.PG_DATABASE_HOST ?? "localhost",
  PG_DATABASE_USER: process.env.PG_DATABASE_USER ?? "postgres",
  PG_DATABASE_PASSWORD: process.env.PG_DATABASE_PASSWORD ?? "postgres",
  PG_DATABASE_NAME: process.env.PG_DATABASE_NAME ?? "style_up",
  PG_DATABASE_PORT: process.env.PG_DATABASE_PORT ?? "5432",

  get DATABASE_URL(): string {
    if (process.env.DATABASE_URL) {
      return process.env.DATABASE_URL;
    }
    return `postgresql://${this.PG_DATABASE_USER}:${this.PG_DATABASE_PASSWORD}@${this.PG_DATABASE_HOST}:${this.PG_DATABASE_PORT}/${this.PG_DATABASE_NAME}`;
  },

  JWT_SECRET: process.env.JWT_SECRET ?? "style-up-dev-secret-change-me",
  JWT_EXPIRATION_TIME: process.env.JWT_EXPIRES ?? process.env.JWT_EXPIRATION_TIME ?? "7d",

  /** Comma-separated list of allowed browser origins for CORS */
  CORS_ORIGIN: process.env.CORS_ORIGIN ?? "http://localhost:3000",

  get CORS_ORIGINS(): string[] {
    return this.CORS_ORIGIN.split(",")
      .map((s: string) => s.trim())
      .filter(Boolean);
  },
};
