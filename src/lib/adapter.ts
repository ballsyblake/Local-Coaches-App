/**
 * Picks the database driver from DATABASE_URL: a libsql://, https:// or wss://
 * URL is hosted Turso, anything else a local SQLite file. Same SQL either way.
 *
 * No "server-only" and no `@/` imports, so the Prisma CLI and the scripts in
 * scripts/ can import it too.
 */
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaLibSql } from "@prisma/adapter-libsql";

export function databaseUrl() {
  // `||`: a variable left blank in a host dashboard arrives as "".
  return process.env.DATABASE_URL || "file:./prisma/dev.db";
}

export function isRemoteDatabase(url = databaseUrl()) {
  return /^(libsql|https|wss):/.test(url);
}

export function createAdapter() {
  const url = databaseUrl();
  if (isRemoteDatabase(url)) {
    const authToken = process.env.TURSO_AUTH_TOKEN;
    if (!authToken) {
      throw new Error("DATABASE_URL is a hosted database but TURSO_AUTH_TOKEN is not set.");
    }
    return new PrismaLibSql({ url, authToken });
  }
  return new PrismaBetterSqlite3({ url });
}
