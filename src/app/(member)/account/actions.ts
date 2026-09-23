"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { deleteAccount } from "@/lib/accounts";
import { endSession, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { FormState } from "@/lib/forms";

export async function setNotifications(form: FormData) {
  const user = await requireUser();
  await prisma.user.update({ where: { id: user.id }, data: { notifyByEmail: form.get("notify") === "on" } });
  revalidatePath("/account");
}

export async function deleteMyAccount(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  if (String(form.get("confirm") ?? "").trim().toLowerCase() !== user.email) {
    return { error: "Type your email address exactly to confirm.", nonce: Date.now() };
  }
  // Admins are recreated from ADMIN_EMAILS on the next boot; deleting one here
  // would only confuse. Remove the address from ADMIN_EMAILS instead.
  if (user.role === "ADMIN") {
    return { error: "Admin accounts are managed through ADMIN_EMAILS.", nonce: Date.now() };
  }
  await deleteAccount(user.id);
  await endSession();
  redirect("/?deleted=1");
}
