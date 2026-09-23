/**
 * Shared shape for useActionState forms. On a validation error the action
 * returns what was submitted in `values`, and the form is re-keyed on `nonce`
 * so its uncontrolled inputs remount with those values — React 19 otherwise
 * resets them after the action settles and the typing is lost.
 */
export type FormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string | string[]>;
  ok?: string;
  nonce?: number;
};

export function formValues(form: FormData) {
  const out: Record<string, string | string[]> = {};
  for (const key of new Set(form.keys())) {
    if (key.startsWith("$ACTION")) continue;
    const all = form.getAll(key).filter((v): v is string => typeof v === "string");
    out[key] = all.length > 1 ? all : (all[0] ?? "");
  }
  return out;
}

export function failed(form: FormData, error: string, fieldErrors?: Record<string, string>): FormState {
  return { error, fieldErrors, values: formValues(form), nonce: Date.now() };
}

/** zod issues → { field: first message } */
export function issuesToFields(issues: { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const key = String(i.path[0] ?? "");
    if (key && !out[key]) out[key] = i.message;
  }
  return out;
}

export function v(values: FormState["values"], key: string, fallback = "") {
  const x = values?.[key];
  return Array.isArray(x) ? (x[0] ?? fallback) : (x ?? fallback);
}

/** Multi-value fields. An unticked checkbox group is absent from a submission. */
export function vs(values: FormState["values"], key: string, fallback: string[] = []) {
  if (!values) return fallback;
  const x = values[key];
  return Array.isArray(x) ? x : x ? [x] : [];
}
