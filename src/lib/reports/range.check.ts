import assert from "node:assert/strict";
import { addDays, grainOf, inRange, rangeError, timeline } from "./range";

const at = (y: number, m: number, d: number, h = 10) => new Date(y, m - 1, d, h).toISOString();
const rows = [
  { at: at(2026, 12, 7), v: 5 },
  { at: at(2026, 12, 7, 23), v: 1 },
  { at: at(2026, 12, 6), v: 3 },
  { at: at(2026, 11, 30), v: 2 },
  { at: at(2026, 10, 1), v: 99 },
];

const week = { from: "2026-12-02", to: "2026-12-08" };
assert.equal(grainOf(week), "day");
const daily = timeline(rows, (r) => r.at, (r) => r.v, week);
assert.equal(daily.points.length, 7, "one bucket per day, ends included");
assert.deepEqual(daily.points.slice(-3).map((p) => p.value), [3, 6, 0], "late-evening times stay on their local day");
assert.equal(daily.points[0].label, "2 Dec");

const twoMonths = { from: "2026-10-12", to: "2026-12-08" };
assert.equal(grainOf(twoMonths), "week");
const weekly = timeline(rows, (r) => r.at, (r) => r.v, twoMonths);
assert.equal(weekly.points.at(-1)!.label, "7 Dec", "Monday-start weeks");
assert.deepEqual(weekly.points.slice(-2).map((p) => p.value), [2 + 3, 6]);
assert.equal(weekly.points.reduce((a, p) => a + p.value, 0), 11, "rows before the range are left out");

const year = { from: "2026-01-01", to: "2026-12-08" };
assert.equal(grainOf(year), "month");
const monthly = timeline(rows, (r) => r.at, (r) => r.v, year);
assert.equal(monthly.points.length, 12);
assert.deepEqual(monthly.points.slice(-3).map((p) => p.value), [99, 2, 9]);

assert.equal(addDays("2026-03-01", -1), "2026-02-28");
assert.ok(inRange(at(2026, 12, 8, 23), { from: "2026-12-08", to: "2026-12-08" }));
assert.equal(rangeError({ from: "2026-12-09", to: "2026-12-01" }, "2026-12-08"), "Dates can't be in the future.");
assert.equal(rangeError({ from: "2026-12-05", to: "2026-12-01" }, "2026-12-08"), "The start date must be on or before the end date.");
assert.equal(rangeError({ from: "", to: "2026-12-01" }, "2026-12-08"), "Choose both a start and an end date.");
assert.equal(rangeError(week, "2026-12-08"), null);
console.log("range.check ok");
