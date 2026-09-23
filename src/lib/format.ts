/** Client-safe display helpers. */

const dateFmt = new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("en-AU", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

export function formatDate(d: Date | string | null | undefined) {
  return d ? dateFmt.format(new Date(d)) : "";
}

export function formatDateTime(d: Date | string | null | undefined) {
  return d ? dateTimeFmt.format(new Date(d)) : "";
}

/** Date as yyyy-mm-dd for <input type="date">. */
export function toDateInput(d: Date | string | null | undefined) {
  return d ? new Date(d).toISOString().slice(0, 10) : "";
}

/**
 * What a club sees before a match: first name and surname initial. Enough to
 * tell two coaches apart, not enough to look someone up.
 */
export function publicCoachName(p: { firstName: string; lastName: string }) {
  return `${p.firstName} ${p.lastName.charAt(0).toUpperCase()}.`;
}

export function fullName(p: { firstName: string; lastName: string }) {
  return `${p.firstName} ${p.lastName}`;
}

export function localityLabel(l: { name: string; state: string; postcode: string }) {
  return `${l.name} ${l.state} ${l.postcode}`;
}

export const COMPENSATION_LABEL = { PAID: "Paid", VOLUNTEER: "Volunteer", EITHER: "Paid or volunteer" } as const;
export const VACANCY_STATUS_LABEL = { OPEN: "Open", FILLED: "Filled", CLOSED: "Closed" } as const;
