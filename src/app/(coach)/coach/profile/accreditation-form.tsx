"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { FieldError, Notice } from "@/components/ui";
import { v, type FormState } from "@/lib/forms";
import { addAccreditation } from "./actions";

type Ladder = { id: string; name: string; levels: { id: string; name: string }[] };

export function AccreditationForm({ ladders }: { ladders: Ladder[] }) {
  const [state, action] = useActionState<FormState, FormData>(addAccreditation, {});
  const err = state.fieldErrors ?? {};

  return (
    <form action={action} key={state.nonce} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="levelId">Qualification</label>
          <select id="levelId" name="levelId" className="input" defaultValue={v(state.values, "levelId")} required>
            <option value="">Choose…</option>
            {ladders.map((t) => (
              <optgroup key={t.id} label={t.name}>
                {t.levels.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
          <FieldError message={err.levelId} />
        </div>
        <div>
          <label className="label" htmlFor="reference">Certificate or course no. (optional)</label>
          <input id="reference" name="reference" className="input" defaultValue={v(state.values, "reference")} />
          <FieldError message={err.reference} />
        </div>
        <div>
          <label className="label" htmlFor="awardedOn">Date awarded (optional)</label>
          <input id="awardedOn" name="awardedOn" type="date" className="input" defaultValue={v(state.values, "awardedOn")} />
          <FieldError message={err.awardedOn} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="evidence">Evidence (PDF or photo of your certificate)</label>
        <input id="evidence" name="evidence" type="file" accept="application/pdf,image/*" className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-ink-100 file:px-3 file:py-2 file:text-sm" />
        <p className="mt-1 text-xs text-ink-500">Seen only by you and our verification team. Without evidence we may not be able to verify it.</p>
        <FieldError message={err.evidence} />
      </div>
      {state.error && <Notice tone="red">{state.error}</Notice>}
      {state.ok && <Notice tone="green">{state.ok}</Notice>}
      <SubmitButton pendingText="Uploading…">Add qualification</SubmitButton>
    </form>
  );
}
