import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { isDevMailMode, sendMail } from "@/lib/mailer";
import { APP_NAME } from "@/lib/brand";
import { hashToken, issueLoginToken, newToken, signInUrl } from "@/lib/tokens";
import type { Role, User } from "@prisma-client";

const SESSION_COOKIE = "cf_session";

/** Sessions slide forward on use; only a dormant account has to sign in again. */
const SESSION_IDLE_DAYS = Number(process.env.SESSION_IDLE_DAYS || 30);

/** Emailed links are short-lived; the inbox is the weak point. */
const EMAIL_LINK_TTL_MINUTES = Number(process.env.EMAIL_LINK_TTL_MINUTES || 20);

/** Stops a repeated submit from flooding somebody's inbox. */
const RESEND_COOLDOWN_SECONDS = 60;

/** Only refresh the stored expiry this often, so reads don't all become writes. */
const SLIDE_EVERY_MS = 60 * 60 * 1000;

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string) {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
}

/**
 * Dev convenience: with no mail provider, the sign-in link is shown on the page
 * so the app is usable locally. Never in production — a link handed to the
 * browser is a way into whichever account the email belongs to.
 */
export function canRevealLink() {
  return isDevMailMode() && process.env.NODE_ENV !== "production";
}

export type LinkResult = { ok: true; devLink?: string } | { ok: false; error: string };

async function sendLink(user: User, next?: string): Promise<LinkResult> {
  const recent = await prisma.loginToken.findFirst({
    where: {
      userId: user.id,
      usedAt: null,
      createdAt: { gt: new Date(Date.now() - RESEND_COOLDOWN_SECONDS * 1000) },
    },
  });
  // Same answer either way; a caller can't tell a cooldown from a send.
  if (recent) return { ok: true };

  const token = await issueLoginToken(prisma, user.id, EMAIL_LINK_TTL_MINUTES);
  const link = signInUrl(token, next);
  await sendMail({
    to: user.email,
    subject: `Your ${APP_NAME} sign-in link`,
    text:
      `Use this link to sign in to ${APP_NAME}. It works once and expires in ` +
      `${EMAIL_LINK_TTL_MINUTES} minutes.\n\n${link}\n\n` +
      `If you didn't ask for this, you can ignore this email.`,
  });
  return { ok: true, devLink: canRevealLink() ? link : undefined };
}

/**
 * Sign-in for an existing account. An unknown address gets the same response
 * as a known one, so the form can't be used to find out who has an account.
 */
export async function requestSignIn(rawEmail: string): Promise<LinkResult> {
  const email = normalizeEmail(rawEmail);
  if (!isValidEmail(email)) return { ok: false, error: "Enter a valid email address." };
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.active) return { ok: true };
  return sendLink(user);
}

/**
 * Self-service sign-up. An address that already has an account is sent a
 * sign-in link instead, with the role it already has — the response is the
 * same, so sign-up can't be used to probe for accounts either. Admins are only
 * ever made by ADMIN_EMAILS at boot.
 */
export async function signUp(rawEmail: string, role: "COACH" | "CLUB_ADMIN"): Promise<LinkResult> {
  const email = normalizeEmail(rawEmail);
  if (!isValidEmail(email)) return { ok: false, error: "Enter a valid email address." };
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return existing.active ? sendLink(existing) : { ok: true };
  const user = await prisma.user.create({ data: { email, role } });
  return sendLink(user);
}

/** Single use: the token is marked used in the same statement that checks it. */
export async function consumeLoginToken(token: string): Promise<User | null> {
  const tokenHash = hashToken(token);
  const claimed = await prisma.loginToken.updateMany({
    where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } },
    data: { usedAt: new Date() },
  });
  if (claimed.count !== 1) return null;
  const row = await prisma.loginToken.findUnique({ where: { tokenHash }, include: { user: true } });
  return row?.user.active ? row.user : null;
}

function idleExpiry() {
  return new Date(Date.now() + SESSION_IDLE_DAYS * 24 * 60 * 60 * 1000);
}

/** Route handlers only — setting a cookie throws in a Server Component. */
export async function startSession(userId: string) {
  const token = newToken();
  await prisma.session.create({
    data: { userId, tokenHash: hashToken(token), expiresAt: idleExpiry() },
  });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    // The cookie outlives any one idle window; the database row decides.
    maxAge: 365 * 24 * 60 * 60,
  });
}

export async function endSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  store.delete(SESSION_COOKIE);
}

/**
 * The signed-in user, or null. Sliding expiry happens here, in the database,
 * because a Server Component can't re-set the cookie. Cached per request.
 */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });
  if (!session || session.expiresAt < new Date() || !session.user.active) return null;
  if (Date.now() - session.lastSeenAt.getTime() > SLIDE_EVERY_MS) {
    await prisma.session.update({
      where: { id: session.id },
      data: { lastSeenAt: new Date(), expiresAt: idleExpiry() },
    });
  }
  return session.user;
});

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/**
 * The wrong role gets a 404, not a 403: a coach has no business learning that
 * an admin page exists at that address.
 */
export async function requireRole(...roles: Role[]): Promise<User> {
  const user = await requireUser();
  if (!roles.includes(user.role)) notFound();
  return user;
}

export function homePathFor(user: Pick<User, "role">) {
  switch (user.role) {
    case "ADMIN":
      return "/admin";
    case "CLUB_ADMIN":
      return "/club";
    default:
      return "/coach";
  }
}

/** Only relative, same-site paths — never an open redirect. */
export function safeNext(next: string | null | undefined) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : null;
}
