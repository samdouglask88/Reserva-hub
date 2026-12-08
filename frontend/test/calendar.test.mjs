import assert from "node:assert/strict";
import { test } from "node:test";
import { monthDays, localDay, dayOverlaps } from "../src/lib/calendar.ts";

test("aligns a leap-year February to Monday and keeps local date keys", () => {
  const days = monthDays(new Date(2024, 1, 1));
  assert.equal(days.length, 35);
  assert.equal(days.findIndex(Boolean), 3);
  assert.equal(days.filter(Boolean).length, 29);
  assert.equal(localDay(days.filter(Boolean).at(-1)), "2024-02-29");
});

test("marks days across a reservation and excludes the exact midnight end", () => {
  const startsAt = new Date(2035, 5, 1, 23).toISOString();
  const endsAt = new Date(2035, 5, 3, 0).toISOString();
  assert.equal(dayOverlaps("2035-06-01", startsAt, endsAt), true);
  assert.equal(dayOverlaps("2035-06-02", startsAt, endsAt), true);
  assert.equal(dayOverlaps("2035-06-03", startsAt, endsAt), false);
});
