import { test } from "node:test";
import assert from "node:assert/strict";
import { boundingBox, distanceKm } from "./geo.ts";

const brisbane = { lat: -27.4705, lng: 153.026 };
const southport = { lat: -27.967, lng: 153.4 };

test("distance Brisbane to Southport is about 66 km", () => {
  const d = distanceKm(brisbane, southport);
  assert.ok(d > 60 && d < 70, `got ${d}`);
});

test("distance to self is zero", () => {
  assert.equal(distanceKm(brisbane, brisbane), 0);
});

test("bounding box contains every point within the radius", () => {
  const box = boundingBox(brisbane, 70);
  assert.ok(southport.lat >= box.minLat && southport.lat <= box.maxLat);
  assert.ok(southport.lng >= box.minLng && southport.lng <= box.maxLng);
  const tight = boundingBox(brisbane, 30);
  assert.ok(southport.lat < tight.minLat, "Southport is outside a 30 km box");
});
