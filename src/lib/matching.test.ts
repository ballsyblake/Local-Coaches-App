import { test } from "node:test";
import assert from "node:assert/strict";
import { isVerifiedCoach, meetsRequirement } from "./matching.ts";

const cDiploma = { typeId: "outfield", rank: 4 };

test("no requirement is always met", () => {
  assert.equal(meetsRequirement([], null), true);
});

test("higher verified level on the same ladder meets it", () => {
  assert.equal(meetsRequirement([{ typeId: "outfield", rank: 5, status: "VERIFIED" }], cDiploma), true);
});

test("pending evidence does not count", () => {
  assert.equal(meetsRequirement([{ typeId: "outfield", rank: 5, status: "PENDING" }], cDiploma), false);
});

test("lower level does not meet it", () => {
  assert.equal(meetsRequirement([{ typeId: "outfield", rank: 3, status: "VERIFIED" }], cDiploma), false);
});

test("ranks on another ladder are not compared", () => {
  assert.equal(meetsRequirement([{ typeId: "goalkeeping", rank: 9, status: "VERIFIED" }], cDiploma), false);
});

test("verified coach needs one verified accreditation", () => {
  assert.equal(isVerifiedCoach([{ status: "PENDING" }, { status: "REJECTED" }]), false);
  assert.equal(isVerifiedCoach([{ status: "PENDING" }, { status: "VERIFIED" }]), true);
});
