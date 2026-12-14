import assert from "node:assert/strict";
import test from "node:test";
import { calculateEventStatus } from "./status";

const base = { startsAt: "2026-02-06T23:30:00+05:30", endsAt: "2026-02-07T01:00:00+05:30", status: "upcoming" as const, publicationStatus: "published" as const };

test("handles an event crossing midnight", () => {
  assert.equal(calculateEventStatus(base, new Date("2026-02-06T19:00:00Z")), "LIVE");
  assert.equal(calculateEventStatus(base, new Date("2026-02-06T20:00:00Z")), "COMPLETED");
});

test("cancellation and rescheduling override clock status", () => {
  assert.equal(calculateEventStatus({ ...base, status: "cancelled" }, new Date("2026-02-06T19:00:00Z")), "CANCELLED");
  assert.equal(calculateEventStatus({ ...base, status: "rescheduled" }, new Date("2026-02-06T19:00:00Z")), "RESCHEDULED");
});
