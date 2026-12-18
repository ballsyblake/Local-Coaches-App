"use client";

import { useActionState } from "react";
import { CheckboxGroup } from "@/components/checkbox-group";
import { LocalityPicker } from "@/components/locality-picker";
import { SubmitButton } from "@/components/submit-button";
import { FieldError, Notice } from "@/components/ui";
import { v, vs, type FormState } from "@/lib/forms";
import { saveCoachProfile } from "./actions";

type Option = { id: string; name: string };
type Locality = { id: string; name: string; state: string; postcode: string };

export function CoachProfileForm({
  initial,
  locality,
  ageGroups,
  levels,
  isNew,
}: {
  initial: Record<string, string | string[]>;
  locality: Locality | null;
  ageGroups: Option[];
  levels: Option[];
  isNew: boolean;
}) {
  const [state, action] = useActionState<FormState, FormData>(saveCoachProfile, {});
  const values = state.values ?? initial;
  const err = state.fieldErrors ?? {};

  return (
    <form action={action} key={state.nonce} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="firstName">First name</label>
          <input id="firstName" name="firstName" className="input" defaultValue={v(values, "firstName")} required />
          <FieldError message={err.firstName} />
        </div>
        <div>
          <label className="label" htmlFor="lastName">Last name</label>
          <input id="lastName" name="lastName" className="input" defaultValue={v(values, "lastName")} required />
          <p className="mt-1 text-xs text-ink-500">Clubs see only your initial until you match.</p>
          <FieldError message={err.lastName} />
        </div>
        <div>
          <label className="label" htmlFor="locality">Suburb</label>
          <LocalityPicker name="localityId" inputId="locality" initial={locality} />
          <FieldError message={err.localityId} />
        </div>
        <div>
          <label className="label" htmlFor="travelRadiusKm">How far will you travel? (km)</label>
          <input id="travelRadiusKm" name="travelRadiusKm" type="number" min={1} max={300} className="input" defaultValue={v(values, "travelRadiusKm", "20")} required />
          <FieldError message={err.travelRadiusKm} />
        </div>
        <div>
          <label className="label" htmlFor="phone">Phone (optional)</label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" className="input" defaultValue={v(values, "phone")} />
          <p className="mt-1 text-xs text-ink-500">Shared only with clubs you match with.</p>
          <FieldError message={err.phone} />
        </div>
        <div>
          <label className="label" htmlFor="experienceYears">Years coaching (optional)</label>
          <input id="experienceYears" name="experienceYears" type="number" min={0} max={70} className="input" defaultValue={v(values, "experienceYears")} />
          <FieldError message={err.experienceYears} />
        </div>
      </div>

      <CheckboxGroup legend="Age groups you'd like to coach" name="ageGroupIds" options={ageGroups} selected={vs(values, "ageGroupIds")} />
      <CheckboxGroup legend="Competition levels" name="levelIds" options={levels} selected={vs(values, "levelIds")} />

      <div>
        <label className="label" htmlFor="experienceSummary">Experience (optional)</label>
        <textarea id="experienceSummary" name="experienceSummary" rows={3} className="input" defaultValue={v(values, "experienceSummary")} placeholder="Teams and age groups you've coached, roles held." />
        <FieldError message={err.experienceSummary} />
      </div>
      <div>
        <label className="label" htmlFor="availability">Availability (optional)</label>
        <input id="availability" name="availability" className="input" defaultValue={v(values, "availability")} placeholder="e.g. Tue/Thu evenings, Saturday mornings" />
        <FieldError message={err.availability} />
      </div>
      <div>
        <label className="label" htmlFor="bio">About you (optional)</label>
        <textarea id="bio" name="bio" rows={4} className="input" defaultValue={v(values, "bio")} />
        <FieldError message={err.bio} />
      </div>

      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="visible" className="mt-1" defaultChecked={v(values, "visible", "on") === "on"} />
        <span>
          Show me in club searches
          <span className="block text-xs text-ink-500">Untick to stop new clubs finding you. You can still browse and express interest.</span>
        </span>
      </label>

      {state.error && <Notice tone="red">{state.error}</Notice>}
      {state.ok && <Notice tone="green">{state.ok}</Notice>}
      <SubmitButton>{isNew ? "Create profile" : "Save profile"}</SubmitButton>
    </form>
  );
}
