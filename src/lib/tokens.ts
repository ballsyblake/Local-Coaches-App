/**
 * Sign-in token primitives, shared by the app and the boot script. No
 * "server-only" and no `@/` imports so scripts/boot.ts can use it.
 *
 * Only the SHA-256 of a token is stored. A copy of the database is not a copy
 * of anyone's way in.
 */
import { createHash, randomBytes } from "node:crypto";

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function newToken() {
  return randomBytes(32).toString("base64url");
}

export function appUrl() {
  // RENDER_EXTERNAL_URL is set by Render, so links work on a first deploy
  // before anyone knows the hostname. `||`: blank env vars arrive as "".
  const base = process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || "http://localhost:3000";
  return base.replace(/\/+$/, "");
}

export function signInUrl(token: string, next?: string) {
  const url = `${appUrl()}/auth/verify?token=${encodeURIComponent(token)}`;
  return next ? `${url}&next=${encodeURIComponent(next)}` : url;
}

// Structural, so both the app's client (with its global `omit`) and the boot
// script's plain client fit.
type TokenClient = {
  loginToken: { create(args: { data: { userId: string; tokenHash: string; expiresAt: Date } }): PromiseLike<unknown> };
};

export async function issueLoginToken(db: TokenClient, userId: string, ttlMinutes: number) {
  const token = newToken();
  await db.loginToken.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + ttlMinutes * 60_000),
    },
  });
  return token;
}
