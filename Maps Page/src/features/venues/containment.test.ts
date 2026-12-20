import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { containsFourCorners, type PolygonGeometry, type Point } from "./containment";

test("all four corners must be inside the real parent polygon", () => {
  const parent: PolygonGeometry = { type: "Polygon", coordinates: [[[0, 0], [8, 0], [8, 8], [5, 8], [5, 3], [0, 3], [0, 0]]] };
  assert.equal(containsFourCorners(parent, [[1, 1], [2, 1], [2, 2], [1, 2]]), true);
  assert.equal(containsFourCorners(parent, [[1, 1], [6, 1], [6, 6], [1, 6]]), false);
});

test("Bhatnagar is inside the Main Building footprint", () => {
  const campus = JSON.parse(readFileSync("public/data/iitkgp-campus-styled.geojson", "utf8"));
  const landmarks = JSON.parse(readFileSync("public/data/festival-landmarks.geojson", "utf8"));
  const main = campus.features.find((feature: { id: string }) => feature.id === "way/1481028115");
  const bhatnagar = landmarks.features.find((feature: { id: string }) => feature.id === "venue-area/14fc2380-389f-489d-a95f-d906a215a64c");
  assert.equal(containsFourCorners(main.geometry, bhatnagar.geometry.coordinates[0].slice(0, -1) as Point[]), true);
});
