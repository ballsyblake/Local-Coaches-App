import "server-only";

import { prisma } from "@/lib/db";

/**
 * Permanent deletion, straight away (Privacy Act: people can ask to be
 * forgotten, and there's no reason to keep anything).
 *
 * The user row's cascades take their sessions, uploads, coach profile and
 * accreditations, interests, matches and messages. A club goes with its last
 * admin — nobody would be left to answer for it — along with its vacancies
 * and every match on them. A club with other admins stays; only this person
 * leaves it.
 *
 * Audit rows keep the decision and lose the actor (SET NULL).
 */
export async function deleteAccount(userId: string) {
  await prisma.$transaction(async (tx) => {
    const memberships = await tx.clubMembership.findMany({ where: { userId } });
    for (const m of memberships) {
      const others = await tx.clubMembership.count({ where: { clubId: m.clubId, userId: { not: userId } } });
      if (others === 0) await tx.club.delete({ where: { id: m.clubId } });
    }
    await tx.user.delete({ where: { id: userId } });
  });
}
