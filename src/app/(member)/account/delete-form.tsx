"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Notice } from "@/components/ui";
import type { FormState } from "@/lib/forms";
import { deleteMyAccount } from "./actions";

export function DeleteAccountForm({ email }: { email: string }) {
  const [state, action] = useActionState<FormState, FormData>(deleteMyAccount, {});
  return (
    <form action={action} className="space-y-3">
      <label className="label" htmlFor="confirm">
        Type <span className="font-mono">{email}</span> to confirm
      </label>
      <input id="confirm" name="confirm" className="input" autoComplete="off" required />
      {state.error && <Notice tone="red">{state.error}</Notice>}
      <SubmitButton className="btn-danger" pendingText="Deleting…">Delete my account permanently</SubmitButton>
    </form>
  );
}
