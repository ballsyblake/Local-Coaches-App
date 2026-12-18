"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { expressInterest, withdrawInterest } from "@/lib/interest";
import { requireCoachProfile } from "@/lib/profiles";

export async function coachExpressInterest(form: FormData) {
  const { user, profile } = await requireCoachProfile();
  const vacancyId = String(form.get("vacancyId") ?? "");
  const vacancy = await prisma.vacancy.findFirst({
    where: { id: vacancyId, status: "OPEN", club: { status: "VERIFIED" } },
  });
  if (!vacancy) return;
  const outcome = await expressInterest({ side: "COACH", coachId: profile.id, vacancyId, byUserId: user.id });
  revalidatePath(`/vacancies/${vacancyId}`);
  revalidatePath("/coach");
  if (outcome.matchId) redirect(`/matches/${outcome.matchId}`);
}

export async function coachWithdrawInterest(form: FormData) {
  const { profile } = await requireCoachProfile();
  const vacancyId = String(form.get("vacancyId") ?? "");
  await withdrawInterest("COACH", profile.id, vacancyId);
  revalidatePath(`/vacancies/${vacancyId}`);
  revalidatePath("/coach");
}
