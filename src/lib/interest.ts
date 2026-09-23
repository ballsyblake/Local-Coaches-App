import "server-only";

import { prisma } from "@/lib/db";
import { APP_NAME } from "@/lib/brand";
import { sendMailQuietly } from "@/lib/mailer";
import { appUrl } from "@/lib/tokens";
import type { InterestSide } from "@prisma-client";

export type InterestOutcome = { matchId: string | null; created: boolean };

/**
 * One side says yes to a (coach, vacancy) pair. If the other side already
 * has, the match is created in the same transaction — that is the moment
 * contact details unlock, so it must never exist without both interests.
 *
 * Callers check who may do this (a verified club, an open vacancy); this only
 * records it. Idempotent: saying yes twice changes nothing and mails nobody.
 */
export async function expressInterest(args: {
  side: InterestSide;
  coachId: string;
  vacancyId: string;
  byUserId: string;
}): Promise<InterestOutcome> {
  const other: InterestSide = args.side === "COACH" ? "CLUB" : "COACH";

  const outcome = await prisma.$transaction(async (tx) => {
    const key = { coachId_vacancyId_side: { coachId: args.coachId, vacancyId: args.vacancyId, side: args.side } };
    if (await tx.interest.findUnique({ where: key })) {
      const match = await tx.match.findUnique({
        where: { coachId_vacancyId: { coachId: args.coachId, vacancyId: args.vacancyId } },
      });
      return { matchId: match?.id ?? null, created: false };
    }
    await tx.interest.create({ data: args });
    const reciprocal = await tx.interest.findUnique({
      where: { coachId_vacancyId_side: { coachId: args.coachId, vacancyId: args.vacancyId, side: other } },
    });
    if (!reciprocal) return { matchId: null, created: true };
    const match = await tx.match.upsert({
      where: { coachId_vacancyId: { coachId: args.coachId, vacancyId: args.vacancyId } },
      create: { coachId: args.coachId, vacancyId: args.vacancyId },
      update: {},
    });
    return { matchId: match.id, created: true };
  });

  if (outcome.created) await notify(args.side, args.coachId, args.vacancyId, outcome.matchId);
  return outcome;
}

/** Take back a yes before the other side has said it. A match can't be undone this way. */
export async function withdrawInterest(side: InterestSide, coachId: string, vacancyId: string) {
  const matched = await prisma.match.findUnique({ where: { coachId_vacancyId: { coachId, vacancyId } } });
  if (matched) return false;
  await prisma.interest.deleteMany({ where: { coachId, vacancyId, side } });
  return true;
}

/**
 * Emails carry a link and no personal details: an inbox is not the place for
 * contact information the match hasn't unlocked yet, and a forwarded email
 * shouldn't leak it either.
 */
async function notify(side: InterestSide, coachId: string, vacancyId: string, matchId: string | null) {
  const [coach, vacancy] = await Promise.all([
    prisma.coachProfile.findUnique({ where: { id: coachId }, include: { user: true } }),
    prisma.vacancy.findUnique({
      where: { id: vacancyId },
      include: { club: { include: { members: { include: { user: true } } } } },
    }),
  ]);
  if (!coach || !vacancy) return;

  const clubUsers = vacancy.club.members.map((m) => m.user).filter((u) => u.active && u.notifyByEmail);
  const coachUser = coach.user.active && coach.user.notifyByEmail ? coach.user : null;
  const footer = `\n\nYou can turn these emails off on your Account page in ${APP_NAME}.`;

  if (matchId) {
    const link = `${appUrl()}/matches/${matchId}`;
    const subject = `It's a match: ${vacancy.title}`;
    if (coachUser) {
      await sendMailQuietly({
        to: coachUser.email,
        subject,
        text: `${vacancy.club.name} is interested in you for "${vacancy.title}", and you're interested too. Contact details are now shared and you can message each other:\n\n${link}${footer}`,
      });
    }
    for (const u of clubUsers) {
      await sendMailQuietly({
        to: u.email,
        subject,
        text: `A coach you're interested in for "${vacancy.title}" is interested too. Contact details are now shared and you can message each other:\n\n${link}${footer}`,
      });
    }
    return;
  }

  if (side === "COACH") {
    const link = `${appUrl()}/club/vacancies/${vacancyId}`;
    for (const u of clubUsers) {
      await sendMailQuietly({
        to: u.email,
        subject: `New interest in "${vacancy.title}"`,
        text: `A coach has expressed interest in "${vacancy.title}". Review their profile and, if you're interested too, you'll be matched:\n\n${link}${footer}`,
      });
    }
  } else if (coachUser) {
    const link = `${appUrl()}/vacancies/${vacancyId}`;
    await sendMailQuietly({
      to: coachUser.email,
      subject: `A club is interested in you`,
      text: `${vacancy.club.name} would like you for "${vacancy.title}". Have a look and, if you're interested too, you'll be matched:\n\n${link}${footer}`,
    });
  }
}
