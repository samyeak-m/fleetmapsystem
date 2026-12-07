import assert from "node:assert/strict";
import { insertVia } from "./via";

const o = { lat: 27.7, lng: 85.3 };
const d = { lat: 27.7, lng: 85.5 };
const a = { lat: 27.71, lng: 85.35 };
const b = { lat: 27.71, lng: 85.45 };
assert.deepEqual(insertVia(o, [], d, a), [a]);
assert.deepEqual(insertVia(o, [a], d, b), [a, b], "a later point goes after");
assert.deepEqual(insertVia(o, [b], d, a), [a, b], "an earlier point goes before");
const c = { lat: 27.71, lng: 85.4 };
assert.deepEqual(insertVia(o, [a, b], d, c), [a, c, b], "a point between two goes between them");
console.log("via.check ok");
