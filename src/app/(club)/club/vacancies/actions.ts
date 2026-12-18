"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { failed, issuesToFields, type FormState } from "@/lib/forms";
import { expressInterest } from "@/lib/interest";
import { requireClub } from "@/lib/profiles";

const VacancySchema = z.object({
  title: z.string().trim().min(3, "Required.").max(120),
  ageGroupId: z.string().min(1, "Choose an age group."),
  levelId: z.string().min(1, "Choose a level."),
  compensation: z.enum(["PAID", "VOLUNTEER", "EITHER"], { message: "Choose one." }),
  requiredAccreditationId: z.string().transform((s) => s || null),
  localityId: z.string().min(1, "Pick a suburb from the list."),
  startDate: z
    .string()
    .min(1, "Required.")
    .transform((s) => new Date(s))
    .refine((d) => !Number.isNaN(d.getTime()), "Enter a date."),
  description: z.string().trim().max(3000).transform((s) => s || null),
});

/** Create or edit. Only a verified club may; the check is here, not just in the UI. */
export async function saveVacancy(_prev: FormState, form: FormData): Promise<FormState> {
  const { club } = await requireClub();
  if (club.status !== "VERIFIED") return failed(form, "Your club must be verified before it can post vacancies.");

  const parsed = VacancySchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return failed(form, "Check the highlighted fields.", issuesToFields(parsed.error.issues));
  const data = parsed.data;

  // Every reference must belong to this club's sport, whatever the form sent.
  const [ageGroup, level, accreditation, locality] = await Promise.all([
    prisma.ageGroup.findFirst({ where: { id: data.ageGroupId, sportId: club.sportId } }),
    prisma.competitionLevel.findFirst({ where: { id: data.levelId, sportId: club.sportId } }),
    data.requiredAccreditationId
      ? prisma.accreditationLevel.findFirst({ where: { id: data.requiredAccreditationId, type: { sportId: club.sportId } } })
      : Promise.resolve(true),
    prisma.locality.findUnique({ where: { id: data.localityId } }),
  ]);
  if (!ageGroup || !level || !accreditation || !locality) {
    return failed(form, "One of the choices isn't valid. Please pick again from the lists.");
  }

  const id = String(form.get("id") ?? "");
  if (id) {
    const updated = await prisma.vacancy.updateMany({ where: { id, clubId: club.id }, data });
    if (updated.count !== 1) return failed(form, "That vacancy no longer exists.");
    revalidatePath(`/club/vacancies/${id}`);
    return { ok: "Vacancy saved.", nonce: Date.now() };
  }
  const vacancy = await prisma.vacancy.create({ data: { ...data, clubId: club.id } });
  revalidatePath("/club", "layout");
  redirect(`/club/vacancies/${vacancy.id}`);
}

/**
 * Filling or closing is always allowed — a club that has lost its verification
 * should still be able to take a role down. Reopening needs verification.
 */
export async function setVacancyStatus(form: FormData) {
  const { club } = await requireClub();
  const id = String(form.get("id") ?? "");
  const status = String(form.get("status") ?? "");
  if (!["OPEN", "FILLED", "CLOSED"].includes(status)) return;
  if (status === "OPEN" && club.status !== "VERIFIED") return;
  await prisma.vacancy.updateMany({
    where: { id, clubId: club.id },
    data: { status: status as "OPEN" | "FILLED" | "CLOSED" },
  });
  revalidatePath(`/club/vacancies/${id}`);
  revalidatePath("/club", "layout");
}

/**
 * The club's side of the double opt-in, from either the coach's profile or the
 * list of coaches who flagged a vacancy.
 */
export async function clubExpressInterest(form: FormData) {
  const { user, club } = await requireClub();
  if (club.status !== "VERIFIED") return;
  const coachId = String(form.get("coachId") ?? "");
  const vacancyId = String(form.get("vacancyId") ?? "");

  const [vacancy, coach, coachAsked] = await Promise.all([
    prisma.vacancy.findFirst({ where: { id: vacancyId, clubId: club.id, status: "OPEN" } }),
    prisma.coachProfile.findUnique({ where: { id: coachId }, select: { id: true, visible: true } }),
    prisma.interest.findUnique({
      where: { coachId_vacancyId_side: { coachId, vacancyId, side: "COACH" } },
    }),
  ]);
  // A hidden coach can still be answered if they came to this vacancy first.
  if (!vacancy || !coach || (!coach.visible && !coachAsked)) return;

  const outcome = await expressInterest({ side: "CLUB", coachId, vacancyId, byUserId: user.id });
  revalidatePath(`/club/vacancies/${vacancyId}`);
  revalidatePath(`/coaches/${coachId}`);
  if (outcome.matchId) redirect(`/matches/${outcome.matchId}`);
}
