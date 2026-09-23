/**
 * Pure rules about who qualifies for what. No database, so the search pages,
 * the badges and the actions all apply the same rule.
 */

export type HeldLevel = { typeId: string; rank: number; status: string };
export type RequiredLevel = { typeId: string; rank: number } | null | undefined;

/**
 * A requirement is met by a VERIFIED level on the same ladder at the same or a
 * higher rank. Pending evidence doesn't count: verified credentials are the
 * point of the product.
 */
export function meetsRequirement(held: HeldLevel[], required: RequiredLevel) {
  if (!required) return true;
  return held.some((h) => h.status === "VERIFIED" && h.typeId === required.typeId && h.rank >= required.rank);
}

/** A coach is "verified" when at least one accreditation has been checked. */
export function isVerifiedCoach(held: Pick<HeldLevel, "status">[]) {
  return held.some((h) => h.status === "VERIFIED");
}
