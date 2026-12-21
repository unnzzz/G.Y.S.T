// Streaks. A day counts when you do something: finish a quest, log a win, or manifest on a rest day.
// - Scheduled rest days never break a streak (and don't add to it unless you manifest).
// - A shield forgives one missed day, at most once every 7 days, so one bad day never erases weeks.
// - Milestones at 3, 7, 14, 30, 60, 100 and 365 days.
import { get, today, daysAgo } from "./store.js";
import { isRest } from "./plan.js";

export const MILESTONES = [3, 7, 14, 30, 60, 100, 365];
const keyOf = (i) => daysAgo(i);

function active(s) {
  return new Set(s.ledger.map((e) => today(new Date(e.at))));
}

export function streakInfo(s = get()) {
  const on = active(s);
  const first = [...on].sort()[0];
  const ago = (k) => Math.round((Date.parse(today() + "T12:00:00") - Date.parse(k + "T12:00:00")) / 86400000);
  const firstAgo = first ? ago(first) : -1;

  // Current streak: walk back from today.
  let cur = 0;
  const shields = [];
  let lastShield = null;
  for (let i = 0; i <= Math.min(firstAgo, 800); i++) {
    const k = keyOf(i);
    if (on.has(k)) cur++;
    else if (i === 0) continue; // today isn't over yet
    else if (isRest(k, s)) continue; // protected
    else if (lastShield === null || i - lastShield >= 7) {
      shields.push(k);
      lastShield = i;
    } else break;
  }
  // A shield at the very start of the chain would just pad it: drop trailing shields.
  while (shields.length && cur === 0) shields.pop();

  // Longest streak: walk forward through history with the same rules.
  let run = 0,
    best = 0,
    lastS = null;
  for (let i = firstAgo; i >= 0; i--) {
    const k = keyOf(i);
    if (on.has(k)) run++;
    else if (i === 0) continue;
    else if (isRest(k, s)) continue;
    else if (lastS === null || lastS - i >= 7) lastS = i;
    else {
      run = 0;
      lastS = null;
    }
    best = Math.max(best, run);
  }
  best = Math.max(best, cur);

  const doneToday = on.has(today());
  const restToday = isRest(today(), s);
  const next = MILESTONES.find((m) => m > cur) || null;
  const prev = [...MILESTONES].reverse().find((m) => m <= cur) || 0;

  // This week, Monday to Sunday.
  const wd = (new Date().getDay() + 6) % 7;
  const week = [...Array(7)].map((_, k) => {
    const i = wd - k;
    const key = keyOf(i);
    const label = ["M", "T", "W", "T", "F", "S", "S"][k];
    let state;
    if (i < 0) state = isRest(key, s) ? "rest" : "future";
    else if (on.has(key)) state = "done";
    else if (i === 0) state = restToday ? "rest" : "today";
    else if (isRest(key, s)) state = "rest";
    else if (shields.includes(key)) state = "shield";
    else state = "miss";
    return { key, label, state };
  });
  return {
    current: cur,
    longest: best,
    doneToday,
    restToday,
    atRisk: cur > 0 && !doneToday && !restToday,
    shields,
    shieldReady: !shields.length || ago(shields[0]) >= 7,
    next,
    toNext: next ? next - cur : 0,
    progress: next ? (cur - prev) / (next - prev) : 1,
    week,
    on,
  };
}

export const streak = (s = get()) => streakInfo(s).current;
