"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { matchScope } from "@/lib/matches";
import type { FormState } from "@/lib/forms";

export async function sendMessage(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const matchId = String(form.get("matchId") ?? "");
  const body = String(form.get("body") ?? "").trim();
  if (!body) return { error: "Write a message first.", nonce: Date.now() };
  if (body.length > 4000) return { error: "Keep it under 4,000 characters.", values: { body }, nonce: Date.now() };

  const match = await prisma.match.findFirst({ where: { id: matchId, ...matchScope(user) }, select: { id: true } });
  if (!match) return { error: "This conversation is no longer available.", nonce: Date.now() };

  await prisma.message.create({ data: { matchId: match.id, senderId: user.id, body } });
  revalidatePath(`/matches/${match.id}`);
  return { nonce: Date.now() };
}
