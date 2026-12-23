// The 30-day plan. Every day ahead gets its own quests (a rest day gets none), all on the calendar.
// The plan follows what you do: finish or skip quests, add a person, change your goal,
// city or rest days, and the days you haven't touched are re-dealt. Days you edited, moved or added to stay as you set them.
import { goalForDay } from "./goals.js";
import { get, set, today } from "./store.js";
import { deal, autoBold } from "./engine.js";
import { loadOpportunities } from "./data.js";

const DAY = 86400000;
export const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const dayKey = (i) => today(new Date(Date.now() + i * DAY));

// Rest days: one weekday a week by default (Sunday). A single date can be switched either way.
export function isRest(day, s = get()) {
  const o = s.restDates?.[day];
  if (o !== undefined) return o;
  return (s.profile.restDays ?? [0]).includes(new Date(day + "T12:00:00").getDay());
}

const signature = (s) =>
  [
    "relevance-v2", // bump to re-check every planned day after a rules change
    s.ledger.length,
    s.people.length,
    Object.values(s.quests).filter((q) => q.status !== "open").length,
    s.profile.goal,
    s.profile.domain,
    (s.profile.goals || []).map((g) => g.id + g.on + g.lead).join(),
    Math.round(autoBold(s)),
    s.profile.minutes,
    s.profile.city,
    s.profile.freeOnly,
    (s.profile.restDays ?? [0]).join(),
    JSON.stringify(s.restDates || {}),
    Object.values(s.research || {}).map((r) => r.at).join(),
  ].join("|");
const hash = (str) => [...str].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);

// Fills the next 30 days. Returns true when something changed.
export async function ensurePlan({ force = false } = {}) {
  const s0 = get();
  if (!s0.profile.domain) return false;
  const sig = signature(s0);
  const needsToday = !isRest(today(), s0) && !s0.deals[today()]?.length && s0.planTried !== today();
  if (!force && !needsToday && s0.planSig === sig && s0.planThrough >= dayKey(29)) return false;
  const opps = await loadOpportunities().catch(() => []);
  set((s) => {
    const isAuto = (q) => q && q.auto && q.status === "open" && !q.manual;
    // A feed quest that no longer passes the relevance check is taken off every day it's on,
    // as long as you haven't started it. Wrong quests are worse than fewer quests.
    const live = new Set(opps.map((o) => o.url).filter(Boolean));
    const fromFeed = (q) => q?.source && !q.researched && !q.match && !q.personId && q.url;
    // Only when the feed answered: an empty answer (offline) must not wipe anything.
    if (opps.length)
      for (let i = 0; i < 30; i++) {
        const key = dayKey(i);
        const ids = s.deals[key] || [];
        const drop = ids.filter((id) => isAuto(s.quests[id]) && fromFeed(s.quests[id]) && !live.has(s.quests[id].url));
        if (!drop.length) continue;
        s.deals[key] = ids.filter((id) => !drop.includes(id));
        drop.forEach((id) => delete s.quests[id]);
        if (i === 0 && s.deals[key].length) {
          const have = new Set(s.deals[key].map((id) => s.quests[id]?.template));
          const extra = deal(opps, { day: key, seed: hash(key + "refill"), avoid: have, goal: goalForDay(s.profile, 0) }).filter((q) => !have.has(q.template)).slice(0, Math.max(0, 5 - s.deals[key].length));
          for (const q of extra) ((q.auto = true), (s.quests[q.id] = q), s.deals[key].push(q.id));
        }
      }
    // Which templates each day uses. A template can come back after a week, so 30 days never run dry.
    const byDay = Array.from({ length: 30 }, () => new Set());
    // Today keeps the cards you've seen, unless every one is an untouched generic card from before research.
    const generic = (q) => isAuto(q) && !q.researched && !q.source && !q.personId;
    const keepDay = (i, qs) => (i === 0 ? qs.length > 0 && !qs.every(generic) : qs.some((q) => !isAuto(q)));
    for (let i = 0; i < 30; i++) {
      const qs = (s.deals[dayKey(i)] || []).map((id) => s.quests[id]).filter(Boolean);
      if (keepDay(i, qs)) qs.forEach((q) => q.template && byDay[i].add(q.template));
    }
    for (let i = 0; i < 30; i++) {
      const key = dayKey(i);
      const ids = s.deals[key] || [];
      const qs = ids.map((id) => s.quests[id]).filter(Boolean);
      if (keepDay(i, qs)) continue;
      for (const id of ids) if (s.quests[id]?.auto) delete s.quests[id];
      if (isRest(key, s)) {
        delete s.deals[key];
        continue;
      }
      const avoid = new Set();
      for (let j = Math.max(0, i - 6); j <= Math.min(29, i + 6); j++) if (j !== i) byDay[j].forEach((t) => avoid.add(t));
      const cards = deal(opps, { day: key, seed: hash(key + sig), avoid, goal: goalForDay(s.profile, i) });
      for (const q of cards) {
        q.auto = true;
        q.planned = i > 0;
        s.quests[q.id] = q;
        if (q.template) byDay[i].add(q.template);
      }
      s.deals[key] = cards.map((q) => q.id);
    }
    s.planTried = today();
    s.planSig = sig;
    s.planThrough = dayKey(29);
  });
  return true;
}

// Add your own quest to any day, or move one. Marks the day as yours so the plan leaves it alone.
export function moveQuest(id, day) {
  set((s) => {
    for (const k of Object.keys(s.deals)) s.deals[k] = s.deals[k].filter((x) => x !== id);
    (s.deals[day] ||= []).push(id);
    if (s.quests[id]) s.quests[id].manual = true;
    if (s.restDates?.[day] === true) s.restDates[day] = false;
  });
}
export function addQuestOn(q, day) {
  q.manual = true;
  set((s) => {
    s.quests[q.id] = q;
    (s.deals[day] ||= []).push(q.id);
    if (isRest(day, s)) (s.restDates ||= {})[day] = false;
  });
}
export function setRest(day, on) {
  set((s) => {
    (s.restDates ||= {})[day] = on;
  });
}
