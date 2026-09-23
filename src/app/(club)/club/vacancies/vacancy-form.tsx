"use client";

import { useActionState } from "react";
import { LocalityPicker } from "@/components/locality-picker";
import { SubmitButton } from "@/components/submit-button";
import { FieldError, Notice } from "@/components/ui";
import { v, type FormState } from "@/lib/forms";
import { saveVacancy } from "./actions";

type Option = { id: string; name: string };
type Locality = { id: string; name: string; state: string; postcode: string };

export function VacancyForm({
  id,
  initial,
  locality,
  ageGroups,
  levels,
  ladders,
}: {
  id?: string;
  initial: Record<string, string>;
  locality: Locality | null;
  ageGroups: Option[];
  levels: Option[];
  ladders: { id: string; name: string; levels: Option[] }[];
}) {
  const [state, action] = useActionState<FormState, FormData>(saveVacancy, {});
  const values = state.values ?? initial;
  const err = state.fieldErrors ?? {};

  return (
    <form action={action} key={state.nonce} className="space-y-5">
      {id && <input type="hidden" name="id" value={id} />}
      <div>
        <label className="label" htmlFor="title">Role title</label>
        <input id="title" name="title" className="input" placeholder="e.g. U12 Girls Head Coach" defaultValue={v(values, "title")} required />
        <FieldError message={err.title} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="ageGroupId">Age group</label>
          <select id="ageGroupId" name="ageGroupId" className="input" defaultValue={v(values, "ageGroupId")} required>
            <option value="">Choose…</option>
            {ageGroups.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
          <FieldError message={err.ageGroupId} />
        </div>
        <div>
          <label className="label" htmlFor="levelId">Competition level</label>
          <select id="levelId" name="levelId" className="input" defaultValue={v(values, "levelId")} required>
            <option value="">Choose…</option>
            {levels.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
          <FieldError message={err.levelId} />
        </div>
        <div>
          <label className="label" htmlFor="compensation">Paid or volunteer</label>
          <select id="compensation" name="compensation" className="input" defaultValue={v(values, "compensation", "VOLUNTEER")}>
            <option value="VOLUNTEER">Volunteer</option>
            <option value="PAID">Paid</option>
            <option value="EITHER">Either / negotiable</option>
          </select>
          <FieldError message={err.compensation} />
        </div>
        <div>
          <label className="label" htmlFor="requiredAccreditationId">Minimum qualification</label>
          <select id="requiredAccreditationId" name="requiredAccreditationId" className="input" defaultValue={v(values, "requiredAccreditationId")}>
            <option value="">None required</option>
            {ladders.map((t) => (
              <optgroup key={t.id} label={t.name}>
                {t.levels.map((l) => <option key={l.id} value={l.id}>{l.name} or higher</option>)}
              </optgroup>
            ))}
          </select>
          <FieldError message={err.requiredAccreditationId} />
        </div>
        <div>
          <label className="label" htmlFor="locality">Training location (suburb)</label>
          <LocalityPicker name="localityId" inputId="locality" initial={locality} />
          <FieldError message={err.localityId} />
        </div>
        <div>
          <label className="label" htmlFor="startDate">Start date</label>
          <input id="startDate" name="startDate" type="date" className="input" defaultValue={v(values, "startDate")} required />
          <FieldError message={err.startDate} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="description">Description (optional)</label>
        <textarea id="description" name="description" rows={5} className="input" defaultValue={v(values, "description")} placeholder="Training nights, game day, what support the club offers." />
        <FieldError message={err.description} />
      </div>
      {state.error && <Notice tone="red">{state.error}</Notice>}
      {state.ok && <Notice tone="green">{state.ok}</Notice>}
      <SubmitButton>{id ? "Save vacancy" : "Post vacancy"}</SubmitButton>
    </form>
  );
}
