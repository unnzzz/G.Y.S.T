// "Your day, wrapped": a full-screen story at the end of the day, built only from what you logged.
// It plays after you save the daily log, and any time from Today or the calendar.
// Slides are skipped when there is nothing to say (no photos, no journal line, nobody contacted).
import { get, set, today } from "./store.js";
import { esc, icon, $, $$, buzz, toast } from "./ui.js";
import { streak } from "./streaks.js";
import { photosByDay, pretty } from "./journal.js";

const DAY = 86400000;
const RANK = { easy: 1, stretch: 2, wild: 3 };
const dayOf = (t) => today(new Date(t));

// What kind of day it was, from the kind of quest you did most.
const VIBES = {
  ask: ["The Connector", "You asked for what you wanted."],
  show_up: ["The Show-Upper", "You went where luck could find you."],
  show: ["The Maker", "You put your work in front of people."],
  apply: ["The Go-Getter", "You raised your hand."],
  give: ["The Giver", "You made someone's day easier."],
  explore: ["The Explorer", "You went looking for something new."],
  follow: ["The Closer", "You followed through."],
};

export function dayStats(s = get(), day = today()) {
  const seeds = s.ledger.filter((e) => e.type === "seed" && dayOf(e.at) === day);
  const quests = seeds.map((e) => s.quests[e.questId]).filter(Boolean);
  const kinds = {};
  seeds.forEach((e) => (kinds[e.kind] = (kinds[e.kind] || 0) + 1));
  const topKind = Object.entries(kinds).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  const boldest = [...quests].sort((a, b) => (RANK[b.diff] || 0) - (RANK[a.diff] || 0))[0] || null;
  const peopleIds = [...new Set(seeds.map((e) => e.personId).filter(Boolean))];
  const people = peopleIds.map((id) => s.people.find((p) => p.id === id)?.name).filter(Boolean);
  const photos = photosByDay(s)[day] || [];
  const note = (s.journal?.[day]?.note || "").trim();
  const next = new Date(new Date(day + "T12:00:00").getTime() + DAY);
  const tomorrowIds = s.deals[today(next)] || [];
  const tomorrow = tomorrowIds.map((id) => s.quests[id]).filter(Boolean)[0] || null;
  const wins = s.ledger.filter((e) => e.type === "win" && dayOf(e.at) === day).length;
  return {
    day,
    done: seeds.length,
    xp: seeds.reduce((a, e) => a + (e.xp || 0), 0),
    topKind,
    vibe: topKind ? VIBES[topKind] || ["The Mover", "You kept going."] : null,
    boldest,
    people,
    photos,
    note,
    wins,
    streak: streak(s),
    tomorrow: tomorrow?.title || "",
  };
}

// Anything worth wrapping: a finished quest, a picture or a journal line.
export const hasDayActivity = (st) => st.done > 0 || st.photos.length > 0 || !!st.note;

const SKIES = [
  ["#FFD966", "#FFAD87"],
  ["#A9B8FF", "#D4B8FF"],
  ["#8EDDB8", "#A9B8FF"],
  ["#FFAD87", "#FF6B5B"],
  ["#D4B8FF", "#FFD966"],
  ["#2E1F47", "#1E1433"],
];

export function slidesFor(st) {
  const out = [];
  out.push({ k: "intro", eyebrow: pretty(st.day, { weekday: "long", month: "long", day: "numeric" }), big: "Your day, wrapped", sub: "Here's what you did." });
  if (st.done)
    out.push({ k: "count", eyebrow: "You planted", num: st.done, big: st.done === 1 ? "quest" : "quests", sub: st.xp ? `+${st.xp} XP${st.wins ? ` and ${st.wins} thing${st.wins === 1 ? "" : "s"} came back` : ""}` : "" });
  if (st.vibe) out.push({ k: "vibe", eyebrow: "Today's vibe", big: st.vibe[0], sub: st.vibe[1] });
  if (st.boldest && st.done > 0) out.push({ k: "bold", eyebrow: st.done > 1 ? "Your boldest move" : "Your move", big: st.boldest.title, sub: st.boldest.why ? st.boldest.why.slice(0, 110) : "" });
  if (st.people.length)
    out.push({ k: "people", eyebrow: "You reached", num: st.people.length, big: st.people.length === 1 ? "person" : "people", sub: st.people.slice(0, 3).join(", ") + (st.people.length > 3 ? ` and ${st.people.length - 3} more` : "") });
  if (st.photos.length) out.push({ k: "photos", eyebrow: "Your day in pictures", big: `${st.photos.length} moment${st.photos.length === 1 ? "" : "s"}`, photos: st.photos.slice(0, 6) });
  if (st.note) out.push({ k: "note", eyebrow: "In your words", quote: st.note });
  out.push({ k: "streak", eyebrow: st.streak > 1 ? "Streak" : "Day one", num: Math.max(1, st.streak), big: st.streak > 1 ? "days in a row" : "Come back tomorrow to start a streak", sub: "Rest days never break it." });
  out.push({ k: "outro", eyebrow: st.tomorrow ? "Up next tomorrow" : "See you tomorrow", big: st.tomorrow || "Rest. Luck keeps working while you sleep.", share: true });
  return out;
}

const body = (sl) => {
  const n = sl.num != null ? `<div class="wNum" data-to="${sl.num}">0</div>` : "";
  if (sl.k === "photos")
    return `<p class="wEye">${esc(sl.eyebrow)}</p><div class="wPics n${sl.photos.length}">${sl.photos.map((p, i) => `<img src="${esc(p.src)}" alt="" style="--r:${(i % 2 ? 1 : -1) * (2 + i)}deg;--d:${i * 0.12}s">`).join("")}</div><h2 class="wBig">${esc(sl.big)}</h2>`;
  if (sl.k === "note") return `<p class="wEye">${esc(sl.eyebrow)}</p><blockquote class="wQuote">“${esc(sl.quote)}”</blockquote>`;
  return `<p class="wEye">${esc(sl.eyebrow)}</p>${n}<h2 class="wBig ${sl.k === "bold" ? "wTitle" : ""}">${esc(sl.big)}</h2>${sl.sub ? `<p class="wSub">${esc(sl.sub)}</p>` : ""}${
    sl.share ? `<div class="wActs"><button class="btn coral" id="wShare">${icon("share")} ${esc(sl.shareLabel || "Share my day")}</button><button class="textBtn" id="wClose2">Close</button></div>` : ""
  }`;
};

const shareText = (st) =>
  [`My day on GYST (${pretty(st.day, { month: "short", day: "numeric" })}):`, st.done ? `${st.done} quest${st.done === 1 ? "" : "s"} done` : "", st.people.length ? `${st.people.length} people reached` : "", st.photos.length ? `${st.photos.length} photos` : "", st.streak > 1 ? `${st.streak}-day streak` : "", st.vibe ? `Vibe: ${st.vibe[0]}` : ""].filter(Boolean).join(" · ");

export function openWrapped(day = today(), { auto = false } = {}) {
  const s = get();
  const st = dayStats(s, day);
  if (!hasDayActivity(st)) {
    if (!auto) toast("Log a quest, a picture or a line first, then your day gets wrapped.", "info");
    return false;
  }
  set((x) => void ((x.wrapped ||= {})[day] = Date.now()));
  return playStory(slidesFor(st), shareText(st), "Your day, wrapped", "Share my day");
}

// Plays any list of slides as a full-screen story. The last slide (share: true) has a share button.
export function playStory(slides, text, label = "Your story", shareLabel = "Share") {
  slides = slides.map((x) => (x.share ? { ...x, shareLabel } : x));
  const SEC = 5;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wrap = document.createElement("div");
  wrap.className = "wrapStory";
  wrap.setAttribute("role", "dialog");
  wrap.setAttribute("aria-modal", "true");
  wrap.setAttribute("aria-label", label);
  wrap.innerHTML = `<div class="wBars">${slides.map(() => `<i><b></b></i>`).join("")}</div>
    <button class="iconBtn wX" aria-label="Close">${icon("close")}</button>
    <div class="wStage" id="wStage"></div>
    <button class="wTap prev" aria-label="Previous"></button><button class="wTap next" aria-label="Next"></button>`;
  document.body.append(wrap);
  let k = -1;
  let timer = null;
  const close = () => {
    clearTimeout(timer);
    document.removeEventListener("keydown", onKey);
    wrap.remove();
  };
  const bars = $$(".wBars i", wrap);
  function countUp(el) {
    const to = +el.dataset.to;
    if (reduced || to <= 1) return (el.textContent = to);
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / 900);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1 && wrap.isConnected) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function show(i) {
    clearTimeout(timer);
    if (i >= slides.length) return close();
    k = Math.max(0, i);
    const sl = slides[k];
    const [a, b] = SKIES[k % SKIES.length];
    const dark = k % SKIES.length === SKIES.length - 1;
    wrap.style.setProperty("--wa", a);
    wrap.style.setProperty("--wb", b);
    wrap.classList.toggle("dark", dark);
    bars.forEach((x, j) => {
      x.classList.toggle("full", j < k);
      x.classList.toggle("run", j === k && !sl.share);
      x.style.setProperty("--sec", SEC + "s");
    });
    const stage = $("#wStage", wrap);
    stage.className = "wStage k-" + sl.k;
    stage.innerHTML = `<div class="wIn">${body(sl)}</div>`;
    $$(".wNum", stage).forEach(countUp);
    $("#wShare", stage) && ($("#wShare", stage).onclick = async () => {
      try {
        if (navigator.share) await navigator.share({ text });
        else {
          await navigator.clipboard.writeText(text);
          toast("Copied. Paste it anywhere.", "good");
        }
      } catch {}
    });
    $("#wClose2", stage) && ($("#wClose2", stage).onclick = close);
    buzz("light");
    if (!sl.share) timer = setTimeout(() => show(k + 1), SEC * 1000);
  }
  const onKey = (e) => {
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight" || e.key === " ") show(k + 1);
    else if (e.key === "ArrowLeft") show(k - 1);
  };
  document.addEventListener("keydown", onKey);
  $(".wX", wrap).onclick = close;
  $(".wTap.next", wrap).onclick = () => show(k + 1);
  $(".wTap.prev", wrap).onclick = () => show(k - 1);
  show(0);
  return true;
}

// A small card on Today in the evening, so the recap is easy to find again.
export const wrappedCard = (s = get(), hour = new Date().getHours()) => {
  const st = dayStats(s, today());
  if (!hasDayActivity(st)) return "";
  const seen = !!s.wrapped?.[today()];
  if (hour < 17 && !seen) return "";
  return `<button class="wrapCard" id="wrapOpen"><span class="wCl">${icon("spark")}</span><span><b>${seen ? "Replay your day, wrapped" : "Your day is ready"}</b><small>${st.done} quest${st.done === 1 ? "" : "s"}${st.photos.length ? ` · ${st.photos.length} photo${st.photos.length === 1 ? "" : "s"}` : ""}${st.note ? " · a journal line" : ""}</small></span>${icon("arrow")}</button>`;
};
