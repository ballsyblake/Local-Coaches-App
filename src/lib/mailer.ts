import "server-only";

import { appendFile } from "node:fs/promises";
import path from "node:path";
import { APP_NAME } from "@/lib/brand";

export type Mail = { to: string; subject: string; text: string };

/**
 * No RESEND_API_KEY means dev mail mode: every message is printed and appended
 * to .mail-outbox.log, so sign-in works with no provider at all.
 *
 * Resend's HTTP API rather than SMTP: Render's free instances don't allow
 * outbound SMTP ports, and HTTPS is never blocked.
 */
export function isDevMailMode() {
  return !process.env.RESEND_API_KEY;
}

export async function sendMail(mail: Mail) {
  const from = process.env.MAIL_FROM || `${APP_NAME} <onboarding@resend.dev>`;

  if (isDevMailMode()) {
    const entry = `--- ${new Date().toISOString()}\nTo: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.text}\n\n`;
    console.log(`[mail] ${entry}`);
    // Dev only; production has no writable disk worth relying on.
    if (process.env.NODE_ENV !== "production") {
      await appendFile(path.join(process.cwd(), ".mail-outbox.log"), entry).catch(() => {});
    }
    return;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to: [mail.to], subject: mail.subject, text: mail.text }),
  });
  if (!res.ok) {
    throw new Error(`Mail provider refused the message (${res.status}): ${await res.text()}`);
  }
}

/**
 * For notifications: a failed email must not undo the interest or match that
 * triggered it. The in-app dashboard shows the same thing either way.
 */
export async function sendMailQuietly(mail: Mail) {
  try {
    await sendMail(mail);
  } catch (error) {
    console.error("[mail] notification not sent:", error);
  }
}
