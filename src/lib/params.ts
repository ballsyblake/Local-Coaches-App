/** Reading search-page filters out of URL params, clamped to sane values. */

export type Params = Record<string, string | string[] | undefined>;

export function param(p: Params, key: string) {
  const x = p[key];
  return (Array.isArray(x) ? x[0] : x)?.trim() || undefined;
}

export function intParam(p: Params, key: string, fallback: number, min: number, max: number) {
  const n = Number(param(p, key));
  return Number.isFinite(n) && n > 0 ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
}
