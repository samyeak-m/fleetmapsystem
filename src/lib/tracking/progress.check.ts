import assert from "node:assert/strict";
import { progressAlong, trackingState, LIVE_FOR_MS } from "./progress";

const line = [[85.3, 27.7], [85.31, 27.7], [85.32, 27.7]];

const start = progressAlong(line, { lat: 27.7, lng: 85.3 })!;
assert.equal(start.percent, 0);
const mid = progressAlong(line, { lat: 27.7001, lng: 85.31 })!;
assert.equal(mid.percent, 50);
assert.ok(mid.onRoute);
assert.ok(Math.abs(mid.remainingKm - 0.985) < 0.02, `remaining ${mid.remainingKm}`);
const end = progressAlong(line, { lat: 27.7, lng: 85.33 })!;
assert.equal(end.percent, 100);
assert.equal(end.onRoute, true, "past the end but within the tolerance");
const away = progressAlong(line, { lat: 27.75, lng: 85.31 })!;
assert.equal(away.onRoute, false);
assert.equal(progressAlong([[85.3, 27.7]], { lat: 27.7, lng: 85.3 }), null);

const now = Date.parse("2026-12-07T10:00:00Z");
const fix = (ms: number) => ({ vehicleId: "v", driverId: "d", deliveryId: "x", lat: 0, lng: 0, accuracy: 5, speedKmh: null, heading: null, at: new Date(now - ms).toISOString() });
assert.equal(trackingState(undefined, now), "none");
assert.equal(trackingState(fix(LIVE_FOR_MS), now), "live");
assert.equal(trackingState(fix(LIVE_FOR_MS + 1), now), "stale");
console.log("progress.check ok");
