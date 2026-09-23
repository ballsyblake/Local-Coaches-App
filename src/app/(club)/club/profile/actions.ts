"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isValidEmail, normalizeEmail, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { failed, issuesToFields, type FormState } from "@/lib/forms";
import { clubForUser } from "@/lib/profiles";
import { defaultSport } from "@/lib/reference-data";

const ClubSchema = z.object({
  name: z.string().trim().min(2, "Required.").max(120),
  localityId: z.string().min(1, "Pick the club's suburb from the list."),
  about: z.string().trim().max(1500).transform((s) => s || null),
  contactName: z.string().trim().min(2, "Required.").max(80),
  contactEmail: z
    .string()
    .trim()
    .transform(normalizeEmail)
    .refine(isValidEmail, "Enter a valid email address."),
  contactPhone: z
    .string()
    .trim()
    .max(20)
    .refine((s) => !s || /^[+\d][\d\s()-]{5,}$/.test(s), "Enter a phone number, or leave it blank.")
    .transform((s) => s || null),
});

/**
 * Changing a verified club's name or suburb sends it back to the verification
 * queue: what was verified was a specific club, and a rename could be another.
 */
export async function saveClub(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireRole("CLUB_ADMIN");
  const parsed = ClubSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return failed(form, "Check the highlighted fields.", issuesToFields(parsed.error.issues));
  const data = parsed.data;
  if (!(await prisma.locality.findUnique({ where: { id: data.localityId } }))) {
    return failed(form, "Check the highlighted fields.", { localityId: "Pick the club's suburb from the list." });
  }

  const existing = await clubForUser(user.id);
  const sportId = existing?.sportId ?? (await defaultSport()).id;
  const levels = await prisma.competitionLevel.findMany({
    where: { sportId, id: { in: form.getAll("levelIds").map(String) } },
    select: { id: true },
  });

  const identityChanged = existing && (existing.name !== data.name || existing.localityId !== data.localityId);
  // A rejected club saving again is asking to be looked at again.
  const backToQueue = existing && (existing.status === "REJECTED" || (identityChanged && existing.status === "VERIFIED"));

  await prisma.$transaction(async (tx) => {
    const club = existing
      ? await tx.club.update({
          where: { id: existing.id },
          data: {
            ...data,
            ...(backToQueue ? { status: "PENDING", reviewedAt: null, reviewNote: null } : {}),
          },
        })
      : await tx.club.create({
          data: { ...data, sportId, members: { create: { userId: user.id } } },
        });
    await tx.clubLevel.deleteMany({ where: { clubId: club.id } });
    if (levels.length) await tx.clubLevel.createMany({ data: levels.map((l) => ({ clubId: club.id, levelId: l.id })) });
  });

  revalidatePath("/club", "layout");
  if (!existing) redirect("/club?created=1");
  return {
    ok: backToQueue ? "Saved. The club is back in the verification queue." : "Club saved.",
    nonce: Date.now(),
  };
}
