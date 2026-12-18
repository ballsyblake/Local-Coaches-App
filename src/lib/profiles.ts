import "server-only";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";

/** The signed-in coach's profile, or off to create one. */
export async function requireCoachProfile() {
  const user = await requireRole("COACH");
  const profile = await prisma.coachProfile.findUnique({ where: { userId: user.id } });
  if (!profile) redirect("/coach/profile");
  return { user, profile };
}

/**
 * The club this admin manages. One club per account in the MVP; the membership
 * table already allows several admins per club.
 */
export async function clubForUser(userId: string) {
  const membership = await prisma.clubMembership.findFirst({
    where: { userId },
    include: { club: true },
    orderBy: { createdAt: "asc" },
  });
  return membership?.club ?? null;
}

export async function requireClub() {
  const user = await requireRole("CLUB_ADMIN");
  const club = await clubForUser(user.id);
  if (!club) redirect("/club/profile");
  return { user, club };
}
