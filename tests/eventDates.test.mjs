import assert from "node:assert/strict";
import { isPastEvent, parseEventDate, vnDateKey, vnDateParts } from "../lib/eventDates.js";

// Offset-less API values are UTC.
assert.equal(parseEventDate("2026-12-15T02:30:00").toISOString(), "2026-12-15T02:30:00.000Z");
assert.equal(parseEventDate("2026-12-15T02:30:00+00:00").toISOString(), "2026-12-15T02:30:00.000Z");
assert.equal(parseEventDate(""), null);
assert.equal(parseEventDate("not a date"), null);

// 18:00 UTC on 14 Dec is 01:00 on 15 Dec in Vietnam.
const lateUtc = parseEventDate("2026-12-14T18:00:00");
assert.equal(vnDateKey(lateUtc), "2026-12-15");
assert.deepEqual(vnDateParts(lateUtc), { day: 15, monthIndex: 11, year: 2026 });

// "Now" = 10:00 on 9 Dec in Vietnam (03:00 UTC).
const now = new Date("2026-12-09T03:00:00Z");
assert.equal(isPastEvent({ event_date: "2026-12-08T16:59:00" }, now), true); // 23:59 on 8 Dec VN
assert.equal(isPastEvent({ event_date: "2026-12-08T17:00:00" }, now), false); // 00:00 on 9 Dec VN: today
assert.equal(isPastEvent({ event_date: "2026-12-09T01:00:00" }, now), false); // 08:00 today VN, already started
assert.equal(isPastEvent({ event_date: "2027-01-05T02:00:00" }, now), false);
assert.equal(isPastEvent({ event_date: null }, now), true);

console.log("eventDates tests passed");
