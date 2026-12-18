import "dotenv/config";
import { defineConfig } from "prisma/config";
import { databaseUrl } from "./src/lib/adapter.ts";

/**
 * Used by `prisma generate`, `prisma studio` and `prisma migrate diff` only.
 * Applying migrations goes through scripts/migrate.ts, because the Prisma CLI's
 * own engine rejects a libsql:// URL.
 */
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: databaseUrl() },
});
