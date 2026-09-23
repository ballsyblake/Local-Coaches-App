"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { sendMailQuietly } from "@/lib/mailer";
import { appUrl } from "@/lib/tokens";

function decisionFrom(form: FormData) {
  const decision = String(form.get("decision") ?? "");
  if (decision !== "VERIFIED" && decision !== "REJECTED") return null;
  const note = String(form.get("note") ?? "").trim().slice(0, 500) || null;
  return { decision, note } as const;
}

/**
 * A person decides, every time. Rejecting needs a reason the club or coach can
 * act on; it's shown to them and emailed.
 */
export async function reviewClub(form: FormData) {
  const admin = await requireRole("ADMIN");
  const d = decisionFrom(form);
  const id = String(form.get("id") ?? "");
  if (!d || (d.decision === "REJECTED" && !d.note)) return;

  const club = await prisma.club.update({
    where: { id },
    data: { status: d.decision, reviewedAt: new Date(), reviewNote: d.note },
    include: { members: { include: { user: true } } },
  });
  await prisma.auditLog.create({
    data: { actorId: admin.id, action: `club.${d.decision.toLowerCase()}`, subjectType: "Club", subjectId: id, note: d.note },
  });
  for (const m of club.members) {
    if (!m.user.active) continue;
    await sendMailQuietly({
      to: m.user.email,
      subject: d.decision === "VERIFIED" ? `${club.name} is verified` : `We couldn't verify ${club.name}`,
      text:
        d.decision === "VERIFIED"
          ? `${club.name} is now verified on ${APP_NAME}. You can post vacancies and express interest in coaches:\n\n${appUrl()}/club`
          : `We couldn't verify ${club.name}: ${d.note}\n\nUpdate your club's details and it will be reviewed again:\n\n${appUrl()}/club/profile`,
    });
  }
  revalidatePath("/admin");
}

export async function reviewAccreditation(form: FormData) {
  const admin = await requireRole("ADMIN");
  const d = decisionFrom(form);
  const id = String(form.get("id") ?? "");
  if (!d || (d.decision === "REJECTED" && !d.note)) return;

  const acc = await prisma.coachAccreditation.update({
    where: { id },
    data: { status: d.decision, reviewedAt: new Date(), reviewNote: d.note },
    include: { level: true, coach: { include: { user: true } } },
  });
  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: `accreditation.${d.decision.toLowerCase()}`,
      subjectType: "CoachAccreditation",
      subjectId: id,
      note: d.note,
    },
  });
  if (acc.coach.user.active) {
    await sendMailQuietly({
      to: acc.coach.user.email,
      subject: d.decision === "VERIFIED" ? `Your ${acc.level.name} is verified` : `We couldn't verify your ${acc.level.name}`,
      text:
        d.decision === "VERIFIED"
          ? `Your ${acc.level.name} is verified. Clubs searching for it will now find you.\n\n${appUrl()}/coach`
          : `We couldn't verify your ${acc.level.name}: ${d.note}\n\nYou can remove it and add it again with new evidence:\n\n${appUrl()}/coach/profile#accreditations`,
    });
  }
  revalidatePath("/admin");
}

/* ------------------------------------------------------------ reference data */

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
}

/**
 * Adds and renames only. Deleting a level would orphan the coaches who hold it
 * and the vacancies that ask for it; a rename keeps every link intact.
 */
export async function addReference(form: FormData) {
  await requireRole("ADMIN");
  const kind = String(form.get("kind") ?? "");
  const parentId = String(form.get("parentId") ?? "");
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const rank = Number(form.get("rank") ?? 0) || 0;
  if (!name) return;
  const slug = slugify(name);

  // Upsert on slug: adding a name that's already there does nothing.
  if (kind === "level") {
    await prisma.accreditationLevel.upsert({
      where: { typeId_slug: { typeId: parentId, slug } },
      create: { typeId: parentId, slug, name, rank },
      update: {},
    });
  } else if (kind === "type") {
    await prisma.accreditationType.upsert({
      where: { sportId_slug: { sportId: parentId, slug } },
      create: { sportId: parentId, slug, name, sortOrder: rank },
      update: {},
    });
  } else if (kind === "age") {
    await prisma.ageGroup.upsert({
      where: { sportId_slug: { sportId: parentId, slug } },
      create: { sportId: parentId, slug, name, sortOrder: rank },
      update: {},
    });
  } else if (kind === "competition") {
    await prisma.competitionLevel.upsert({
      where: { sportId_slug: { sportId: parentId, slug } },
      create: { sportId: parentId, slug, name, rank },
      update: {},
    });
  }
  revalidatePath("/admin/reference");
}

export async function renameReference(form: FormData) {
  await requireRole("ADMIN");
  const kind = String(form.get("kind") ?? "");
  const id = String(form.get("id") ?? "");
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  if (!name) return;
  const data = { name };
  if (kind === "level") await prisma.accreditationLevel.update({ where: { id }, data });
  else if (kind === "type") await prisma.accreditationType.update({ where: { id }, data });
  else if (kind === "age") await prisma.ageGroup.update({ where: { id }, data });
  else if (kind === "competition") await prisma.competitionLevel.update({ where: { id }, data });
  revalidatePath("/admin/reference");
}
