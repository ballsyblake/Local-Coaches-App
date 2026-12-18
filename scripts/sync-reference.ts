/**
 * Brings sports, accreditation ladders, age groups and competition levels up
 * to what prisma/reference.ts ships. Additive: matched on slug, existing names
 * left as an admin may have edited them, nothing deleted.
 *
 * On Turso every upsert is a network round trip, so a fingerprint of the
 * shipped data in `Meta` lets an unchanged boot skip the lot in one query.
 */
import { createHash } from "node:crypto";
import type { PrismaClient } from "../generated/prisma/client.ts";
import { SPORTS } from "../prisma/reference.ts";

const META_KEY = "reference-fingerprint";

export async function syncReference(db: PrismaClient) {
  const fingerprint = createHash("sha256").update(JSON.stringify(SPORTS)).digest("hex");
  const seen = await db.meta.findUnique({ where: { key: META_KEY } });
  if (seen?.value === fingerprint) {
    console.log("[reference] unchanged");
    return;
  }

  for (const s of SPORTS) {
    const sport = await db.sport.upsert({
      where: { slug: s.slug },
      create: { slug: s.slug, name: s.name },
      update: {},
    });
    for (const [i, a] of s.accreditations.entries()) {
      const type = await db.accreditationType.upsert({
        where: { sportId_slug: { sportId: sport.id, slug: a.slug } },
        create: { sportId: sport.id, slug: a.slug, name: a.name, sortOrder: i },
        update: {},
      });
      for (const l of a.levels) {
        await db.accreditationLevel.upsert({
          where: { typeId_slug: { typeId: type.id, slug: l.slug } },
          create: { typeId: type.id, slug: l.slug, name: l.name, rank: l.rank },
          update: {},
        });
      }
    }
    for (const [i, g] of s.ageGroups.entries()) {
      await db.ageGroup.upsert({
        where: { sportId_slug: { sportId: sport.id, slug: g.slug } },
        create: { sportId: sport.id, slug: g.slug, name: g.name, sortOrder: i },
        update: {},
      });
    }
    for (const c of s.competitionLevels) {
      await db.competitionLevel.upsert({
        where: { sportId_slug: { sportId: sport.id, slug: c.slug } },
        create: { sportId: sport.id, slug: c.slug, name: c.name, rank: c.rank },
        update: {},
      });
    }
  }

  await db.meta.upsert({
    where: { key: META_KEY },
    create: { key: META_KEY, value: fingerprint },
    update: { value: fingerprint },
  });
  console.log("[reference] synced");
}
