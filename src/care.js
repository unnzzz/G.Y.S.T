// Small things that make GYST kinder and easier to live with:
// rating quests, snoozing them, a low-energy day, pausing a goal or the whole app, Clover's tone,
// and the "you said…" line that shows Clover remembers your answers.
import { get, set, today, uid } from "./store.js";
import { esc, icon, $, $$, sheet, toast, buzz } from "./ui.js";
import { apiBase } from "./clover.js";
import { build } from "./engine.js";

const DAY = 864e5;
export const dayPlus = (n, from = new Date()) => today(new Date(from.getTime() + n * DAY));
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };

// ---------- Ratings ----------
export const RATES = [
  ["great", "Great", "heart"],
  ["meh", "Not for me", "close"],
  ["wrong", "Wrong info", "shield"],
];
export function rateHTML(q) {
  return `<div class="rateRow" role="group" aria-label="Rate this quest"><span>${q.rating ? "Thanks, Clover will learn from this." : "Is this a good quest for you?"}</span>${RATES.map(([v, label, ic]) => `<button class="pill sm ${q.rating === v ? "on" : ""}" data-rate="${v}" aria-pressed="${q.rating === v}">${icon(ic)} ${label}</button>`).join("")}</div>`;
}
// Returns true when the quest should leave today's hand.
export function rate(id, v, note = "") {
  const q = get().quests[id];
  if (!q) return false;
  set((s) => {
    s.quests[id].rating = v;
    (s.ratings ||= {})[q.url || q.id] = v;
    (s.ratingLog ||= []).push({ v, kind: q.kind, host: host(q.url), niche: !!q.niche, at: Date.now() });
    s.ratingLog = s.ratingLog.slice(-200);
  });
  // Every rating goes to the server log too, so quest quality can be measured across users.
  fetch(apiBase() + "/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ v, note: String(note).slice(0, 300), title: q.title, url: q.url, kind: q.kind, niche: !!q.niche, source: q.source, goal: q.goalText || get().profile.goal, city: get().profile.city }),
  }).catch(() => {});
  return v !== "great" && q.status === "open";
}

// ---------- Snooze ----------
export function snoozeOptions() {
  const d = new Date();
  const sat = (6 - d.getDay() + 7) % 7 || 7;
  return [
    ["Tomorrow", dayPlus(1)],
    ["This weekend", dayPlus(d.getDay() === 6 ? 1 : sat)],
    ["Next week", dayPlus(7)],
  ];
}
// Moves a quest to another day. The caller deals a replacement for today.
export function snooze(id, day) {
  const q = get().quests[id];
  if (!q) return;
  const copy = { ...structuredClone(q), id: uid(), manual: true, auto: false, snoozedFrom: today(), createdAt: Date.now() };
  set((s) => {
    s.quests[copy.id] = copy;
    (s.deals[day] ||= []).push(copy.id);
    (s.snoozed ||= {})[q.url || q.id] = day;
  });
  toast(`Moved to ${new Date(day + "T12:00:00").toLocaleDateString(undefined, { weekday: "long" })}`);
}

// ---------- Low-energy day ----------
// Swaps every untouched card for a gentle one on the same goal. Easy to undo.
function gentleFor(q, k) {
  const goal = q.goalText || get().profile.goal || "your goal";
  const list = [
    q.url && { kind: "explore", title: `Save “${(q.researched?.name || q.title).slice(0, 60)}” for later`, why: "No pressure to act today. Saving it keeps the door open, and it'll be here when you have more in the tank.", steps: ["Open the link", "Tap Save for later", "That's it"], link: q.url },
    { kind: "show", title: "Write one line about why this matters to you", why: `Just one sentence about “${goal}”. Reconnecting with the why is enough for a low day.`, steps: ["Open your notes", "Write one sentence", "Done"] },
    { kind: "give", title: "Send a two-line thank-you", why: "Gratitude takes a minute and keeps your people close. Pick anyone who helped you, even a little.", steps: ["Pick one person", "Write two lines", "Send"] },
    { kind: "explore", title: "Look at work you love for 10 minutes", why: "Taking in good work counts. It refills you for tomorrow.", steps: ["Pick one artist, film, book or account", "Look for 10 minutes, no scrolling elsewhere"] },
    { kind: "explore", title: "A 10-minute walk, no phone", why: "Rest is part of it. Ideas and luck often show up when you step away.", steps: ["Put the phone away", "Walk for 10 minutes"] },
  ].filter(Boolean);
  const { link, ...t } = list[k % list.length];
  const g = build({ id: "gentle:" + k, diff: "easy", min: 5, ...t, url: link || null });
  return { ...g, goalId: q.goalId, goalText: q.goalText, manual: true, gentle: true };
}
export function lowEnergy() {
  const day = today();
  const s0 = get();
  const ids = s0.deals[day] || [];
  const swaps = [];
  set((s) => {
    s.deals[day] = ids.map((id, k) => {
      const q = s.quests[id];
      if (!q || q.status !== "open" || q.gentle) return id;
      const g = gentleFor(q, k);
      s.quests[g.id] = g;
      swaps.push({ from: id, to: g.id });
      return g.id;
    });
    (s.lowDay ||= {})[day] = { swapped: swaps, at: Date.now() };
  });
  return swaps.length;
}
export function undoLowEnergy() {
  const day = today();
  const low = get().lowDay?.[day];
  if (!low) return;
  set((s) => {
    const back = new Map(low.swapped.map((x) => [x.to, x.from]));
    s.deals[day] = (s.deals[day] || []).map((id) => (back.has(id) && s.quests[id]?.status !== "done" ? back.get(id) : id));
    delete s.lowDay[day];
  });
}
export const isLowDay = () => !!get().lowDay?.[today()];

// ---------- Pause ----------
export function pauseGoal(goalId, days = 7) {
  set((s) => {
    const g = (s.profile.goals || []).find((x) => x.id === goalId);
    if (g) g.pausedUntil = days ? dayPlus(days) : null;
  });
}
export function pauseAll(days) {
  set((s) => void (s.pausedUntil = days ? dayPlus(days) : null));
}
export function pausedCard() {
  const until = get().pausedUntil;
  if (!until || until <= today()) return "";
  return `<section class="card restDay paused"><h3>GYST is paused</h3><p class="sub">No quests and no reminders until ${new Date(until + "T12:00:00").toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}. Your streak is safe. Come back whenever you like.</p><div class="rowBtns"><button class="btn coral" id="unpause">I'm back</button></div></section>`;
}
export function openPause(onDone) {
  const goals = (get().profile.goals || []).filter((g) => g.on !== false);
  const { el, close } = sheet(`<div class="formSheet"><h2>Take a break</h2>
    <p class="sub">Your streak is safe while you're paused. Nothing is deleted.</p>
    ${goals.length > 1 ? `<h4 class="mini">Pause one goal for a week</h4><div class="checks">${goals.map((g) => `<button class="check ${g.pausedUntil > today() ? "on" : ""}" data-pg="${g.id}"><span class="box">${icon("check")}</span><span>${esc(g.text)}${g.pausedUntil > today() ? ` <small>until ${esc(g.pausedUntil)}</small>` : ""}</span></button>`).join("")}</div>` : ""}
    <h4 class="mini">Pause everything</h4>
    <div class="seg">${[[3, "3 days"], [7, "A week"], [14, "Two weeks"]].map(([n, l]) => `<button data-pa="${n}">${l}</button>`).join("")}</div>
    ${get().pausedUntil > today() ? `<button class="btn ghost wide" id="pa0">Unpause now</button>` : ""}
  </div>`);
  $$("[data-pg]", el).forEach((b) => (b.onclick = () => {
    const g = goals.find((x) => x.id === b.dataset.pg);
    const on = g.pausedUntil > today();
    pauseGoal(g.id, on ? 0 : 7);
    g.pausedUntil = on ? null : dayPlus(7);
    b.classList.toggle("on", !on);
    buzz("light");
    toast(on ? `“${g.text}” is back` : `“${g.text}” paused for a week`);
    onDone?.();
  }));
  $$("[data-pa]", el).forEach((b) => (b.onclick = () => (pauseAll(+b.dataset.pa), close(), toast("Paused. Rest well."), onDone?.())));
  $("#pa0", el) && ($("#pa0", el).onclick = () => (pauseAll(0), close(), onDone?.()));
}

// ---------- Tone ----------
export const TONES = [
  ["gentle", "Gentle", "Soft, encouraging, no pressure"],
  ["hype", "Hype", "Big energy, cheering you on"],
  ["straight", "Straight-talking", "Short and direct"],
];
export const tone = () => get().profile.tone || "gentle";
const T = {
  morning: {
    gentle: "Whenever you're ready: ",
    hype: "Today's big one: ",
    straight: "Today: ",
  },
};
export const toned = (k) => {
  const v = T[k]?.[tone()];
  return Array.isArray(v) ? v[Math.floor(Math.random() * v.length)] : v || "";
};

// ---------- Clover remembers ----------
const STOP = new Set("about after again also always another because been being could doing every from have into just like make more most much need only other really should some something still than that their them then there these they thing things think this those through want what when where which while with would your yours yourself".split(" "));
const words = (t) => String(t || "").toLowerCase().match(/[a-z][a-z'-]{4,}/g)?.filter((w) => !STOP.has(w)) || [];
// One line that ties a quest to something the person told Clover. Empty when nothing fits.
export function rememberLine(q, p = get().profile) {
  if (q.because) return q.because;
  const answers = [...(p.answers || [])].sort((a, b) => (b.goal === q.goalText) - (a.goal === q.goalText));
  const all = answers.map((a) => a.a).join(" ").toLowerCase();
  const when = q.date || q.eventDate;
  const dow = when ? new Date(when + "T12:00:00").getDay() : -1;
  if (/weekend|saturday|sunday/.test(all) && (dow === 0 || dow === 6)) return `You said weekends work best, and this is on a ${dow === 6 ? "Saturday" : "Sunday"}.`;
  const hr = parseInt(String(q.time || ""), 10) + (/pm/i.test(q.time || "") && !/12/.test(q.time) ? 12 : 0);
  if (/evening|after work|night/.test(all) && hr >= 17) return `You said evenings are easier, and this starts at ${q.time}.`;
  if (/money|budget|cost|afford|free only|broke/.test(all) && q.price === "Free") return "You mentioned money is tight, so this one's free.";
  if (/shy|anxious|nervous|awkward|scared|people might think/.test(all) && (q.kind === "show_up" || q.kind === "ask")) return "You said meeting people can feel hard, so this one has a clear reason to talk: the thing itself.";
  if (/where to start|don't know|no idea|not sure/.test(all) && q.diff === "easy") return "You said you weren't sure where to start. This is a small, clear first step.";
  const text = words(q.title + " " + (q.why || "") + " " + (q.researched?.name || ""));
  for (const a of answers) {
    const hit = words(a.a).find((w) => text.includes(w));
    if (hit) return `You mentioned “${hit}”, and this is about exactly that.`;
  }
  return "";
}
