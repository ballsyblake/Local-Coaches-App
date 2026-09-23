"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Notice } from "@/components/ui";
import { v, type FormState } from "@/lib/forms";
import { sendMessage } from "./actions";

export function MessageForm({ matchId }: { matchId: string }) {
  const [state, action] = useActionState<FormState, FormData>(sendMessage, {});
  return (
    <form action={action} key={state.nonce} className="space-y-2">
      <input type="hidden" name="matchId" value={matchId} />
      <label htmlFor="body" className="sr-only">Message</label>
      <textarea id="body" name="body" rows={3} className="input" placeholder="Write a message…" defaultValue={v(state.values, "body")} required />
      {state.error && <Notice tone="red">{state.error}</Notice>}
      <SubmitButton pendingText="Sending…">Send</SubmitButton>
    </form>
  );
}
