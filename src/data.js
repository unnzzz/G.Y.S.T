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
    const s = get();
    const p = s.profile;
    const [h, m] = (p.deliverAt || "08:00").split(":").map(Number);
    await LocalNotifications.cancel({
      notifications: [{ id: 1 }, { id: 2 }, ...[...Array(64)].map((_, k) => ({ id: 100 + k })), ...[...Array(14)].map((_, k) => ({ id: 300 + k }))],
    }).catch(() => {});
    // Paused: nothing at all until the pause ends.
    if (s.pausedUntil && s.pausedUntil > today()) return;
    const follow = followNotifications();
    if (follow.length) await LocalNotifications.schedule({ notifications: follow });
    // Each morning names that day's best quest, not "your cards are ready".
    const mornings = [];
    for (let k = 0; k < 14; k++) {
      const at = new Date();
      at.setDate(at.getDate() + k);
      at.setHours(h, m, 0, 0);
      if (at < new Date()) continue;
      const day = today(at);
      const best = bestQuest((s.deals[day] || []).map((id) => s.quests[id]).filter((q) => q && q.status === "open"));
      if (!best) continue;
      mornings.push({ id: 300 + k, title: morningTitle(best), body: morningBody(best), schedule: { at }, extra: { open: "quest", id: best.id } });
    }
    await LocalNotifications.schedule({
      notifications: [
        ...mornings,
        ...(mornings.length ? [] : [{ id: 1, title: "Today's quests are in", body: "Open GYST for today's quests.", schedule: { on: { hour: h, minute: m }, repeats: true } }]),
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

// The quest worth leading with: something dated today, then a reply to someone looking for you,
// then a person to write to, then a niche find.
export function bestQuest(qs) {
  const w = (q) => (q.date || q.eventDate ? 5 : 0) + (q.wanted ? 4 : 0) + (q.person?.email || q.organizer?.email ? 3 : 0) + (q.niche ? 2 : 0) + (q.diff === "wild" ? 1 : 0);
  return [...qs].sort((a, b) => w(b) - w(a))[0] || null;
}
const tonePrefix = () => ({ gentle: "Whenever you're ready: ", hype: "Today's big one: ", straight: "Today: " })[get().profile.tone] || "Today: ";
export function morningTitle(q) {
  const t = String(q.time || "");
  const evening = /pm/i.test(t) && parseInt(t, 10) >= 5 && parseInt(t, 10) < 12;
  if ((q.date || q.eventDate) && t) return `${evening ? "Tonight" : "Today"}, ${t}`;
  return tonePrefix().replace(/: $/, "");
}
export function morningBody(q) {
  return [q.title, q.priceText || q.price || "", q.address ? q.address.split(",")[0] : ""].filter(Boolean).join(" · ").slice(0, 160);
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
// A person (or a programs inbox) from a local place's website, shaped like a research item so it
// becomes an "Email …" quest with a ready draft.
function contactItem(c, goal, p) {
  const first = c.name ? c.name.split(" ")[0] : "";
  const role = c.role && c.role !== "Shared inbox" ? c.role : c.name ? "" : "programs team";
  const kind = String(c.orgKind || "").toLowerCase();
  const ask = /(gallery|museum|arts|studio)/.test(kind) || /curat|gallery|artistic/i.test(c.role || "")
    ? "how you find local people to show or work with, and whether there's a way for me to get involved"
    : /(school|college|university|education)/.test(kind) || /education/i.test(c.role || "")
      ? "which classes, workshops or programs you'd point someone like me to"
      : /event|program|community|volunteer/i.test(c.role || "") || !c.name
        ? "whether you need help at upcoming events, and how people like me usually get involved"
        : "what you'd suggest for someone at my stage, and whether there's a way to help out";
  const goalLc = goal.replace(/^./, (x) => x.toLowerCase());
  return {
    kind: "person",
    name: c.name || c.org,
    org: c.org,
    role: role ? `${role}${c.name ? ` at ${c.org}` : ""}` : `at ${c.org}`,
    what: `${c.name ? `${c.name} works at ${c.org}` : `${c.org}'s ${role}`}${c.address ? ` (${c.address.split(",")[0]})` : ""}, a ${(c.orgKind || "place").replace(/_/g, " ")} near you. Email from ${c.source}.`,
    outcome: "a local contact who can point you to the right people and rooms",
    url: c.page || c.orgUrl,
    sourceUrl: c.page || c.orgUrl,
    email: c.email,
    place: c.address || "",
    draft: `Hi${first ? " " + first : ""},\n\nI'm {name}, based in ${p.city || "the area"}. I'm working on ${goalLc} and came across ${c.org}. I'd love to know ${ask}.\n\nThank you,\n{name}`,
    niche: true,
    relevance: 8,
    because: "",
    verified: true,
    local: true,
  };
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
    const dom = (p.goals || []).find((x) => x.text === goal)?.domain || p.domain || "general";
    // Real people to write to from local places' own websites. Works without the AI.
    const nearP = fetch(apiBase() + `/api/people-near?domain=${encodeURIComponent(dom)}&city=${encodeURIComponent(p.city || "")}&goal=${encodeURIComponent(goal)}`, { signal: AbortSignal.timeout(90000) })
      .then((r) => r.json())
      .then((j) => (j.items || []).map((c) => contactItem(c, goal, p)))
      .catch(() => []);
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
    const near = await nearP;
    const names = new Set(items.map((x) => x.name.toLowerCase()));
    const emails = new Set(items.map((x) => x.email).filter(Boolean));
    const all = [...items, ...near.filter((x) => !emails.has(x.email) && !names.has(x.name.toLowerCase())), ...seeds.filter((x) => !names.has(x.name.toLowerCase()))];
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
  // Questions skipped during setup come first, one a day.
  const later = (s.profile.laterQs || []).find((q) => !(s.profile.answers || []).some((a) => a.q === q.q));
  if (later) {
    set((st) => {
      (st.aiQ ||= {})[day] = { q: later.q, chips: later.options || [], goal: later.goal };
      st.profile.laterQs = (st.profile.laterQs || []).filter((q) => q.q !== later.q);
    });
    window.dispatchEvent(new Event("gyst:question"));
    return;
  }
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
