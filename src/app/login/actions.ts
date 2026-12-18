"use server";

import { requestSignIn, signUp } from "@/lib/auth";

export type LinkFormState = {
  sent?: boolean;
  error?: string;
  devLink?: string;
  email?: string;
  role?: string;
};

export async function signInAction(_prev: LinkFormState, form: FormData): Promise<LinkFormState> {
  const email = String(form.get("email") ?? "");
  const result = await requestSignIn(email);
  if (!result.ok) return { error: result.error, email };
  return { sent: true, devLink: result.devLink, email };
}

export async function signUpAction(_prev: LinkFormState, form: FormData): Promise<LinkFormState> {
  const email = String(form.get("email") ?? "");
  const role = form.get("role") === "CLUB_ADMIN" ? "CLUB_ADMIN" : form.get("role") === "COACH" ? "COACH" : null;
  if (!role) return { error: "Choose whether you're a coach or a club.", email };
  if (form.get("consent") !== "on") {
    return { error: "Please confirm you've read how we handle your information.", email, role };
  }
  const result = await signUp(email, role);
  if (!result.ok) return { error: result.error, email, role };
  return { sent: true, devLink: result.devLink, email, role };
}
