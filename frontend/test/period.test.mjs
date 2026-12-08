import assert from "node:assert/strict";
import { test } from "node:test";
import { toBookingPeriod } from "../src/lib/period.ts";

test("serializes the selected local times to UTC", () => {
  const from = "2035-06-01T12:00";
  const to = "2035-06-01T13:00";
  assert.deepEqual(toBookingPeriod(from, to), {
    startsAt: new Date(2035, 5, 1, 12).toISOString(),
    endsAt: new Date(2035, 5, 1, 13).toISOString(),
  });
});

test("rejects empty, impossible and non-increasing periods", () => {
  assert.equal(toBookingPeriod("", "2035-06-01T13:00"), null);
  assert.equal(toBookingPeriod("2035-02-30T12:00", "2035-06-01T13:00"), null);
  assert.equal(toBookingPeriod("2035-06-01T13:00", "2035-06-01T12:00"), null);
});
