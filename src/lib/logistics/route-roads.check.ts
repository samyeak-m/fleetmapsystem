// Run: npx tsx src/lib/logistics/route-roads.check.ts
import assert from "node:assert/strict";
import { roadsOnRoute, routeConditions, summariseRoute, type RoadState } from "./route-roads";
import { db } from "@/lib/network/store";

const road = (name: string, line: number[][], extra: Partial<RoadState> = {}): RoadState => ({
  name, line, toleranceM: 150, grade: "good", closed: false, unverified: false, label: "Good road", ...extra,
});
const east = road("East road", [[85.30, 27.70], [85.40, 27.70]], { grade: "poor", label: "Poor surface" });
const shut = road("Shut road", [[85.30, 27.75], [85.40, 27.75]], { grade: null, closed: true, label: "Under construction" });

const along = [[85.31, 27.7005], [85.35, 27.7005], [85.39, 27.7005]];
const across = [[85.35, 27.65], [85.35, 27.75 - 0.0001], [85.35, 27.80]];

assert.deepEqual(roadsOnRoute(along, [east, shut]).map((r) => r.name), ["East road"], "running along a road counts");
assert.deepEqual(roadsOnRoute(across, [east]).map((r) => r.name), [], "crossing a road does not");
assert.equal(summariseRoute([]).worstCondition, "unknown", "no surveyed road is unknown, not good");
const s = summariseRoute([east, shut]);
assert.equal(s.worstCondition, "poor");
assert.ok(s.hasActiveClosure);
assert.deepEqual(s.warnings, ["East road: poor surface.", "Shut road is closed: under construction."]);

const seg = db().segments.find((x) => x.geometry.length > 5)!;
const line = seg.geometry.map(([lat, lng]) => [lng, lat]);
const t = performance.now();
const national = db().segments.map((x) => road(x.name, x.geometry.map(([lat, lng]) => [lng, lat]), { toleranceM: 300 }));
const long = Array.from({ length: 12 }, () => db().segments.flatMap((x) => x.geometry.map(([lat, lng]) => [lng, lat]))).flat();
roadsOnRoute(long, national);
assert.ok(roadsOnRoute(line, national).some((r) => r.name === seg.name), "a route on a national segment finds it");
assert.ok(performance.now() - t < 2000, "a long national route matches in well under 2 s");

const half = [[85.30, 27.7005], [85.35, 27.7005], [85.35, 27.65]];
const pieces = routeConditions(half, [east]);
assert.equal(pieces.length, 1, "one piece on the east road");
assert.ok(pieces[0].line.every((p) => Math.abs(p[1] - 27.7005) < 1e-9 || Math.abs(p[0] - 85.35) < 1e-9), "pieces follow the route, never the road");
assert.ok(Math.abs(pieces[0].line.at(-1)![0] - 85.35) < 1e-9 && pieces[0].line.at(-1)![1] > 27.698, "the piece ends where the route leaves the road");
assert.deepEqual(routeConditions(across, [east]), [], "crossing a road tags nothing");

console.log("route roads: all checks passed");
