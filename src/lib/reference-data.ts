import "server-only";

import { cache } from "react";
import { prisma } from "@/lib/db";

/**
 * The sport a new profile belongs to. The data model is multi-sport; the UI
 * isn't yet (out of scope for the MVP), so it uses the first seeded sport.
 */
export const defaultSport = cache(async () => {
  const sport = await prisma.sport.findFirst({ orderBy: { slug: "asc" } });
  if (!sport) throw new Error("No sport seeded. Run the boot script (npm run boot).");
  return sport;
});

export const sportOptions = cache(async (sportId: string) => {
  const [ageGroups, competitionLevels, accreditationTypes] = await Promise.all([
    prisma.ageGroup.findMany({ where: { sportId }, orderBy: { sortOrder: "asc" } }),
    prisma.competitionLevel.findMany({ where: { sportId }, orderBy: { rank: "asc" } }),
    prisma.accreditationType.findMany({
      where: { sportId },
      orderBy: { sortOrder: "asc" },
      include: { levels: { orderBy: { rank: "asc" } } },
    }),
  ]);
  return { ageGroups, competitionLevels, accreditationTypes };
});

export type SportOptions = Awaited<ReturnType<typeof sportOptions>>;
