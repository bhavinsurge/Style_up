/**
 * Client-safe config (NEXT_PUBLIC_* only). Aligns with aqntx-web-style shared config.
 */
export const ENV = {
  NEXT_PUBLIC_API_URL:
    process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4001/api",
} as const;
