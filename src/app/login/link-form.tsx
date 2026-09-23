"use client";

import Link from "next/link";
import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Notice } from "@/components/ui";
import { signInAction, signUpAction, type LinkFormState } from "./actions";

export function LinkForm({ mode, initialRole }: { mode: "signin" | "signup"; initialRole?: string }) {
  const [state, action] = useActionState<LinkFormState, FormData>(
    mode === "signin" ? signInAction : signUpAction,
    { role: initialRole },
  );

  if (state.sent) {
    return (
      <div className="space-y-4">
        <Notice tone="green">
          If <strong>{state.email}</strong> can sign in, a link is on its way. It works once and expires in 20
          minutes.
        </Notice>
        {state.devLink && (
          <Notice tone="amber">
            Dev mail mode — no email provider configured.{" "}
            <a href={state.devLink} className="link break-all">
              Sign in now
            </a>
          </Notice>
        )}
      </div>
    );
  }

  return (
    // Keyed on the attempt so a failed submit re-renders with what was typed.
    <form action={action} className="space-y-4" key={JSON.stringify(state)}>
      {mode === "signup" && (
        <fieldset>
          <legend className="label">I am…</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              { value: "COACH", label: "A coach" },
              { value: "CLUB_ADMIN", label: "Running a club" },
            ].map((o) => (
              <label
                key={o.value}
                className="flex cursor-pointer items-center gap-2 rounded-md border border-ink-300 bg-white px-3 py-2 text-sm has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50"
              >
                <input type="radio" name="role" value={o.value} defaultChecked={state.role === o.value} required />
                {o.label}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div>
        <label htmlFor="email" className="label">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" defaultValue={state.email} />
      </div>
      {mode === "signup" && (
        <label className="flex items-start gap-2 text-sm text-ink-700">
          <input type="checkbox" name="consent" className="mt-1" required />
          <span>
            I&apos;ve read <Link href="/privacy" className="link">how my information is handled</Link>.
          </span>
        </label>
      )}
      {state.error && <Notice tone="red">{state.error}</Notice>}
      <SubmitButton pendingText="Sending…">{mode === "signin" ? "Email me a sign-in link" : "Create account"}</SubmitButton>
    </form>
  );
}
