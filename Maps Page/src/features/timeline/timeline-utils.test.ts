import assert from "node:assert/strict";
import test from "node:test";
import { eventsOnDate, minutesFromDateStart, statusAt, type TimelineEvent } from "./timeline-utils";

const event: TimelineEvent = { id: "1", title: "Midnight event", description: "", startsAt: "2026-02-06T23:30:00+05:30", endsAt: "2026-02-07T01:00:00+05:30", venueId: "v", venueName: "Venue", category: "music", status: "UPCOMING" };

test("includes a midnight-crossing event on both dates", () => { assert.equal(eventsOnDate([event], "2026-02-06").length, 1); assert.equal(eventsOnDate([event], "2026-02-07").length, 1); assert.equal(minutesFromDateStart(event.endsAt, "2026-02-06"), 1500); });
test("calculates timeline status at the selected time", () => { assert.equal(statusAt(event, new Date("2026-02-06T18:45:00Z")), "LIVE"); assert.equal(statusAt(event, new Date("2026-02-06T20:00:00Z")), "COMPLETED"); });
