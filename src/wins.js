// Doors opened: every reply, invite, intro, yes or new contact, traced back to the quest and the
// person that led to it. Plus "Your month", a shareable story of what happened.
import { get, today } from "./store.js";
import { esc, icon, $, sheet } from "./ui.js";
import { playStory } from "./wrapped.js";

const DAY = 864e5;
const monthStart = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), 1).getTime();
const monthName = (d = new Date()) => d.toLocaleDateString(undefined, { month: "long" });

// A door is a logged win, or a new person met on a quest.
export function doors(s = get(), since = monthStart()) {
  const wins = s.ledger.filter((e) => e.type === "win" && e.at >= since && !e.sample).map((w) => ({ type: "win", at: w.at, text: w.text, win: w }));
  const met = Object.values(s.quests)
    .filter((q) => q.met?.length && (q.doneAt || q.createdAt) >= since)
    .flatMap((q) => q.met.map((m) => ({ type: "met", at: q.doneAt || q.createdAt, text: `Met ${m.name}${m.role ? `, ${m.role}` : ""}`, quest: q, person: m })));
  return [...wins, ...met].sort((a, b) => b.at - a.at);
}

// Cause and effect: the quest that started it, the person in between, then the win.
export function chainFor(win, s = get()) {
  const seed = win.from ? s.ledger.find((e) => e.id === win.from) : null;
  const q = seed?.questId ? s.quests[seed.questId] : null;
  const person = win.personId ? s.people.find((p) => p.id === win.personId) : null;
  const steps = [];
  if (q) steps.push(q.title);
  else if (seed) steps.push(seed.text);
  const metName = person?.name || (q?.met?.length === 1 ? q.met[0].name : null);
  if (metName) steps.push(`met ${metName}`);
  steps.push(win.text);
  return steps;
}

const ago = (t) => {
  const d = Math.floor((Date.now() - t) / DAY);
  return d <= 0 ? "Today" : d === 1 ? "Yesterday" : d < 7 ? `${d} days ago` : new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

// The card on Today: the running count, and the newest chain.
export function winsCard(s = get()) {
  const list = doors(s);
  const newest = list.find((d) => d.type === "win");
  const chain = newest ? chainFor(newest.win, s) : null;
  return `<button class="doorsCard" id="doorsOpen">
    <span class="dcN">${list.length}</span>
    <span class="dcT"><b>${list.length === 1 ? "Door" : "Doors"} opened in ${monthName()}</b><small>${chain && chain.length > 1 ? esc(chain.join(" → ")) : list.length ? esc(list[0].text) : "Replies, invites, intros and people you meet land here."}</small></span>${icon("chevron")}</button>`;
}

export function openWins({ onLog } = {}) {
  const s = get();
  const list = doors(s, 0);
  const month = doors(s).length;
  const { el, close } = sheet(
    `<div class="formSheet winsFeed">
    <h2>Doors opened</h2>
    <p class="sub">${month} this month, ${list.length} in all. Each one is traced back to the quest that started it.</p>
    <div class="rowBtns"><button class="btn coral" id="wfLog">${icon("bloom")} Log something that came back</button><button class="btn ghost" id="wfMonth">${icon("spark")} Your ${monthName()}</button></div>
    ${
      list.length
        ? `<ul class="doorList">${list
            .slice(0, 60)
            .map((d) => {
              const chain = d.type === "win" ? chainFor(d.win, s) : [d.quest.title, d.text];
              return `<li class="${d.type}"><span class="dIc">${icon(d.type === "win" ? "bloom" : "people")}</span><div><b>${esc(d.text)}</b>${chain.length > 1 ? `<p class="chain">${chain.slice(0, -1).map((x) => `<span>${esc(x)}</span>`).join(" → ")} → <span class="end">${esc(chain[chain.length - 1])}</span></p>` : ""}<small>${ago(d.at)}</small></div></li>`;
            })
            .join("")}</ul>`
        : `<p class="tiny">Nothing yet. When someone replies, invites you, introduces you or says yes, log it here. People you meet on quests show up on their own.</p>`
    }</div>`,
    { tall: true },
  );
  $("#wfLog", el).onclick = () => (close(), onLog?.());
  $("#wfMonth", el).onclick = () => (close(), openMonth());
}

// ---------- Your month ----------
export function monthStats(s = get(), d = new Date()) {
  const since = monthStart(d);
  const until = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
  const inMonth = (t) => t >= since && t < until;
  const seeds = s.ledger.filter((e) => e.type === "seed" && inMonth(e.at));
  const qs = seeds.map((e) => s.quests[e.questId]).filter(Boolean);
  const wins = s.ledger.filter((e) => e.type === "win" && inMonth(e.at) && !e.sample);
  const met = qs.flatMap((q) => q.met || []);
  const places = [...new Set(qs.filter((q) => q.kind === "show_up" || q.address).map((q) => q.researched?.name || q.title))];
  const kinds = {};
  qs.forEach((q) => (kinds[q.kind] = (kinds[q.kind] || 0) + 1));
  const days = new Set(seeds.map((e) => today(new Date(e.at)))).size;
  const best = wins.map((w) => chainFor(w, s)).sort((a, b) => b.length - a.length)[0] || null;
  return { month: monthName(d), done: seeds.length, days, wins, met, places, kinds, best, niche: qs.filter((q) => q.niche).length };
}

export function openMonth(d = new Date()) {
  const st = monthStats(get(), d);
  const slides = [{ k: "intro", eyebrow: String(new Date().getFullYear()), big: `Your ${st.month}`, sub: "Here's the luck you made." }];
  if (st.done) slides.push({ k: "count", eyebrow: "You did", num: st.done, big: st.done === 1 ? "quest" : "quests", sub: `on ${st.days} day${st.days === 1 ? "" : "s"}` });
  if (st.met.length) slides.push({ k: "people", eyebrow: "You met", num: st.met.length, big: st.met.length === 1 ? "person" : "new people", sub: st.met.slice(0, 3).map((m) => m.name).join(", ") });
  if (st.places.length) slides.push({ k: "places", eyebrow: "You went to", num: st.places.length, big: st.places.length === 1 ? "place" : "places", sub: st.places.slice(0, 3).join(", ").slice(0, 120) });
  if (st.niche) slides.push({ k: "niche", eyebrow: "Hidden finds", num: st.niche, big: "things most people never hear about", sub: "Small rooms, real people." });
  slides.push({ k: "doors", eyebrow: "Doors opened", num: st.wins.length + st.met.length, big: st.wins.length ? "and counting" : "Next month, log what comes back", sub: st.wins.slice(0, 2).map((w) => w.text).join(" · ").slice(0, 120) });
  if (st.best && st.best.length > 1) slides.push({ k: "bold", eyebrow: "How luck happened", big: st.best.join(" → ").slice(0, 160) });
  if (!st.done && !st.wins.length) slides.push({ k: "bold", eyebrow: "A quiet month", big: "That's allowed.", sub: "One small quest tomorrow starts the next chapter." });
  slides.push({ k: "outro", eyebrow: "GYST", big: "Make your own luck.", share: true });
  const text = [`My ${st.month} on GYST:`, st.done ? `${st.done} quests` : "", st.met.length ? `${st.met.length} new people` : "", st.places.length ? `${st.places.length} places` : "", st.wins.length ? `${st.wins.length} doors opened` : ""].filter(Boolean).join(" · ");
  return playStory(slides, text, `Your ${st.month}`, `Share my ${st.month}`);
}

// Shown on Today in the last 3 days of a month and the first 3 of the next.
export function monthCard() {
  const d = new Date();
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const show = d.getDate() >= last - 2 || d.getDate() <= 3;
  if (!show) return "";
  const which = d.getDate() <= 3 ? new Date(d.getFullYear(), d.getMonth() - 1, 15) : d;
  const st = monthStats(get(), which);
  if (!st.done && !st.wins.length) return "";
  return `<button class="wrapCard" id="monthOpen" data-m="${which.getMonth()}"><span class="wCl">${icon("spark")}</span><span><b>Your ${st.month} is ready</b><small>${st.done} quests · ${st.met.length} people · ${st.wins.length} wins</small></span>${icon("arrow")}</button>`;
}
export const monthFrom = (m) => {
  const d = new Date();
  return new Date(m > d.getMonth() ? d.getFullYear() - 1 : d.getFullYear(), m, 15);
};
