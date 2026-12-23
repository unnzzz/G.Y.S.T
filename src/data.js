import { relevantUmich } from "./umich.js";
import { aboutForAI } from "./about.js";
import { followNotifications } from "./followups.js";
// Live opportunities and reminders.
import { get, set, today } from "./store.js";
import { researchKey } from "./engine.js";
import { seedItems } from "./exact.js";
import { apiBase } from "./clover.js";
import { native } from "./ui.js";

let cache = null;
export async function loadOpportunities(
  { goal, domain, city } = get().profile,
) {
  const p = get().profile;
  const feeds = [...(p.feeds || []), ...(p.calFeeds || [])].map(({ name, url }) => ({
    name,
    url,
  }));
  const key = [goal, domain, city, JSON.stringify(feeds)].join("|");
  if (cache?.key === key && Date.now() - cache.at < 3600000) return cache.items;
  // Every active goal, so items are judged against what the person actually wants.
  const allGoals = [...new Set([goal, ...(p.goals || []).filter((g) => g.on !== false).map((g) => g.text)].filter(Boolean))].slice(0, 4).join(" | ");
  const q = new URLSearchParams({
    goal: allGoals,
    domain: domain || "",
    city: city || "",
    feeds: JSON.stringify(feeds),
  });
  const [server, umich] = await Promise.all([
    fetch(apiBase() + "/api/opportunities?" + q, { signal: AbortSignal.timeout(60000) })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((j) => j.items || [])
      .catch(() => []),
    relevantUmich(city || "", allGoals),
  ]);
  const items = [...server, ...umich];
  cache = { key, at: Date.now(), items };
  return items;
}

// Morning deal + evening check-in reminders (iOS local notifications). Ask only when first needed.
export async function scheduleReminders() {
  if (!native) return;
  try {
    const { LocalNotifications } =
      await import("@capacitor/local-notifications");
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== "granted") return;
    const p = get().profile;
    const [h, m] = (p.deliverAt || "08:00").split(":").map(Number);
    await LocalNotifications.cancel({
      notifications: [{ id: 1 }, { id: 2 }, ...[...Array(64)].map((_, k) => ({ id: 100 + k }))],
    }).catch(() => {});
    const follow = followNotifications();
    if (follow.length) await LocalNotifications.schedule({ notifications: follow });
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 1,
          title: "Today's quests are in",
          body: "Easy, stretch and a spicy wild card. Prep's done.",
          schedule: { on: { hour: h, minute: m }, repeats: true },
        },
        {
          id: 2,
          title: "Log today",
          body: "How did today's quests go? Add who you met, your pictures and anything to save.",
          schedule: { on: { hour: 20, minute: 30 }, repeats: true },
          extra: { open: "log" },
        },
      ],
    });
  } catch {}
}

// On the web: one evening reminder to log the day, shown if the app is open (or in the background tab).
let nudgeT = null;
export async function eveningNudge() {
  if (native) return scheduleReminders();
  if (!("Notification" in window)) return;
  if (Notification.permission === "default") await Notification.requestPermission().catch(() => {});
  if (Notification.permission !== "granted" || nudgeT) return;
  const at = new Date();
  at.setHours(20, 30, 0, 0);
  const ms = at - Date.now();
  if (ms < 0) return;
  nudgeT = setTimeout(() => {
    nudgeT = null;
    if (get().journal?.[today()]?.logged) return;
    const n = new Notification("Log today", { body: "How did today's quests go? Add who you met, your pictures and anything to save.", tag: "gyst-log" });
    n.onclick = () => (window.focus(), (location.hash = "#today"), window.dispatchEvent(new Event("gyst:log")));
  }, ms);
}

export const clearOpportunityCache = () => (cache = null);

// ---------- Research: real, named opportunities for each goal ----------
// Runs in the background (about a minute), saves to state, then re-plans the days.
const running = new Set();
const goalsOf = (p) => {
  const gs = (p.goals || []).filter((g) => g.on !== false).map((g) => g.text);
  return [...new Set([p.goal, ...gs].filter(Boolean))].slice(0, 8);
};
export function researchState(goal = get().profile.goal) {
  const key = researchKey(goal || "");
  if (running.has(key)) return "running";
  const r = get().research?.[key];
  if (!r) return "none";
  if (r.error === "no-ai") return "no-ai";
  if (/^ai:/.test(r.error || "")) return "ai-error";
  if (r.error) return "error";
  return r.items.length ? "ready" : "empty";
}
export async function startResearch({ force = false, profile = null, only = null } = {}) {
  const p = profile || get().profile;
  const jobs = goalsOf(p).filter((g) => !only || g === only).map(async (goal) => {
    const key = researchKey(goal, p.city || "");
    const have = get().research?.[key];
    if (running.has(key) || (!force && have && Date.now() - have.at < (have.error ? 600000 : 7 * 864e5))) return;
    running.add(key);
    window.dispatchEvent(new CustomEvent("gyst:research"));
    const seeds = seedItems(goal, p.city || "");
    let items = [], error = null;
    try {
      const r = await fetch(apiBase() + "/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal, city: p.city || "", profile: { lane: p.lane, stage: p.stage, budget: p.budget, travel: p.travel, answers: answersFor(p, goal), about: aboutForAI(), domain: (p.goals || []).find((x) => x.text === goal)?.domain || p.domain, desire: (p.desire || "").slice(0, 1500), steps: ((p.goals || []).find((x) => x.text === goal)?.steps || []).slice(0, 6) } }),
        signal: AbortSignal.timeout(480000),
      });
      const j = await r.json();
      items = j.items || [];
      error = j.error ? (j.detail ? `${j.error}: ${j.detail}` : j.error) : null;
    } catch {
      error = "offline";
    }
    const names = new Set(items.map((x) => x.name.toLowerCase()));
    const all = [...items, ...seeds.filter((x) => !names.has(x.name.toLowerCase()))];
    set((s) => {
      (s.research ||= {})[key] = { at: Date.now(), items: all, error: all.length ? null : error };
    });
    running.delete(key);
    window.dispatchEvent(new CustomEvent("gyst:research", { detail: { done: true } }));
  });
  await Promise.all([...jobs, discoverCalendars({ force, profile: p })]);
}

// Local university, library, museum and city calendars, found once per city and then read directly.
async function discoverCalendars({ force = false, profile } = {}) {
  const city = (profile.city || "").trim();
  if (!city) return;
  const have = get().profile.calFound;
  if (!force && have?.city === city.toLowerCase() && Date.now() - have.at < (have.n ? 7 * 864e5 : 864e5)) return;
  try {
    const r = await fetch(apiBase() + "/api/calendars", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ city }),
      signal: AbortSignal.timeout(180000),
    });
    const { calendars = [] } = await r.json();
    set((s) => {
      s.profile.calFeeds = calendars.map(({ name, url, kind }) => ({ name, url, kind }));
      s.profile.calFound = { city: city.toLowerCase(), at: Date.now(), n: calendars.length };
    });
    if (calendars.length) window.dispatchEvent(new CustomEvent("gyst:research", { detail: { done: true } }));
  } catch {
    // Failed: try again in an hour, not on every redraw.
    set((s) => void (s.profile.calFound = { city: city.toLowerCase(), at: Date.now() - 864e5 + 3600e3, n: 0 }));
  }
}

// ---------- Clover's daily question, written for this goal ----------
export async function loadDailyQuestion() {
  const s = get();
  const day = today();
  const goals = (s.profile.goals || []).filter((g) => g.on !== false).map((g) => g.text);
  if (s.aiQ?.[day] || !goals.length) return;
  // A different goal each day, so every goal's quests get sharper over time.
  const goal = goals[Math.floor(Date.now() / 864e5) % goals.length];
  try {
    const r = await fetch(apiBase() + "/api/question", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goal, about: aboutForAI(), answers: (s.profile.answers || []).filter((a) => a.goal === goal).slice(0, 20), recent: Object.values(s.answers || {}).slice(-10) }),
      signal: AbortSignal.timeout(30000),
    });
    const j = await r.json();
    if (j.q) {
      set((st) => void ((st.aiQ ||= {})[day] = { q: j.q, chips: j.chips || [], goal }));
      window.dispatchEvent(new Event("gyst:question"));
    }
  } catch {}
}

// ---------- A guided meditation, written for this person, once a day ----------
export async function loadMeditation() {
  const s = get();
  const day = today();
  if (s.meditation?.day === day) return s.meditation;
  try {
    const r = await fetch(apiBase() + "/api/meditation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: s.profile.name, city: s.profile.city, goals: (s.profile.goals || []).filter((g) => g.on !== false).map((g) => g.text), about: aboutForAI(), answers: (s.profile.answers || []).slice(0, 10) }),
      signal: AbortSignal.timeout(40000),
    });
    const j = await r.json();
    if (j.paragraphs?.length) {
      const m = { day, title: j.title, paragraphs: j.paragraphs, mantra: j.mantra };
      set((st) => void (st.meditation = m));
      return m;
    }
  } catch {}
  return null;
}

export const researchError = (goal = get().profile.goal) => get().research?.[researchKey(goal || "")]?.error || "";

// The answers about this goal first (the follow-up questions are asked per goal), then the rest.
function answersFor(p, goal) {
  const words = new Set(String(goal).toLowerCase().match(/[a-z]{4,}/g) || []);
  const fit = (a) => (String(a.goal || "").toLowerCase().match(/[a-z]{4,}/g) || []).some((w) => words.has(w));
  const all = p.answers || [];
  return [...all.filter((a) => a.goal === goal), ...all.filter((a) => a.goal !== goal && fit(a)), ...all.filter((a) => a.goal !== goal && !fit(a))].slice(0, 30);
}
