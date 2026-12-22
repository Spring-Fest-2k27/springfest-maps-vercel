import assert from "node:assert/strict";
import test from "node:test";
import { sampleCategories, sampleEvents, getSampleEvent } from "./sample-events";
import { dateKey, statusAt } from "./timeline-utils";

test("sample programme has 20 unique events on each of five IST dates", () => {
  assert.equal(sampleEvents.length, 100);
  assert.equal(new Set(sampleEvents.map((event) => event.id)).size, 100);
  assert.equal(new Set(sampleEvents.map((event) => event.title)).size, 100);
  for (let day = 21; day <= 25; day++) {
    assert.equal(sampleEvents.filter((event) => dateKey(event.startsAt) === `2027-01-${day}`).length, 20);
  }
  for (const event of sampleEvents) {
    assert.ok(new Date(event.endsAt) > new Date(event.startsAt));
    assert.ok(event.representativePoint?.coordinates.every(Number.isFinite));
    assert.ok(sampleCategories.some((category) => category.slug === event.category));
    assert.equal(getSampleEvent(event.id), event);
  }
});

test("sample event status follows the selected timeline cursor", () => {
  const event = sampleEvents[0];
  assert.equal(statusAt(event, new Date("2027-01-21T08:00:00+05:30")), "UPCOMING");
  assert.equal(statusAt(event, new Date("2027-01-21T09:30:00+05:30")), "LIVE");
  assert.equal(statusAt(event, new Date("2027-01-21T11:00:00+05:30")), "COMPLETED");
});
