import assert from "node:assert/strict";
import test from "node:test";
import { findBundledRoute } from "./bundled-routing";
import { sampleVenues } from "../features/timeline/sample-venues";

const venue = (key: string) => {
  const found = sampleVenues.find((item) => item.key === key);
  assert.ok(found, `Missing venue ${key}`);
  return found;
};

test("nested venues route from their containing complexes", () => {
  const gargi = venue("gargi-maitri"), bhatnagar = venue("bhatnagar");
  const route = findBundledRoute({ origin: gargi.point as [number, number], originVenueId: gargi.id, destinationVenueId: bhatnagar.id, accessibleOnly: false });
  assert.ok(route);
  assert.equal(route.path.properties.originAnchorName, "Vikramshila Complex");
  assert.equal(route.path.properties.destinationAnchorName, "IIT Kharagpur - Main Building");
  assert.notDeepEqual(route.path.geometry.coordinates[0], gargi.point);
  assert.notDeepEqual(route.path.geometry.coordinates.at(-1), bhatnagar.point);
  assert.ok(route.distanceMeters > 0);
});

test("two rooms in one building need no outdoor walking route", () => {
  const bhatnagar = venue("bhatnagar"), netaji = venue("netaji");
  const route = findBundledRoute({ origin: bhatnagar.point as [number, number], originVenueId: bhatnagar.id, destinationVenueId: netaji.id, accessibleOnly: false });
  assert.ok(route);
  assert.equal(route.path.properties.sameArea, true);
  assert.equal(route.distanceMeters, 0);
  assert.deepEqual(route.path.geometry.coordinates[0], route.path.geometry.coordinates.at(-1));
});

test("a named containing feature uses the same shared anchor", () => {
  const netaji = venue("netaji"), bhatnagar = venue("bhatnagar");
  const route = findBundledRoute({ origin: [87.3108917, 22.31630855], originFeatureId: "way/1481028135", destinationVenueId: netaji.id, accessibleOnly: false });
  const fromChild = findBundledRoute({ origin: venue("gargi-maitri").point as [number, number], originVenueId: venue("gargi-maitri").id, destinationVenueId: bhatnagar.id, accessibleOnly: false });
  assert.ok(route && fromChild);
  assert.equal(route.path.properties.originAnchorName, "Vikramshila Complex");
  assert.deepEqual(route.path.geometry.coordinates[0], fromChild.path.geometry.coordinates[0]);
});
