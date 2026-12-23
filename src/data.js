import { followNotifications } from "./followups.js";
// Live opportunities and reminders.
import { get, set } from "./store.js";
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
  const q = new URLSearchParams({
    goal: goal || "",
    domain: domain || "",
    city: city || "",
    feeds: JSON.stringify(feeds),
  });
  const r = await fetch(apiBase() + "/api/opportunities?" + q, {
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) return [];
  const items = (await r.json()).items || [];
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
          title: "Your 3 cards are in",
          body: "Easy, stretch and a spicy wild card. Prep's done.",
          schedule: { on: { hour: h, minute: m }, repeats: true },
        },
        {
          id: 2,
          title: "10-second check-in",
          body: "Done? How did it feel? Meet anyone?",
          schedule: { on: { hour: 20, minute: 30 }, repeats: true },
        },
      ],
    });
  } catch {}
}

export const clearOpportunityCache = () => (cache = null);

// ---------- Research: real, named opportunities for each goal ----------
// Runs in the background (about a minute), saves to state, then re-plans the days.
const running = new Set();
const goalsOf = (p) => {
  const gs = (p.goals || []).filter((g) => g.on !== false).map((g) => g.text);
  return [...new Set([p.goal, ...gs].filter(Boolean))].slice(0, 4);
};
export function researchState(goal = get().profile.goal) {
  const key = researchKey(goal || "");
  if (running.has(key)) return "running";
  const r = get().research?.[key];
  if (!r) return "none";
  if (r.error === "no-ai") return "no-ai";
  if (r.error) return "error";
  return r.items.length ? "ready" : "empty";
}
export async function startResearch({ force = false, profile = null } = {}) {
  const p = profile || get().profile;
  const jobs = goalsOf(p).map(async (goal) => {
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
        body: JSON.stringify({ goal, city: p.city || "", profile: { lane: p.lane, stage: p.stage, budget: p.budget, travel: p.travel } }),
        signal: AbortSignal.timeout(240000),
      });
      const j = await r.json();
      items = j.items || [];
      error = j.error || null;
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
  } catch {}
}
