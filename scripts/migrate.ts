/**
 * Applies pending migrations from prisma/migrations, forward only.
 *
 * Not `prisma migrate deploy`: the Prisma 7 CLI hands the URL to its own
 * engine, which rejects libsql://. This runs the same SQL through the libSQL
 * client, which speaks both `file:` and `libsql://`, and records each one in
 * `_prisma_migrations` with Prisma's checksum so the CLI's `migrate diff` and
 * `migrate status` still agree with it.
 *
 *   npm run db:deploy
 */
import "dotenv/config";
import { createHash, randomUUID } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@libsql/client";
import { databaseUrl, isRemoteDatabase } from "../src/lib/adapter.ts";

const DIR = path.join(process.cwd(), "prisma", "migrations");

export async function migrate() {
  const url = databaseUrl();
  const db = createClient({
    url,
    authToken: isRemoteDatabase(url) ? process.env.TURSO_AUTH_TOKEN : undefined,
  });

  try {
    await db.execute(`CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "checksum" TEXT NOT NULL,
      "finished_at" DATETIME,
      "migration_name" TEXT NOT NULL,
      "logs" TEXT,
      "rolled_back_at" DATETIME,
      "started_at" DATETIME NOT NULL DEFAULT current_timestamp,
      "applied_steps_count" INTEGER UNSIGNED NOT NULL DEFAULT 0
    )`);

    const done = new Set(
      (
        await db.execute(
          `SELECT migration_name FROM "_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`,
        )
      ).rows.map((r) => String(r.migration_name)),
    );

    const pending = readdirSync(DIR, { withFileTypes: true })
      .filter((d) => d.isDirectory() && existsSync(path.join(DIR, d.name, "migration.sql")))
      .map((d) => d.name)
      .sort()
      .filter((name) => !done.has(name));

    for (const name of pending) {
      const sql = readFileSync(path.join(DIR, name, "migration.sql"), "utf8");
      const checksum = createHash("sha256").update(sql).digest("hex");
      const started = Date.now();
      // Migration and its bookkeeping row commit together, so a crash can't
      // leave a half-applied schema that the next boot thinks is finished.
      await db.executeMultiple(
        `BEGIN;\n${sql}\n;INSERT INTO "_prisma_migrations" (id, checksum, finished_at, migration_name, applied_steps_count) VALUES ('${randomUUID()}', '${checksum}', current_timestamp, '${name.replace(/'/g, "''")}', 1);\nCOMMIT;`,
      );
      console.log(`[migrate] applied ${name} in ${Date.now() - started}ms`);
    }
    if (pending.length === 0) console.log("[migrate] up to date");
  } finally {
    db.close();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  migrate().catch((error) => {
    console.error("[migrate] failed:", error);
    process.exit(1);
  });
}
