import assert from "node:assert/strict";
globalThis.localStorage = { _: {}, getItem(k) { return this._[k] ?? null; }, setItem(k, v) { this._[k] = v; } };
globalThis.document = { addEventListener() {}, querySelector: () => null, createElement: () => ({ style: {}, classList: { add() {}, remove() {} } }), body: { append() {} } };
globalThis.window = globalThis;
globalThis.matchMedia = () => ({ matches: false });
const { streakInfo } = await import("./src/streaks.js");
const { daysAgo } = await import("./src/store.js");
const at = (n) => new Date(daysAgo(n) + "T12:00:00").getTime();
const mk = (days, restDays = []) => ({ ledger: days.map((n) => ({ at: at(n), type: "seed" })), profile: { restDays }, restDates: {} });

// 5 days in a row ending today
assert.equal(streakInfo(mk([0, 1, 2, 3, 4])).current, 5);
// today not done yet does not break it
assert.equal(streakInfo(mk([1, 2, 3])).current, 3);
assert.equal(streakInfo(mk([1, 2, 3])).atRisk, true);
// one missed day is forgiven by a shield
const sh = streakInfo(mk([0, 1, 3, 4, 5]));
assert.equal(sh.current, 5);
assert.equal(sh.shields.length, 1);
// two misses within a week break it
assert.equal(streakInfo(mk([0, 3, 6])).current, 1);
// a scheduled rest day never breaks it
const wd = (n) => new Date(at(n)).getDay();
const rest = streakInfo(mk([0, 2, 3], [wd(1)]));
assert.equal(rest.current, 3);
assert.equal(rest.shields.length, 0);
// longest is kept after a break
assert.ok(streakInfo(mk([0, 10, 11, 12, 13, 14])).longest >= 5);
// milestone progress
const m = streakInfo(mk([0, 1, 2, 3, 4]));
assert.equal(m.next, 7);
console.log("ok: streaks");
