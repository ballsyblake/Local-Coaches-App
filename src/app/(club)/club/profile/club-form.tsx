"use client";

import { useActionState } from "react";
import { CheckboxGroup } from "@/components/checkbox-group";
import { LocalityPicker } from "@/components/locality-picker";
import { SubmitButton } from "@/components/submit-button";
import { FieldError, Notice } from "@/components/ui";
import { v, vs, type FormState } from "@/lib/forms";
import { saveClub } from "./actions";

export function ClubForm({
  initial,
  locality,
  levels,
  isNew,
}: {
  initial: Record<string, string | string[]>;
  locality: { id: string; name: string; state: string; postcode: string } | null;
  levels: { id: string; name: string }[];
  isNew: boolean;
}) {
  const [state, action] = useActionState<FormState, FormData>(saveClub, {});
  const values = state.values ?? initial;
  const err = state.fieldErrors ?? {};

  return (
    <form action={action} key={state.nonce} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="name">Club name</label>
          <input id="name" name="name" className="input" defaultValue={v(values, "name")} required />
          <FieldError message={err.name} />
        </div>
        <div>
          <label className="label" htmlFor="locality">Home ground suburb</label>
          <LocalityPicker name="localityId" inputId="locality" initial={locality} />
          <FieldError message={err.localityId} />
        </div>
      </div>
      <CheckboxGroup legend="Competition levels the club plays at" name="levelIds" options={levels} selected={vs(values, "levelIds")} />
      <div>
        <label className="label" htmlFor="about">About the club (optional)</label>
        <textarea id="about" name="about" rows={3} className="input" defaultValue={v(values, "about")} />
        <FieldError message={err.about} />
      </div>
      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="label sm:col-span-3">
          Contact person <span className="font-normal text-ink-500">— shared with a coach only after you match</span>
        </legend>
        <div>
          <label className="label" htmlFor="contactName">Name</label>
          <input id="contactName" name="contactName" className="input" defaultValue={v(values, "contactName")} required />
          <FieldError message={err.contactName} />
        </div>
        <div>
          <label className="label" htmlFor="contactEmail">Email</label>
          <input id="contactEmail" name="contactEmail" type="email" className="input" defaultValue={v(values, "contactEmail")} required />
          <FieldError message={err.contactEmail} />
        </div>
        <div>
          <label className="label" htmlFor="contactPhone">Phone (optional)</label>
          <input id="contactPhone" name="contactPhone" type="tel" className="input" defaultValue={v(values, "contactPhone")} />
          <FieldError message={err.contactPhone} />
        </div>
      </fieldset>
      {state.error && <Notice tone="red">{state.error}</Notice>}
      {state.ok && <Notice tone="green">{state.ok}</Notice>}
      <SubmitButton>{isNew ? "Register club" : "Save club"}</SubmitButton>
    </form>
  );
}
