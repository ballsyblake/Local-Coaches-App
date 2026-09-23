import "server-only";

import { prisma } from "@/lib/db";
import type { User } from "@prisma-client";

/** Matches the user is a party to: as the coach, or as an admin of the club. */
export function matchScope(user: Pick<User, "id" | "role">) {
  if (user.role === "COACH") return { coach: { userId: user.id } };
  if (user.role === "CLUB_ADMIN") return { vacancy: { club: { members: { some: { userId: user.id } } } } };
  // Admins verify people; they don't read their conversations.
  return { id: "__none__" };
}

/**
 * The one place contact details are read. Anybody who isn't a party gets
 * null, and the page turns that into a 404.
 */
export async function matchForUser(user: Pick<User, "id" | "role">, id: string) {
  return prisma.match.findFirst({
    where: { id, ...matchScope(user) },
    include: {
      coach: {
        select: {
          firstName: true,
          lastName: true,
          phone: true,
          locality: { select: { name: true } },
          user: { select: { email: true } },
        },
      },
      vacancy: {
        select: {
          id: true,
          title: true,
          club: { select: { name: true, contactName: true, contactEmail: true, contactPhone: true } },
        },
      },
      messages: { orderBy: { createdAt: "asc" }, include: { sender: { select: { id: true, role: true } } } },
    },
  });
}
