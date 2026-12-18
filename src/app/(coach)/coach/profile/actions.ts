"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { failed, issuesToFields, type FormState } from "@/lib/forms";
import { defaultSport } from "@/lib/reference-data";
import { hasFile, storeUpload, UploadError } from "@/lib/uploads";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters.`)
    .transform((s) => s || null);

const ProfileSchema = z.object({
  firstName: z.string().trim().min(1, "Required.").max(60),
  lastName: z.string().trim().min(1, "Required.").max(60),
  phone: z
    .string()
    .trim()
    .max(20)
    .refine((s) => !s || /^[+\d][\d\s()-]{5,}$/.test(s), "Enter a phone number, or leave it blank.")
    .transform((s) => s || null),
  localityId: z.string().min(1, "Pick your suburb from the list."),
  travelRadiusKm: z.coerce.number().int().min(1, "At least 1 km.").max(300, "At most 300 km."),
  experienceYears: z
    .string()
    .trim()
    .transform((s) => (s ? Number(s) : null))
    .refine((n) => n === null || (Number.isInteger(n) && n >= 0 && n <= 70), "Whole years, 0–70."),
  experienceSummary: optionalText(1000),
  availability: optionalText(300),
  bio: optionalText(1500),
});

export async function saveCoachProfile(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireRole("COACH");
  const parsed = ProfileSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return failed(form, "Check the highlighted fields.", issuesToFields(parsed.error.issues));
  const data = parsed.data;

  const existing = await prisma.coachProfile.findUnique({ where: { userId: user.id } });
  const sportId = existing?.sportId ?? (await defaultSport()).id;

  if (!(await prisma.locality.findUnique({ where: { id: data.localityId } }))) {
    return failed(form, "Check the highlighted fields.", { localityId: "Pick your suburb from the list." });
  }

  // Only ids that belong to this sport; anything else in the form is ignored.
  const [ageGroups, levels] = await Promise.all([
    prisma.ageGroup.findMany({ where: { sportId, id: { in: form.getAll("ageGroupIds").map(String) } }, select: { id: true } }),
    prisma.competitionLevel.findMany({ where: { sportId, id: { in: form.getAll("levelIds").map(String) } }, select: { id: true } }),
  ]);

  const fields = { ...data, visible: form.get("visible") === "on" };
  await prisma.$transaction(async (tx) => {
    const profile = await tx.coachProfile.upsert({
      where: { userId: user.id },
      create: { ...fields, userId: user.id, sportId },
      update: fields,
    });
    await tx.coachAgeGroup.deleteMany({ where: { coachId: profile.id } });
    await tx.coachLevel.deleteMany({ where: { coachId: profile.id } });
    if (ageGroups.length) {
      await tx.coachAgeGroup.createMany({ data: ageGroups.map((g) => ({ coachId: profile.id, ageGroupId: g.id })) });
    }
    if (levels.length) {
      await tx.coachLevel.createMany({ data: levels.map((l) => ({ coachId: profile.id, levelId: l.id })) });
    }
  });

  revalidatePath("/coach", "layout");
  if (!existing) redirect("/coach/profile?created=1#accreditations");
  return { ok: "Profile saved.", nonce: Date.now() };
}

const AccreditationSchema = z.object({
  levelId: z.string().min(1, "Choose a qualification."),
  reference: optionalText(80),
  awardedOn: z
    .string()
    .trim()
    .transform((s) => (s ? new Date(s) : null))
    .refine((d) => d === null || (!Number.isNaN(d.getTime()) && d <= new Date()), "Enter a date that isn't in the future."),
});

export async function addAccreditation(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireRole("COACH");
  const profile = await prisma.coachProfile.findUnique({ where: { userId: user.id } });
  if (!profile) return failed(form, "Save your profile first.");

  const parsed = AccreditationSchema.safeParse({
    levelId: form.get("levelId") ?? "",
    reference: form.get("reference") ?? "",
    awardedOn: form.get("awardedOn") ?? "",
  });
  if (!parsed.success) return failed(form, "Check the highlighted fields.", issuesToFields(parsed.error.issues));

  const level = await prisma.accreditationLevel.findFirst({
    where: { id: parsed.data.levelId, type: { sportId: profile.sportId } },
  });
  if (!level) return failed(form, "Choose a qualification from the list.");
  if (await prisma.coachAccreditation.findUnique({ where: { coachId_levelId: { coachId: profile.id, levelId: level.id } } })) {
    return failed(form, "You've already added that qualification. Remove it first to replace the evidence.");
  }

  const file = form.get("evidence");
  let evidenceUploadId: string | null = null;
  if (hasFile(file)) {
    try {
      evidenceUploadId = (await storeUpload(user.id, file)).id;
    } catch (error) {
      if (error instanceof UploadError) return failed(form, error.message, { evidence: error.message });
      throw error;
    }
  }

  await prisma.coachAccreditation.create({
    data: {
      coachId: profile.id,
      levelId: level.id,
      reference: parsed.data.reference,
      awardedOn: parsed.data.awardedOn,
      evidenceUploadId,
    },
  });
  revalidatePath("/coach/profile");
  return { ok: `${level.name} added. Our team will check it shortly.`, nonce: Date.now() };
}

export async function removeAccreditation(form: FormData) {
  const user = await requireRole("COACH");
  const id = String(form.get("id") ?? "");
  const acc = await prisma.coachAccreditation.findFirst({
    where: { id, coach: { userId: user.id } },
  });
  if (!acc) return;
  await prisma.$transaction(async (tx) => {
    await tx.coachAccreditation.delete({ where: { id: acc.id } });
    // Evidence belongs to the claim; without it there's no reason to keep it.
    if (acc.evidenceUploadId) await tx.upload.delete({ where: { id: acc.evidenceUploadId } });
  });
  revalidatePath("/coach/profile");
}
