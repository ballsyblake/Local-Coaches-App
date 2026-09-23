/**
 * Fictional demo data for local development: two clubs, a handful of coaches
 * and vacancies, all at example.com. Refuses to run against a hosted database —
 * demo accounts in production would be real accounts anyone could be sent.
 *
 *   npm run db:seed
 */
import "dotenv/config";
import { PrismaClient } from "../generated/prisma/client.ts";
import { createAdapter, isRemoteDatabase } from "../src/lib/adapter.ts";

if (isRemoteDatabase()) {
  console.error("[seed] refusing to seed demo data into a hosted database");
  process.exit(1);
}

const db = new PrismaClient({ adapter: createAdapter() });

async function main() {
  const sport = await db.sport.findUniqueOrThrow({ where: { slug: "football" } });
  const loc = async (name: string) => db.locality.findFirstOrThrow({ where: { name } });
  const age = async (slug: string) => db.ageGroup.findFirstOrThrow({ where: { sportId: sport.id, slug } });
  const comp = async (slug: string) => db.competitionLevel.findFirstOrThrow({ where: { sportId: sport.id, slug } });
  const acc = async (slug: string) => db.accreditationLevel.findFirstOrThrow({ where: { slug, type: { sportId: sport.id } } });

  const clubs = [
    { email: "club.north@example.com", name: "Northside Rovers FC", suburb: "Chermside", status: "VERIFIED" as const },
    { email: "club.bay@example.com", name: "Bayside United", suburb: "Wynnum", status: "PENDING" as const },
  ];
  for (const c of clubs) {
    const user = await db.user.upsert({ where: { email: c.email }, create: { email: c.email, role: "CLUB_ADMIN" }, update: {} });
    if (await db.clubMembership.findFirst({ where: { userId: user.id } })) continue;
    await db.club.create({
      data: {
        sportId: sport.id,
        name: c.name,
        localityId: (await loc(c.suburb)).id,
        contactName: "Club Secretary",
        contactEmail: c.email,
        status: c.status,
        members: { create: { userId: user.id } },
        levels: { create: [{ levelId: (await comp("community")).id }] },
      },
    });
  }

  const north = await db.club.findFirstOrThrow({ where: { name: "Northside Rovers FC" } });
  if ((await db.vacancy.count({ where: { clubId: north.id } })) === 0) {
    const start = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
    await db.vacancy.createMany({
      data: [
        { clubId: north.id, title: "U12 Girls Head Coach", ageGroupId: (await age("u12-u13")).id, levelId: (await comp("community")).id, compensation: "VOLUNTEER", localityId: north.localityId, startDate: start, requiredAccreditationId: (await acc("skill-training-certificate")).id },
        { clubId: north.id, title: "Senior Men Assistant Coach", ageGroupId: (await age("senior")).id, levelId: (await comp("state-league")).id, compensation: "PAID", localityId: north.localityId, startDate: start, requiredAccreditationId: (await acc("c-diploma")).id },
        { clubId: north.id, title: "U8 Mixed Coach", ageGroupId: (await age("u6-u8")).id, levelId: (await comp("social")).id, compensation: "VOLUNTEER", localityId: north.localityId, startDate: start },
      ],
    });
  }

  const coaches = [
    { email: "coach.alex@example.com", first: "Alex", last: "Nguyen", suburb: "Aspley", radius: 15, levels: [["c-diploma", "VERIFIED"]], ages: ["senior", "u17-u18"] },
    { email: "coach.sam@example.com", first: "Sam", last: "Taylor", suburb: "Nundah", radius: 10, levels: [["skill-training-certificate", "PENDING"]], ages: ["u9-u11", "u12-u13"] },
    { email: "coach.jo@example.com", first: "Jo", last: "Patel", suburb: "Southport", radius: 25, levels: [["b-diploma", "VERIFIED"]], ages: ["senior"] },
  ] as const;
  for (const c of coaches) {
    const user = await db.user.upsert({ where: { email: c.email }, create: { email: c.email, role: "COACH" }, update: {} });
    if (await db.coachProfile.findUnique({ where: { userId: user.id } })) continue;
    await db.coachProfile.create({
      data: {
        userId: user.id,
        sportId: sport.id,
        firstName: c.first,
        lastName: c.last,
        localityId: (await loc(c.suburb)).id,
        travelRadiusKm: c.radius,
        experienceYears: 4,
        bio: "Fictional demo coach.",
        preferredAgeGroups: { create: await Promise.all(c.ages.map(async (a) => ({ ageGroupId: (await age(a)).id }))) },
        accreditations: {
          create: await Promise.all(c.levels.map(async ([l, s]) => ({ levelId: (await acc(l)).id, status: s }))),
        },
      },
    });
  }
  console.log("[seed] demo data ready. Sign in as any *@example.com address above; links print to the console.");
}

main().finally(() => db.$disconnect());
