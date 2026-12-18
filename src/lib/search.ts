import "server-only";

import { prisma } from "@/lib/db";
import { boundingBox, distanceKm, type Point } from "@/lib/geo";
import { isVerifiedCoach, meetsRequirement } from "@/lib/matching";
import type { Compensation, Prisma } from "@prisma-client";

/** Enough for a page of results; the box query is indexed either way. */
const MAX_RESULTS = 100;

function inBox(p: Point, km: number): Prisma.LocalityWhereInput {
  const b = boundingBox(p, km);
  return { lat: { gte: b.minLat, lte: b.maxLat }, lng: { gte: b.minLng, lte: b.maxLng } };
}

export type VacancyFilters = {
  origin: Point;
  radiusKm: number;
  ageGroupId?: string;
  levelId?: string;
  compensation?: "PAID" | "VOLUNTEER";
  /** Only vacancies whose required accreditation the coach already holds (verified). */
  eligibleOnly?: boolean;
};

export async function searchVacancies(
  f: VacancyFilters,
  held: { typeId: string; rank: number; status: string }[],
) {
  const compensation: Compensation[] | undefined = f.compensation ? [f.compensation, "EITHER"] : undefined;
  const rows = await prisma.vacancy.findMany({
    where: {
      status: "OPEN",
      // A club whose verification is later withdrawn stops appearing at once.
      club: { status: "VERIFIED" },
      locality: inBox(f.origin, f.radiusKm),
      ...(f.ageGroupId && { ageGroupId: f.ageGroupId }),
      ...(f.levelId && { levelId: f.levelId }),
      ...(compensation && { compensation: { in: compensation } }),
    },
    include: {
      club: { select: { id: true, name: true } },
      locality: true,
      ageGroup: true,
      level: true,
      requiredAccreditation: { include: { type: true } },
    },
    orderBy: { startDate: "asc" },
    take: MAX_RESULTS * 3,
  });

  return rows
    .map((v) => ({
      ...v,
      distanceKm: distanceKm(f.origin, v.locality),
      eligible: meetsRequirement(held, v.requiredAccreditation),
    }))
    .filter((v) => v.distanceKm <= f.radiusKm && (!f.eligibleOnly || v.eligible))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, MAX_RESULTS);
}

export type CoachFilters = {
  origin: Point;
  radiusKm: number;
  ageGroupId?: string;
  levelId?: string;
  /** Minimum accreditation: a verified level on the same ladder at or above it. */
  accreditationLevelId?: string;
  verifiedOnly?: boolean;
};

/**
 * Coaches within `radiusKm` of the origin who are also willing to travel that
 * far — a coach in the next city who said 10 km isn't a lead, however close
 * the search radius reaches.
 *
 * Selects no contact fields. Contact details are only ever read on the match
 * page, so a slip in a search template can't leak them.
 */
export async function searchCoaches(f: CoachFilters) {
  const required = f.accreditationLevelId
    ? await prisma.accreditationLevel.findUnique({ where: { id: f.accreditationLevelId } })
    : null;

  const rows = await prisma.coachProfile.findMany({
    where: {
      visible: true,
      user: { active: true },
      locality: inBox(f.origin, f.radiusKm),
      ...(f.ageGroupId && { preferredAgeGroups: { some: { ageGroupId: f.ageGroupId } } }),
      ...(f.levelId && { preferredLevels: { some: { levelId: f.levelId } } }),
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      travelRadiusKm: true,
      experienceYears: true,
      locality: true,
      preferredAgeGroups: { select: { ageGroup: { select: { name: true, sortOrder: true } } } },
      accreditations: {
        where: { status: { not: "REJECTED" } },
        select: { status: true, level: { select: { name: true, rank: true, typeId: true } } },
      },
    },
    take: MAX_RESULTS * 3,
  });

  return rows
    .map((c) => {
      const held = c.accreditations.map((a) => ({ typeId: a.level.typeId, rank: a.level.rank, status: a.status }));
      return {
        ...c,
        distanceKm: distanceKm(f.origin, c.locality),
        verified: isVerifiedCoach(held),
        meets: meetsRequirement(held, required),
      };
    })
    .filter(
      (c) =>
        c.distanceKm <= f.radiusKm &&
        c.distanceKm <= c.travelRadiusKm &&
        c.meets &&
        (!f.verifiedOnly || c.verified),
    )
    .sort((a, b) => Number(b.verified) - Number(a.verified) || a.distanceKm - b.distanceKm)
    .slice(0, MAX_RESULTS);
}
