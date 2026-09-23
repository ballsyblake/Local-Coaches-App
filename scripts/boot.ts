/**
 * Runs before the port opens, so everything here must be quick. Anything
 * slow belongs beside the server in docker-entrypoint.sh, not in front of it.
 *
 *   1. Apply pending migrations.
 *   2. Sync reference data (a single query when nothing changed).
 *   3. Load the sample localities if the table is empty, so a fresh deploy can
 *      create a profile at all. Import the full list with
 *      `npm run localities:import`.
 *   4. Make every ADMIN_EMAILS address an admin, printing a sign-in link for
 *      any that has no live session (or all of them when ADMIN_LINK is set).
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "../generated/prisma/client.ts";
import { createAdapter } from "../src/lib/adapter.ts";
import { issueLoginToken, signInUrl } from "../src/lib/tokens.ts";
import { migrate } from "./migrate.ts";
import { syncReference } from "./sync-reference.ts";
import { importLocalities } from "./import-localities.ts";

async function bootstrapAdmins(db: PrismaClient) {
  const emails = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const forceLink = Boolean(process.env.ADMIN_LINK);

  for (const email of emails) {
    const existing = await db.user.findUnique({
      where: { email },
      include: { coachProfile: { select: { id: true } }, clubMemberships: { select: { clubId: true } } },
    });
    // An admin reviews coaches and clubs; being one of them as well would mean
    // approving yourself. Refuse loudly rather than silently mixing roles.
    if (existing && existing.role !== "ADMIN" && (existing.coachProfile || existing.clubMemberships.length)) {
      console.warn(`[admin] ${email} already has a ${existing.role} profile; not promoting`);
      continue;
    }
    const user = await db.user.upsert({
      where: { email },
      create: { email, role: "ADMIN" },
      update: { role: "ADMIN", active: true },
    });
    const live = await db.session.count({ where: { userId: user.id, expiresAt: { gt: new Date() } } });
    if (live && !forceLink) {
      console.log(`[admin] ${email} has an active session; no link needed`);
      continue;
    }
    const token = await issueLoginToken(db, user.id, 60 * 24);
    console.log(`[admin] sign-in link for ${email} (24h): ${signInUrl(token)}`);
  }
}

async function main() {
  await migrate();
  const db = new PrismaClient({ adapter: createAdapter() });
  try {
    await syncReference(db);
    if ((await db.locality.count()) === 0) {
      const csv = readFileSync(path.join(process.cwd(), "prisma", "data", "localities-sample.csv"), "utf8");
      console.log(`[localities] loaded ${await importLocalities(db, csv)} sample rows`);
    }
    await bootstrapAdmins(db);
  } finally {
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error("[boot] failed:", error);
  process.exit(1);
});
