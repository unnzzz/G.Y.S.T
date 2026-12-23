// App shell, Today, quest detail, check-in, win logging, Clover chat.
import { bumpTest, openSnap } from "./library.js";
import { researchState, startResearch } from "./data.js";
import { ensurePlan, isRest, setRest } from "./plan.js";
import { streak, streakInfo, MILESTONES } from "./streaks.js";
import { followCard, wireFollow } from "./followups.js";
import { openLogDay, unlogged, useMarkDone } from "./daylog.js";
import { openSaved } from "./saved.js";
import { postHTML, wirePost, notesHTML, wireNotes, notesCount, openDebrief } from "./questnotes.js";
import { openWrapped, wrappedCard } from "./wrapped.js";
import { winsCard, openWins, monthCard, openMonth, monthFrom } from "./wins.js";
import { rateHTML, rate, snooze, snoozeOptions, lowEnergy, undoLowEnergy, isLowDay, pausedCard, pauseAll, openPause, rememberLine } from "./care.js";
import {
  get,
  set,
  subscribe,
  today,
  uid,
  addXP,
  XP,
  award,
  BADGES,
  level,
} from "./store.js";
import {
  deal,
  questionFor,
  spawnFromAnswer,
  KINDS,
  surface,
  fmtDate,
} from "./engine.js";
import { cloverSVG, ask, apply, line, aiStatus } from "./clover.js";
import {
  esc,
  icon,
  $,
  $$,
  sheet,
  toast,
  confetti,
  buzz,
  countUp,
  openLink,
  calendarLink,
  mailLink,
  sendMail,
  shareText,
  reduced,
  native,
} from "./ui.js";
import { loadOpportunities, scheduleReminders, eveningNudge, loadDailyQuestion, researchError } from "./data.js";
import { renderSpecifics, wireSpecifics, scoutQuest } from "./specifics.js";
import { listenForShares } from "./inbox.js";
import {
  renderCalendar,
  renderProgress,
  renderPeople,
  renderBoard,
} from "./screens.js";
import { openProfile, openLetter, openAddPerson } from "./views.js";

let tab = "today";
let main;

export function startApp(el) {
  main = el;
  el.innerHTML = `
  <div class="app">
    <div class="view" id="view"></div>
    <nav class="tabs" aria-label="Main">
      <div class="brand"><img src="./logo.svg" alt="" width="28" height="28"><b>GYST</b></div>
      ${tabBtn("today", "Today")}${tabBtn("progress", "Progress")}
      <button class="tabClover" aria-label="Ask Clover">${cloverSVG("happy", 46)}<span>Ask Clover</span></button>
      ${tabBtn("people", "People")}${tabBtn("board", "Board")}
      <button class="tabMe" aria-label="Profile and settings"><span class="pAv">${esc((get().profile.name || "?")[0])}</span><span>${esc(get().profile.name || "Profile")}</span></button>
    </nav>
  </div>`;
  $$(".tabs [data-tab]", el).forEach(
    (b) => (b.onclick = () => go(b.dataset.tab)),
  );
  $(".tabClover", el).onclick = () => openChat();
  $(".tabMe", el).onclick = () => openProfile();
  theme();
  ensureDeal();
  go(location.hash.slice(1) || "today", true);
  subscribe(() => paintStats());
  listenForShares(rerender);
  // Follow-ups appear when a quest's time passes, so re-check when the app comes back or every few minutes.
  const recheck = () =>
    tab === "today" && !document.querySelector(".sheet, dialog[open]") && rerender();
  document.addEventListener("visibilitychange", () => !document.hidden && recheck());
  setInterval(recheck, 5 * 60e3);
  scheduleReminders();
  loadDailyQuestion();
  window.addEventListener("gyst:question", () => tab === "today" && !document.querySelector(".sheet, dialog[open]") && rerender());
  window.addEventListener("gyst:log", () => openLogDay(today(), () => rerender()));
  if (location.hash === "#log") setTimeout(() => window.dispatchEvent(new Event("gyst:log")), 400);
  if (native)
    import("@capacitor/local-notifications").then(({ LocalNotifications }) =>
      LocalNotifications.addListener("localNotificationActionPerformed", (e) => {
        const x = e.notification?.extra || {};
        if (x.open === "log") window.dispatchEvent(new Event("gyst:log"));
        if (x.open === "quest" && x.id) setTimeout(() => openQuest(x.id), 300);
      }),
    ).catch(() => {});
  // Find real people, places and tickets for today's cards in the background.
  aiStatus().then(
    (ok) =>
      ok &&
      (get().deals[today()] || []).forEach((id) =>
        scoutQuest(id).catch(() => {}),
      ),
  );
}
const tabBtn = (id, label) =>
  `<button data-tab="${id}" aria-label="${label}">${icon(id)}<span>${label}</span></button>`;

export function go(t, first = false) {
  if (t === "garden") t = "progress";
  if (!["today", "calendar", "progress", "people", "board"].includes(t))
    t = "today";
  tab = t;
  history.replaceState(null, "", "#" + t);
  $$(".tabs [data-tab]", main).forEach((b) =>
    b.classList.toggle(
      "on",
      b.dataset.tab === (t === "calendar" ? "today" : t),
    ),
  );
  const v = $("#view");
  v.classList.remove("enter");
  void v.offsetWidth;
  v.classList.add("enter");
  v.scrollTop = 0;
  window.scrollTo(0, 0);
  if (!first) buzz("light");
  if (t === "today" || t === "calendar") ensureDeal();
  ({
    today: renderToday,
    calendar: renderCalendar,
    progress: renderProgress,
    people: renderPeople,
    board: renderBoard,
  })[t](v);
}
export const rerender = () => go(tab, true);

function theme() {
  // Auto follows the device setting, never the clock, so the app doesn't change look on its own.
  const pref = get().profile.theme || "light";
  const sys = matchMedia("(prefers-color-scheme: dark)").matches;
  document.body.classList.toggle(
    "night",
    pref === "dark" || (pref === "auto" && sys),
  );
}

// Research runs in the background; when it lands, re-plan the days around what it found.
window.addEventListener("gyst:research", async (e) => {
  if (!document.querySelector("#view")) return; // still onboarding
  if (e.detail?.done) (await ensurePlan({ force: true }), scheduleReminders());
  if (tab === "today" || tab === "calendar") rerender();
});

async function ensureDeal() {
  startResearch();
  if (await ensurePlan()) if (tab === "today" || tab === "calendar") rerender();
}

// ---------- Today ----------
const hello = () => {
  const h = new Date().getHours();
  return h < 5
    ? "Up late"
    : h < 12
      ? "Good morning"
      : h < 17
        ? "Good afternoon"
        : "Good evening";
};
const RAR = {
  easy: ["Easy win", "pearl"],
  stretch: ["Stretch", "loop"],
  wild: ["Wild card", "twist"],
};

function renderToday(v) {
  const s = get();
  const p = s.profile;
  const cards = (s.deals[today()] || [])
    .map((id) => s.quests[id])
    .filter(Boolean);
  const rest = isRest(today());
  const sk = streakInfo(s);
  const doneN = cards.filter((q) => q.status === "done").length;
  const lv = level();
  const q = questionFor();
  const answered = s.answers[today()];
  const checked = s.checkins[today()];
  const pin = s.pins.length
    ? s.pins[new Date().getDate() % s.pins.length]
    : null;
  const evening = new Date().getHours() >= 17;
  v.innerHTML = `
  <header class="todayTop">
    <div>
      <p class="date">${new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p>
      <h1>${hello()}, <em>${esc(p.name || "you")}</em></h1>
    </div>
    <button class="avatar" aria-label="Profile and settings"><span>${esc((p.name || "?")[0])}</span><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="20" class="trk"/><circle cx="22" cy="22" r="20" class="prg" style="stroke-dasharray:${lv.progress * 125.6} 200"/></svg><i class="lvl">${lv.index}</i></button>
  </header>

  <section class="stats">
    <button class="stat sun" data-open="streak"><span class="si">${icon("sun")}</span><b class="n" id="stStreak">${streak()}</b><small>day streak</small></button>
    <button class="stat xp" data-open="level"><span class="si">${icon("bolt")}</span><b class="n" id="stXP">${s.xp}</b><small>XP · Level ${lv.index}${lv.next ? `<br>${lv.toNext} to level up` : "<br>Top level"}</small></button>
    <button class="stat luck" data-open="garden"><span class="si">${icon("clover")}</span><b class="n" id="stLuck">${surface().score}</b><small>Luck score<br>out of 100</small></button>
  </section>

  ${sk.atRisk && new Date().getHours() >= 15 ? `<button class="card riskNudge" data-open="streak"><span>${icon("sun")}</span><div><b>Keep your ${sk.current}-day streak</b><p>One quest or a 2-minute rest-day manifestation today is enough.</p></div>${icon("chevron")}</button>` : ""}

  ${pin && !rest ? `<section class="manifest"><div class="polaroid mini" style="--r:-3deg">${pin.img ? `<img src="${pin.img}" alt="">` : `<span class="pq">“${esc(pin.wish)}”</span>`}<i class="washi"></i></div><div class="mmBody"><p class="eyebrow">Morning moment · 30 sec</p><b>${esc(pin.wish)}</b><p class="sub">${s.manifest?.[today()] ? "Counted for today. Nice." : "Picture it as already true for 30 seconds."}</p><div class="mmActs">${s.manifest?.[today()] ? "" : `<button class="btn primary sm" id="mmDone">${icon("check")} I pictured it</button>`}<button class="pill sm" id="mmBoard">Vision board</button></div></div></section>` : ""}

  ${rest ? pausedCard() || restCard() : ""}
  ${
    rest
      ? followCard() + wrappedCard() + monthCard() + winsCard() + logCard(evening) + todayTools()
      : `
  ${followCard()}
  <div class="segTabs"><button class="on">Today</button><button data-go="calendar">${icon("calendar")} Calendar</button></div>
  <section class="dealHead">
    <div><h2>Today's <em>deal</em></h2><p class="sub">${cards.length && doneN === cards.length ? "Full house. Legend." : doneN ? `${doneN} of ${cards.length} done. Keep rolling.` : line("dealt")}</p></div>
    <div class="dealDots">${cards.map((c) => `<i class="${c.status === "done" ? "on" : ""} d-${c.diff}"></i>`).join("")}</div>
  </section>
  ${wrappedCard()}${monthCard()}
  <section class="hand" aria-label="Today's quest cards">
    ${cards.length ? cards.map((c, k) => questCard(c, k)).join("") : emptyDeal()}
  </section>
  ${cards.some((c) => c.status === "open") || isLowDay() ? `<div class="lowRow">${isLowDay() ? `<button class="textBtn" id="lowUndo">${icon("bolt")} Feeling better? Bring back today's quests</button>` : `<button class="textBtn" id="lowGo">${icon("moon")} Low on energy today? Swap in gentle quests</button>`}<button class="textBtn" id="pauseGo">Take a break</button></div>` : ""}
  ${winsCard()}
  ${logCard(evening)}
  ${todayTools()}`
  }

  <section class="card question ${answered ? "answered" : ""}">
    <div class="qHead"><span class="qi">${icon("chat")}</span><p class="eyebrow">Daily question · +${XP.question} XP</p></div>
    <h3>${esc(q.q)}</h3>
    ${
      answered
        ? `<p class="ans">“${esc(answered.a)}”</p><p class="sub">${icon("check")} Thanks. Your next quests use this.</p>`
        : `
    <div class="chips">${q.chips.map((c) => `<button class="chip" data-a="${esc(c)}">${esc(c)}</button>`).join("")}</div>
    <form class="inline"><input placeholder="Or type your answer" maxlength="140" aria-label="Your answer"><button class="iconBtn" aria-label="Send">${icon("send")}</button></form>`
    }
  </section>



  <button class="luckyBtn" id="lucky"><span class="lk">${icon("bloom")}</span><span><b>Something lucky happened?</b><small>Log it and I'll trace it to the seed that caused it.</small></span>${icon("chevron")}</button>

  ${new Date().getDay() === 0 || Date.now() - s.lastLetter > 7 * 86400000 ? `<button class="letterBtn" id="letter"><span>${icon("mail")}</span><span><b>Your weekly luck letter</b><small>Seeds planted, what came back, best channel.</small></span>${icon("chevron")}</button>` : ""}
  <div class="spacer"></div>`;

  wireToday(v, cards);
}

// The end-of-day log, front and centre once anything is done or it's evening.
function logCard(evening) {
  const s = get();
  const done = (s.deals[today()] || []).map((id) => s.quests[id]).filter((q) => q?.status === "done");
  const left = unlogged().length;
  const logged = s.journal?.[today()]?.logged;
  const hot = !logged && (left || evening);
  return `<button class="logCard ${hot ? "hot" : ""} ${logged ? "logged" : ""}" id="logTodayBtn">
    <span class="lcIc">${icon(logged ? "check" : "camera")}</span>
    <span class="lcT"><b>${logged ? "Today is logged" : "Log today"}</b><small>${logged ? "Tap to add more pictures, people or notes." : left ? `${left} quest${left > 1 ? "s" : ""} done. Add what happened, who you met and your pictures.` : done.length ? "Add notes, people and pictures from today." : "Tonight, add what you did, who you met and your pictures."}</small></span>${icon("chevron")}</button>`;
}
const todayTools = () => `<div class="todayTools"><button class="pill" id="snapBtn">${icon("ticket")} Snap a flyer</button><button class="pill" id="savedBtn">${icon("link")} Saved</button></div>`;

// No cards yet: say exactly why, and what fixes it.
function emptyDeal() {
  const st = researchState();
  const goal = esc(get().profile.goal || "your goal");
  const msg =
    st === "running"
      ? `Clover is researching real grants, events, groups and people for “${goal}”. This takes about a minute.`
      : st === "no-ai"
        ? `Clover needs a Gemini or Claude key on the server to research “${goal}”. Until then, add people you know in People, or snap a flyer.`
        : /quota|limit/i.test(researchError())
          ? `Clover's Gemini key has hit Google's usage limit, so it can't research “${goal}” right now. The free tier allows very few requests a day and doesn't include web search for newer models: turn on billing in Google AI Studio to fix it.`
        : st === "ai-error"
          ? `Clover's AI returned an error while researching “${goal}”: ${esc(researchError().replace(/^ai:\s*/, "").slice(0, 160))}. Check Settings → Connections → Test Clover's AI.`
        : st === "error"
          ? `Research for “${goal}” didn't finish (${esc(researchError().slice(0, 80) || "it took too long")}). Clover tries again in 10 minutes, or you can try now.`
        : st === "empty"
          ? `Clover couldn't find anything it could confirm for “${goal}” yet. Try adding your city or a more specific goal in Settings.`
          : `Getting your cards ready for “${goal}”.`;
  return `<div class="dealing"><div class="deck"><i></i><i></i><i></i></div><p>${msg}</p>${st === "empty" || st === "error" || st === "ai-error" ? `<button class="pill" id="reResearch">${icon("refresh")} Research again</button>` : ""}</div>`;
}

// Rest day: no quests. Streak-safe, and the only job is manifesting.
function restCard() {
  const s = get();
  const pins = s.pins.slice(0, 3);
  const saved = s.manifest?.[today()];
  return `<section class="card restDay">
    <h3>Rest day</h3>
    <p class="sub">Rest counts for your streak. Spend two minutes with your vision board and say what you are calling in.</p>
    ${pins.length ? `<div class="restPins">${pins.map((x) => `<div class="polaroid mini">${x.img ? `<img src="${x.img}" alt="">` : `<span class="pq">“${esc(x.wish)}”</span>`}</div>`).join("")}</div>` : `<p class="tiny">Your vision board is empty. Add a pin to see it here.</p>`}
    <label class="field"><span>What am I calling in today?</span><input id="mfIn" maxlength="140" value="${esc(saved || "")}" placeholder="${esc(pins[0]?.wish || "One sentence, present tense")}"></label>
    <div class="rowBtns"><button class="btn coral" id="mfSave">${saved ? "Update" : "Save and count today"}</button><button class="btn ghost" id="toBoard">Open vision board</button></div>
    <button class="textBtn" id="notRest">I want a quest today instead</button>
  </section>`;
}

function questCard(q, k) {
  const [rar, art] = RAR[q.diff];
  const done = q.status === "done";
  return `<article class="qcard d-${q.diff} ${done ? "done" : ""}" style="--k:${k}" data-id="${q.id}" tabindex="0" role="button" aria-label="${rar}: ${esc(q.title)}">
    <div class="holo"></div>
    <header><span class="rar">${q.diff === "stretch" ? icon("star") : q.diff === "wild" ? icon("spark") : ""}${rar}</span><span class="min">${q.min} min</span></header>
    <img src="./${art}.webp" alt="" class="orb" draggable="false">
    <div class="kind">${icon(KINDS[q.kind]?.icon || "spark")} ${KINDS[q.kind]?.label || ""}${q.source ? ` · <span class="live">● Live</span>` : ""}${q.price ? ` <span class="price ${q.price.toLowerCase()}">${q.price}</span>` : ""}${q.goalText && (get().profile.goals || []).length > 1 ? ` <span class="forGoal">${icon("target")} ${esc(q.goalText)}</span>` : ""}</div>
    <h3>${esc(q.title)}</h3>
    ${rememberLine(q) ? `<p class="because">${esc(rememberLine(q))}</p>` : `<p class="why">${esc(q.why)}</p>`}
    <footer>${done ? `<span class="stamp">Planted ${icon("seed")}</span>` : `<span class="prep">${q.draft ? `${icon("mail")} Draft ready` : q.hold ? `${icon("calendar")} Hold ready` : q.link ? `${icon("link")} Link ready` : `${icon("check_circle")} Steps ready`}</span><button class="swap" data-swap="${q.id}" aria-label="Swap this card">${icon("refresh")}</button>`}</footer>
  </article>`;
}

// One log per day for manifesting: used by the morning moment and the rest-day card.
export function logManifest(text) {
  set((st) => {
    (st.manifest ||= {})[today()] = text;
    if (!st.ledger.some((e) => e.type === "manifest" && today(new Date(e.at)) === today())) {
      st.ledger.push({ id: uid(), type: "manifest", at: Date.now(), text: `Manifested: ${text}`, xp: 5 });
      addXP(st, 5);
    }
  });
}

function wireToday(v, cards) {
  if ($("#mmDone", v)) {
    $("#mmDone", v).onclick = () => {
      logManifest(($("#mmDone", v).closest(".manifest").querySelector("b") || {}).textContent || "my vision");
      buzz("success");
      toast("Counted for your streak +5 XP", "good");
      rerender();
    };
  }
  if ($("#mmBoard", v)) $("#mmBoard", v).onclick = () => go("board");
  if ($("#mfSave", v)) {
    $("#mfSave", v).onclick = () => {
      const t = $("#mfIn", v).value.trim() || $("#mfIn", v).placeholder;
      logManifest(t);
      buzz("success");
      toast("Counted. Rest well +5 XP", "good");
      rerender();
    };
    $("#toBoard", v).onclick = () => go("board");
    $("#notRest", v).onclick = async () => {
      setRest(today(), false);
      await ensurePlan({ force: true });
      rerender();
    };
  }
  wireFollow(v, { markDone, openWin, openAddPerson, rerender });
  if (!window.__storageWarn) {
    window.__storageWarn = true;
    window.addEventListener("gyst:storage-full", () => toast("Your phone's storage for GYST is full, so new photos won't be kept. Delete some old photos in the calendar.", "info"));
  }
  $("#wrapOpen", v) && ($("#wrapOpen", v).onclick = () => openWrapped(today()));
  $("#logTodayBtn", v) && ($("#logTodayBtn", v).onclick = () => openLogDay(today(), () => rerender()));
  $("#savedBtn", v) && ($("#savedBtn", v).onclick = () => openSaved(() => rerender()));
  $("#snapBtn", v) && ($("#snapBtn", v).onclick = () => openSnap());
  $("#reResearch", v) && ($("#reResearch", v).onclick = () => startResearch({ force: true }));
  $("[data-go=calendar]", v) &&
    ($("[data-go=calendar]", v).onclick = () => go("calendar"));
  $(".avatar", v).onclick = () => openProfile();
  $$("[data-open]", v).forEach(
    (b) =>
      (b.onclick = () =>
        b.dataset.open === "garden"
          ? openLuck()
          : b.dataset.open === "level"
            ? openLevel()
            : openStreak()),
  );
  $$(".qcard", v).forEach((c) => {
    c.onclick = (e) => {
      if (e.target.closest(".swap")) return;
      openQuest(c.dataset.id);
    };
    c.onkeydown = (e) => {
      e.key === "Enter" && openQuest(c.dataset.id);
    };
    tilt(c);
  });
  $$(".swap", v).forEach(
    (b) =>
      (b.onclick = (e) => {
        e.stopPropagation();
        swap(b.dataset.swap);
      }),
  );
  // daily question
  const answer = (a) => {
    const qq = questionFor();
    // The daily question only gathers context: the answer joins that goal's answers and the goal is
    // researched again, so the next quests fit better. It doesn't create a quest of its own.
    const nq = null;
    set((s) => {
      s.answers[today()] = { q: qq.q, a };
      (s.profile.answers ||= []).unshift({ goal: qq.goal || s.profile.goal, q: qq.q, a });
      if (s.profile.answers.length > 40) s.profile.answers.length = 40;
      s.ledger.push({
        id: uid(),
        type: "answer",
        at: Date.now(),
        text: a,
        kind: "answer",
      });
      if (nq) {
        s.quests[nq.id] = nq;
        (s.deals[today()] ||= []).push(nq.id);
      }
      addXP(s, XP.question);
    });
    buzz("success");
    toast(`+${XP.question} XP · Thanks. Clover is re-researching with that in mind.`, "good");
    startResearch({ force: true, only: qq.goal || get().profile.goal }).catch(() => {});
    rerender();
  };
  $$(".question .chip", v).forEach(
    (c) => (c.onclick = () => answer(c.dataset.a)),
  );
  const f = $(".question form", v);
  if (f)
    f.onsubmit = (e) => (
      e.preventDefault(),
      $("input", f).value.trim() && answer($("input", f).value.trim())
    );
  $("#checkin", v) && ($("#checkin", v).onclick = openCheckin);
  $("#lucky", v).onclick = () => openWin();
  $("#doorsOpen", v) && ($("#doorsOpen", v).onclick = () => openWins({ onLog: () => openWin() }));
  $("#monthOpen", v) && ($("#monthOpen", v).onclick = () => openMonth(monthFrom(+$("#monthOpen", v).dataset.m)));
  $("#lowGo", v) && ($("#lowGo", v).onclick = () => { const n = lowEnergy(); buzz("light"); toast(n ? "Gentle day. Any one of these counts, and your streak is safe." : "Nothing left to swap. Rest counts too."); rerender(); });
  $("#lowUndo", v) && ($("#lowUndo", v).onclick = () => (undoLowEnergy(), rerender()));
  $("#pauseGo", v) && ($("#pauseGo", v).onclick = () => openPause(() => ensurePlan({ force: true }).then(rerender)));
  $("#unpause", v) && ($("#unpause", v).onclick = async () => (pauseAll(0), await ensurePlan({ force: true }), scheduleReminders(), rerender()));
  $("#letter", v) && ($("#letter", v).onclick = openLetter);
}

// Pointer/gyro tilt; wild cards get a holographic shimmer.
function tilt(card) {
  if (reduced()) return;
  card.onpointermove = (e) => {
    const b = card.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width - 0.5,
      y = (e.clientY - b.top) / b.height - 0.5;
    card.style.setProperty("--rx", -y * 10 + "deg");
    card.style.setProperty("--ry", x * 12 + "deg");
    card.style.setProperty("--hx", (x + 0.5) * 100 + "%");
    card.style.setProperty("--hy", (y + 0.5) * 100 + "%");
  };
  card.onpointerleave = () =>
    ["--rx", "--ry"].forEach((p) => card.style.removeProperty(p));
}
if (typeof DeviceOrientationEvent !== "undefined")
  addEventListener("deviceorientation", (e) => {
    if (reduced() || e.gamma == null) return;
    $$(".qcard.d-wild").forEach((c) => {
      c.style.setProperty("--hx", 50 + e.gamma * 1.5 + "%");
      c.style.setProperty("--hy", 50 + (e.beta - 45) * 1.2 + "%");
    });
  });

async function swap(id, silent = false, status = "swapped") {
  const s = get();
  const q = s.quests[id];
  if (!q) return;
  buzz("medium");
  const el = $(`.qcard[data-id="${id}"]`);
  el?.classList.add("flyout");
  const opps = await loadOpportunities().catch(() => []);
  // A swap stays on the same goal, so every goal keeps its quest.
  const g = (get().profile.goals || []).find((x) => x.id === q.goalId) || null;
  const [nq] = deal(opps, { reroll: q.diff, goal: g, avoid: new Set([q.id]) });
  if (!nq) return;
  set((s) => {
    s.quests[id].status = status;
    if (status === "swapped") (s.feedback[q.kind] ||= { done: 0, skipped: 0, wins: 0 }).skipped++;
    s.quests[nq.id] = nq;
    s.deals[today()] = s.deals[today()].map((x) => (x === id ? nq.id : x));
  });
  if (!silent) toast(line("skip"));
  setTimeout(rerender, reduced() ? 0 : 260);
}
export { swap };

// ---------- Quest detail ----------
export function openQuest(id) {
  const q = get().quests[id];
  if (!q) return;
  const [rar, art] = RAR[q.diff] || RAR.easy;
  const person = q.personId
    ? get().people.find((p) => p.id === q.personId)
    : null;
  const done = q.status === "done";
  const { el, close } = sheet(
    `
  <div class="qd d-${q.diff}">
    <div class="qdHero"><img src="./${art}.webp" alt="" class="orb big"><span class="rar">${rar} · ${q.min} min</span><button class="iconBtn close" data-close aria-label="Close">${icon("close")}</button></div>
    <div class="qdBody">
      <p class="kind">${icon(KINDS[q.kind]?.icon || "spark")} ${KINDS[q.kind]?.label}${q.source ? ` · <span class="live">● ${esc(q.source)}</span>` : ""}${q.price ? ` <span class="price ${q.price.toLowerCase()}">${q.price}</span>` : ""}</p>
      <h2>${esc(q.title)}</h2>
      <div class="qTabs" role="tablist"><button role="tab" class="on" data-qt="d" aria-selected="true">Details</button><button role="tab" data-qt="n" aria-selected="false">Notes<em id="qtCount">${notesCount(q) ? " " + notesCount(q) : ""}</em></button></div>
      <div class="qPane" data-qpane="d">
      <div class="whyBox"><b>Why you, why now</b>${rememberLine(q) ? `<p class="because">${esc(rememberLine(q))}</p>` : ""}<p>${esc(q.why)}</p></div>
      ${renderSpecifics(q, person)}
      <h4 class="mini">Your steps <span class="cnt">${q.done.length}/${q.steps.length}</span></h4>
      <ul class="steps">${q.steps.map((st, k) => `<li><button class="${q.done.includes(k) ? "on" : ""}" data-k="${k}"><span class="box">${icon("check")}</span>${esc(st)}</button></li>`).join("")}</ul>
      ${postHTML(q)}
      ${q.draft ? `<div class="draft"><div class="dHead"><b>${icon("mail")} Your draft</b><button class="textBtn" id="copy">${icon("copy")} Copy</button></div><textarea id="draftTxt" rows="5">${esc(q.draft)}</textarea><div class="dActs"><button class="pill" id="mail">${icon("mail")} Open in mail</button><button class="pill" id="shareD">${icon("share")} Share</button><button class="pill" id="aiD">${icon("spark")} Ask Clover to tweak</button></div><p class="tiny">You always hit send yourself. Public work contacts only.</p></div>` : ""}
      <div class="prepRow">
        ${q.link ? `<button class="pill" id="link">${icon("link")} ${q.source ? "Open listing" : "Find options"}</button>` : ""}
        <button class="pill" id="hold">${icon("calendar")} ${q.hold ? "Add to calendar" : "Block time"}</button>
      </div>
      ${rateHTML(q)}
      </div>
      <div class="qPane" data-qpane="n" hidden>${notesHTML(q)}</div>
    </div>
    <footer class="qdFoot">
      ${done ? `<p class="doneNote">Planted ${new Date(q.doneAt).toLocaleDateString()} ${icon("seed")} <button class="textBtn" id="logwin">Something came back?</button></p>` : `<button class="textBtn" id="notToday">Not today</button><button class="btn coral" id="doit">Do it ${icon("check")}</button>`}
    </footer>
  </div>`,
    { tall: true },
  );

  wireSpecifics(el, id);
  wirePost(el, id);
  const paneN = () => $('[data-qpane="n"]', el);
  const refreshNotes = (redraw) => {
    const n = notesCount(get().quests[id]);
    $("#qtCount", el).textContent = n ? " " + n : "";
    if (redraw) {
      paneN().innerHTML = notesHTML(get().quests[id]);
      wireNotes(el, id, refreshNotes);
    }
  };
  wireNotes(el, id, refreshNotes);
  $$("[data-qt]", el).forEach(
    (b) =>
      (b.onclick = () => {
        $$("[data-qt]", el).forEach((x) => {
          x.classList.toggle("on", x === b);
          x.setAttribute("aria-selected", x === b);
        });
        $$("[data-qpane]", el).forEach((p) => (p.hidden = p.dataset.qpane !== b.dataset.qt));
      }),
  );
  $$(".steps button", el).forEach(
    (b) =>
      (b.onclick = () => {
        const k = +b.dataset.k;
        set((s) => {
          const d = s.quests[id].done;
          s.quests[id].done = d.includes(k)
            ? d.filter((x) => x !== k)
            : [...d, k];
        });
        b.classList.toggle("on");
        buzz("light");
        $(".cnt", el).textContent =
          `${get().quests[id].done.length}/${q.steps.length}`;
        if (get().quests[id].done.length === q.steps.length && !done)
          $("#doit", el)?.classList.add("pulse");
      }),
  );
  const draft = () => $("#draftTxt", el)?.value || q.draft;
  $("#draftTxt", el) &&
    ($("#draftTxt", el).oninput = (e) =>
      set((s) => void (s.quests[id].draft = e.target.value)));
  $("#copy", el) &&
    ($("#copy", el).onclick = async () => (
      await navigator.clipboard?.writeText(draft()),
      toast("Draft copied"),
      buzz("light")
    ));
  $("#mail", el) &&
    ($("#mail", el).onclick = () =>
      sendMail(person?.email, q.title, draft()));
  $("#shareD", el) && ($("#shareD", el).onclick = () => shareText(draft()));
  $("#aiD", el) &&
    ($("#aiD", el).onclick = () => (
      close(),
      openChat(
        `Tweak this draft so it sounds like me, warmer and shorter:\n\n${draft()}`,
      )
    ));
  $("#link", el) && ($("#link", el).onclick = () => openLink(q.link));
  $("#hold", el).onclick = () =>
    openLink(
      calendarLink({
        title: "GYST: " + q.title,
        details: [q.why, ...q.steps.map((x) => "• " + x), q.link || ""].join(
          "\n",
        ),
        start: q.hold?.start,
        end: q.hold?.end,
        place: q.hold?.place,
      }),
    );
  $("#notToday", el) &&
    ($("#notToday", el).onclick = () => {
      const { el: m, close: c2 } = sheet(`<div class="formSheet"><h2>Not today</h2><p class="sub">Move it to another day, or get a different quest now.</p>
        <div class="seg">${snoozeOptions().map(([l, d]) => `<button data-sn="${d}">${l}</button>`).join("")}</div>
        <button class="btn ghost wide" id="snSwap">${icon("refresh")} Give me a different one</button></div>`);
      $$("[data-sn]", m).forEach((b) => (b.onclick = () => { snooze(id, b.dataset.sn); c2(); close(); swap(id, true, "snoozed"); }));
      $("#snSwap", m).onclick = () => (c2(), close(), swap(id));
    });
  $$("[data-rate]", el).forEach((b) => (b.onclick = () => {
    const v = b.dataset.rate;
    const go = (note) => {
      const leave = rate(id, v, note);
      buzz("light");
      toast(v === "great" ? "Noted. More like this." : v === "meh" ? "Got it. Fewer like this." : "Thanks. Clover won't show it again.", v === "great" ? "good" : "");
      if (leave) (close(), swap(id, true, "rated"));
      else $$("[data-rate]", el).forEach((x) => x.classList.toggle("on", x === b));
    };
    if (v !== "wrong") return go("");
    const { el: m, close: c2 } = sheet(`<div class="formSheet"><h2>What's wrong?</h2><div class="chips">${["Link is broken", "Date is past", "Too far away", "Not real", "Not my field"].map((x) => `<button class="chip" data-w="${x}">${x}</button>`).join("")}</div><label class="field"><input id="wrN" maxlength="200" placeholder="Anything else? (optional)"></label><button class="btn coral wide" id="wrGo">Send</button></div>`);
    let pick = "";
    $$("[data-w]", m).forEach((c) => (c.onclick = () => { pick = c.dataset.w; $$("[data-w]", m).forEach((x) => x.classList.toggle("on", x === c)); }));
    $("#wrGo", m).onclick = () => (c2(), go([pick, $("#wrN", m).value.trim()].filter(Boolean).join(": ")));
  }));
  $("#logwin", el) &&
    ($("#logwin", el).onclick = () => (close(), openWin(q.seedId)));
  $("#doit", el) && ($("#doit", el).onclick = () => complete(id, el, close));
}

// Mark a quest done: seed in the ledger, XP, badges, warmer tie. Used by the quest
// screen and by follow-ups ("I went").
useMarkDone((id) => markDone(id));
export function markDone(id) {
  const q = get().quests[id];
  let leveled = false,
    badges = [];
  const gain = XP[q.diff] || 10;
  set((s) => {
    const qq = s.quests[id];
    qq.status = "done";
    qq.doneAt = Date.now();
    const seed = {
      id: uid(),
      type: "seed",
      at: Date.now(),
      questId: id,
      kind: qq.kind,
      diff: qq.diff,
      text: qq.title,
      personId: qq.personId,
      xp: gain,
    };
    qq.seedId = seed.id;
    s.ledger.push(seed);
    if (qq.personId) {
      const p = s.people.find((x) => x.id === qq.personId);
      if (p)
        ((p.lastContact = Date.now()),
          (p.warmth = Math.min(5, (p.warmth || 1) + 1)));
    }
    (s.feedback[qq.kind] ||= { done: 0, skipped: 0, wins: 0 }).done++;
    bumpTest(s, qq.channelId, "attempts");
    leveled = addXP(s, gain);
    const b = (k) => award(s, k) && badges.push(k);
    b("first_seed");
    if (qq.kind === "ask") b("first_ask");
    if (qq.kind === "show_up") b("show_up");
    if (qq.diff === "wild") b("long_shot");
    const sc = streak(s);
    if (sc >= 7) b("week");
    if (sc >= 30) b("month");
    if (sc >= 100) b("hundred");
  });
  return { gain, leveled, badges };
}

const FEELS = ["Rough", "Meh", "Okay", "Good", "Amazing"];
const OLD_FEEL = { "😬": 1, "😐": 2, "🙂": 3, "😄": 4, "🤩": 5 };
export const feelName = (f) => FEELS[(Number(f) || OLD_FEEL[f] || 0) - 1] || "";

function complete(id, el, close) {
  const { gain, leveled, badges } = markDone(id);
  buzz("success");
  const btn = $("#doit", el).getBoundingClientRect();
  confetti(btn.left + btn.width / 2, btn.top, 34);
  // seed drop animation
  const seed = document.createElement("div");
  seed.className = "seedDrop";
  seed.innerHTML = icon("seed");
  document.body.append(seed);
  setTimeout(() => seed.remove(), 1200);
  $(".qdFoot", el).innerHTML =
    `<p class="doneNote big">${line("done")} <b>+${gain} XP</b></p>`;
  setTimeout(
    () => {
      close();
      rerender();
      // Details (how it went, people, pictures) are asked for tonight in the day log, not now.
      eveningNudge();
      if (leveled) openLevelUp();
      else if (badges.length) openBadge(badges[0]);
      else toast("Done. Tonight I'll ask how it went, who you met and for pictures.", "good");
    },
    reduced() ? 300 : 1100,
  );
}

// ---------- Check-in (3 taps) ----------
function openCheckin() {
  const s = get();
  const cards = (s.deals[today()] || [])
    .map((id) => s.quests[id])
    .filter(Boolean);
  let st = 0;
  const ans = { done: [], feel: "", met: null };
  const { el, close } = sheet(
    `<div class="checkinSheet"><div class="ciBar"><i class="on"></i><i></i><i></i></div><div class="ciBody"></div></div>`,
  );
  const body = $(".ciBody", el);
  const bar = () =>
    $$(".ciBar i", el).forEach((x, k) => x.classList.toggle("on", k <= st));
  const steps = [
    () => {
      body.innerHTML = `<div class="ciQ"><div class="ciClover">${cloverSVG("happy", 52)}</div><h3>Did you do any of today's cards?</h3></div>
      <div class="ciOpts">${cards.map((c) => `<button class="ciOpt ${c.status === "done" ? "on" : ""}" data-id="${c.id}"><span class="dd d-${c.diff}"></span>${esc(c.title)}</button>`).join("")}<button class="ciOpt" data-none>Not today, that's fine</button></div>
      <button class="btn primary" id="ciNext">Next ${icon("arrow")}</button>`;
      $$(".ciOpt[data-id]", body).forEach(
        (b) => (b.onclick = () => (b.classList.toggle("on"), buzz("light"))),
      );
      $(".ciOpt[data-none]", body).onclick = () => (
        (ans.done = []),
        (st = 1),
        bar(),
        steps[1]()
      );
      $("#ciNext", body).onclick = () => {
        ans.done = $$(".ciOpt.on[data-id]", body).map((b) => b.dataset.id);
        st = 1;
        bar();
        steps[1]();
      };
    },
    () => {
      body.innerHTML = `<div class="ciQ"><div class="ciClover">${cloverSVG("think", 52)}</div><h3>How did it feel?</h3></div><div class="feels">${FEELS.map((n, i) => `<button data-f="${i + 1}" aria-label="${n}">${icon("face" + (i + 1))}<small>${n}</small></button>`).join("")}</div>`;
      $$(".feels button", body).forEach(
        (b) =>
          (b.onclick = () => {
            ans.feel = b.dataset.f;
            buzz("light");
            b.classList.add("on");
            setTimeout(() => ((st = 2), bar(), steps[2]()), 260);
          }),
      );
    },
    () => {
      body.innerHTML = `<div class="ciQ"><div class="ciClover">${cloverSVG("wow", 52)}</div><h3>Meet anyone new?</h3></div><div class="ciOpts row"><button class="ciOpt" data-m="1">Yes</button><button class="ciOpt" data-m="0">Not today</button></div>`;
      $$("[data-m]", body).forEach(
        (b) =>
          (b.onclick = () => {
            ans.met = b.dataset.m === "1";
            finishCheckin(ans, cards);
            close();
            if (ans.met)
              setTimeout(
                () => import("./views.js").then((m) => m.openAddPerson()),
                350,
              );
          }),
      );
    },
  ];
  steps[0]();
}
function finishCheckin(ans, cards) {
  set((s) => {
    s.checkins[today()] = { done: ans.done, feel: ans.feel, met: ans.met };
    s.ledger.push({
      id: uid(),
      type: "checkin",
      at: Date.now(),
      text: `Check-in, feeling ${feelName(ans.feel).toLowerCase()}`,
      kind: "checkin",
    });
    addXP(s, XP.checkin);
    for (const id of ans.done) {
      const q = s.quests[id];
      if (q && q.status !== "done") {
        q.status = "done";
        q.doneAt = Date.now();
        const seed = {
          id: uid(),
          type: "seed",
          at: Date.now(),
          questId: id,
          kind: q.kind,
          diff: q.diff,
          text: q.title,
          xp: XP[q.diff],
        };
        q.seedId = seed.id;
        s.ledger.push(seed);
        addXP(s, XP[q.diff]);
        (s.feedback[q.kind] ||= { done: 0, skipped: 0, wins: 0 }).done++;
      }
    }
    const missed = cards.filter(
      (c) => !ans.done.includes(c.id) && c.status !== "done",
    );
    for (const c of missed)
      (s.feedback[c.kind] ||= { done: 0, skipped: 0, wins: 0 }).skipped += 0.3;
  });
  buzz("success");
  toast(`Checked in, feeling ${feelName(ans.feel).toLowerCase()} · +${XP.checkin} XP`, "good");
  rerender();
}

// ---------- Something lucky happened ----------
export function openWin(seedId) {
  const s = get();
  const seeds = [...s.ledger]
    .reverse()
    .filter((e) => e.type === "seed")
    .slice(0, 12);
  let pick = seedId || null;
  let who = null;
  // People you've been in touch with lately, newest first: one of them is usually the bridge.
  const people = [...s.people].filter((p) => p.lastContact || p.addedAt).sort((a, b) => (b.lastContact || b.addedAt) - (a.lastContact || a.addedAt)).slice(0, 8);
  const { el, close } = sheet(
    `
  <div class="winSheet">
    <div class="winHead"><span class="big">${icon("bloom")}</span><h2>Something came <em>back!</em></h2><p class="sub">A reply, an invite, an intro, a yes. Luck shows up late, so credit the seed.</p></div>
    <label class="field area"><textarea id="winTxt" rows="2" placeholder="e.g. Maya replied and invited me to a screening"></textarea></label>
    <div class="chips">${["Got a reply", "Got an intro", "Got invited", "Got selected", "Got paid work"].map((c) => `<button class="chip" data-w="${c}">${c}</button>`).join("")}</div>
    <h4 class="mini">Which seed led to it?</h4>
    <div class="seedPick">${seeds.length ? seeds.map((e) => `<button class="seedOpt ${pick === e.id ? "on" : ""}" data-id="${e.id}"><span>${icon("seed")}</span><span><b>${esc(e.text)}</b><small>${new Date(e.at).toLocaleDateString()}</small></span></button>`).join("") : `<p class="sub">No seeds yet. Do a quest and the next win can trace back to it.</p>`}<button class="seedOpt ${seeds.length ? "" : "on"}" data-id=""><span>${icon("clover")}</span><span><b>Not sure / pure luck</b></span></button></div>
    ${people.length ? `<h4 class="mini">Who made it happen?</h4><div class="chips" id="winWho">${people.map((p) => `<button class="chip" data-p="${p.id}">${esc(p.name)}</button>`).join("")}</div>` : ""}
    <button class="btn coral wide" id="saveWin">Log the win ${icon("check")}</button>
  </div>`,
    { tall: true },
  );
  $$(".chips .chip", el).forEach(
    (c) =>
      (c.onclick = () => (
        ($("#winTxt", el).value = c.dataset.w),
        buzz("light")
      )),
  );
  $$(".seedOpt", el).forEach(
    (b) =>
      (b.onclick = () => {
        pick = b.dataset.id || null;
        $$(".seedOpt", el).forEach((x) => x.classList.toggle("on", x === b));
        buzz("light");
      }),
  );
  $$("#winWho .chip", el).forEach((c) => (c.onclick = () => {
    who = who === c.dataset.p ? null : c.dataset.p;
    $$("#winWho .chip", el).forEach((x) => x.classList.toggle("on", x.dataset.p === who));
    buzz("light");
  }));
  $("#saveWin", el).onclick = () => {
    const text = $("#winTxt", el).value.trim() || "Something lucky happened";
    const note = apply({ type: "log_win", text, seedId: pick, personId: who });
    buzz("success");
    confetti(innerWidth / 2, innerHeight / 2, 40);
    close();
    toast(note + ` · +${XP.win} XP`, "gold");
    setTimeout(() => openWins({ onLog: () => openWin() }), 400);
  };
}

// ---------- Level, streak, badges ----------
// What the luck score is made of, with the user's own numbers.
function openLuck() {
  const sf = surface();
  const wins = get().ledger.filter((e) => e.type === "win").length;
  const a = Math.min(100, sf.channels * 9);
  const b = Math.round(Math.sqrt(sf.total) * 8);
  const c = wins * 6;
  const total = surface().score;
  const names = Object.entries(sf.kinds).map(([k, n]) => `${KINDS[k]?.label || k} ${n}`).join(", ");
  const { el, close } = sheet(`<div class="formSheet"><h2>Your luck <em>score</em></h2>
    <p class="explain">Luck needs somewhere to land. This score goes up when you try different kinds of quests, do more of them, and when something comes back. It looks at the last 30 days and tops out at 100.</p>
    <ul class="calcList">
      <li><span><b>Variety</b><small>${sf.channels} kind${sf.channels === 1 ? "" : "s"} of quest tried × 9${names ? ` (${esc(names)})` : ""}</small></span><b>+${a}</b></li>
      <li><span><b>Volume</b><small>${sf.total} quest${sf.total === 1 ? "" : "s"} done, counted with diminishing returns</small></span><b>+${b}</b></li>
      <li><span><b>Things that came back</b><small>${wins} × 6. A reply, an invite or a gig</small></span><b>+${c}</b></li>
    </ul>
    <div class="calcTotal"><b>Total</b><b>${total} / 100</b></div>
    <p class="tiny">${sf.channels < 3 ? "Quickest way up: try a kind of quest you haven't done yet, like Ask, Show up or Show." : "Quickest way up: log what came back, and keep mixing kinds of quests."}</p>
    <button class="btn primary wide" id="luckGo">See my progress</button></div>`);
  $("#luckGo", el).onclick = () => (close(), go("garden"));
}

function openLevel() {
  const lv = level();
  const s = get();
  sheet(
    `<div class="levelSheet"><div class="lvlBadge"><span>${lv.index}</span></div><h2>${lv.name}</h2><p class="sub">${s.xp} XP · ${lv.next ? `${lv.toNext} XP to ${lv.next}` : "Top level. You are the luck engine."}</p><div class="lvlBar"><i style="width:${lv.progress * 100}%"></i></div>
  <h4 class="mini">How XP works</h4><ul class="xpList"><li><i class="dotc easy"></i> Easy win <b>+${XP.easy}</b></li><li><i class="dotc stretch"></i> Stretch <b>+${XP.stretch}</b></li><li><i class="dotc wild"></i> Wild card <b>+${XP.wild}</b></li><li>${icon("bloom")} Something came back <b>+${XP.win}</b></li><li>${icon("chat")} Daily question <b>+${XP.question}</b></li><li>${icon("moon")} Check-in <b>+${XP.checkin}</b></li></ul>
  <h4 class="mini">Badges</h4><div class="badges">${Object.entries(BADGES)
    .map(
      ([k, b]) =>
        `<div class="badge ${s.badges.includes(k) ? "on" : ""}"><span>${s.badges.includes(k) ? icon("medal") : icon("lock")}</span><b>${b.title}</b><small>${b.body}</small></div>`,
    )
    .join("")}</div></div>`,
    { tall: true },
  );
}
function openStreak() {
  const s = get();
  const sk = streakInfo(s);
  const days = [...Array(28)].map((_, k) => {
    const key = today(new Date(Date.now() - (27 - k) * 86400000));
    const st = sk.on.has(key) ? "on" : isRest(key, s) ? "rest" : sk.shields.includes(key) ? "shield" : "";
    return `<i class="${st} ${key === today() ? "now" : ""}" title="${key}"></i>`;
  });
  const wk = sk.week.map((d) => `<span class="wk ${d.state}"><small>${d.label}</small><b>${{ done: icon("sun"), rest: icon("moon"), shield: icon("shield"), miss: "·", today: "○", future: "" }[d.state]}</b></span>`).join("");
  const msg = sk.restToday
    ? sk.doneToday ? "Rest day, and you showed up anyway." : "Today is a rest day. Your streak is safe; manifest for 2 minutes to add a day."
    : sk.doneToday ? "Today is done. See you tomorrow." : sk.current ? "Do one quest today to keep it going." : "Do one quest today to start your streak.";
  const { el } = sheet(
    `<div class="streakSheet"><div class="sunBig">${icon("sun")}<b>${sk.current}</b></div><h2>Day streak</h2>
    <p class="sub">${msg}</p>
    <div class="wkRow">${wk}</div>
    <div class="skStats"><div><b>${sk.longest}</b><small>Longest</small></div><div><b>${sk.shields.length}</b><small>Shields used</small></div><div><b>${sk.shieldReady ? "Ready" : "Recharging"}</b><small>Shield</small></div></div>
    ${sk.next ? `<div class="mile"><div class="lvlBar"><i style="width:${Math.min(1, sk.progress) * 100}%"></i></div><small>${sk.toNext} more ${sk.toNext === 1 ? "day" : "days"} to ${sk.next}</small></div>` : ""}
    <div class="miles">${MILESTONES.map((m) => `<span class="${sk.longest >= m ? "on" : ""}">${m}</span>`).join("")}</div>
    <h4 class="mini">Last 4 weeks</h4><div class="cal">${days.join("")}</div>
    <p class="tiny legendIc"><span>${icon("sun")} done</span><span>${icon("moon")} rest day, never breaks a streak</span><span>${icon("shield")} shield, forgives one missed day once every 7 days</span></p>
    ${sk.restToday ? "" : `<button class="btn ghost wide" id="rest">${icon("moon")} Make today a rest day</button>`}</div>`,
  );
  const r = el.querySelector("#rest");
  if (r)
    r.onclick = async () => {
      setRest(today(), true);
      await ensurePlan({ force: true });
      r.textContent = "Rest day on. Your streak is safe.";
      rerender();
    };
}
function openLevelUp() {
  const lv = level();
  buzz("heavy");
  confetti(innerWidth / 2, innerHeight * 0.35, 60);
  sheet(
    `<div class="levelUp"><div class="burst"></div><div class="lvlBadge big"><span>${lv.index}</span></div><p class="eyebrow">Level up!</p><h2>You're a <em>${lv.name}</em></h2><p class="sub">Your luck surface is growing. Clover will deal bolder long shots now.</p><button class="btn primary wide" data-close>Let's go ${icon("arrow")}</button></div>`,
  );
}
function openBadge(k) {
  const b = BADGES[k];
  confetti(innerWidth / 2, innerHeight * 0.4, 26);
  sheet(
    `<div class="levelUp"><div class="medal">${icon("medal")}</div><p class="eyebrow">New badge</p><h2>${b.title}</h2><p class="sub">${b.body}</p><button class="btn primary wide" data-close>Nice ${icon("arrow")}</button></div>`,
  );
}

// ---------- Clover chat ----------
export async function openChat(prefill = "") {
  const ai = await aiStatus();
  const s = get();
  const { el } = sheet(
    `
  <div class="chat">
    <header class="chatHead"><div class="chClover">${cloverSVG("happy", 44)}</div><div><b>Clover</b><small>${ai ? "● Claude-powered · drafts, ideas, logging" : "● On-device · drafts, ideas, logging"}</small></div><button class="iconBtn" data-close aria-label="Close">${icon("close")}</button></header>
    <div class="log" aria-live="polite"></div>
    <div class="chatChips"></div>
    <form class="composer"><button type="button" class="iconBtn mic" aria-label="Speak">${icon("mic")}</button><textarea rows="1" placeholder="Ask Clover anything…" aria-label="Message Clover"></textarea><button class="iconBtn sendBtn" aria-label="Send">${icon("send")}</button></form>
  </div>`,
    { tall: true, cls: "chatSheet" },
  );
  const log = $(".log", el),
    chips = $(".chatChips", el),
    ta = $("textarea", el);
  const bubble = (m) => {
    const b = document.createElement("div");
    b.className = "msg " + (m.from === "me" ? "me" : "cl");
    b.innerHTML =
      (m.from === "me"
        ? ""
        : `<span class="mAv">${cloverSVG("happy", 26)}</span>`) +
      `<p>${esc(m.text).replace(/\n/g, "<br>")}</p>` +
      (m.receipt ? `<span class="receipt">${icon("check_circle")} ${esc(m.receipt)}</span>` : "");
    log.append(b);
    log.scrollTop = log.scrollHeight;
  };
  const setChips = (list) => {
    chips.innerHTML = (list || [])
      .map((c) => `<button class="chip">${esc(c)}</button>`)
      .join("");
    $$(".chip", chips).forEach((c) => (c.onclick = () => send(c.textContent)));
  };
  (s.chat.length ? s.chat.slice(-20) : []).forEach(bubble);
  if (!s.chat.length) {
    const hi = {
      from: "clover",
      text: `Hey ${s.profile.name || "there"}, I'm Clover, your luck sidekick. Tell me what's going on, or tap one of these to start.`,
    };
    bubble(hi);
    set((st) => void st.chat.push(hi));
  }
  const STARTERS = [
    ["spark", "Give me a quest", "What should I do next?"],
    ["mail", "Draft a message", "Draft a follow-up"],
    ["users", "I met someone", "I met someone new"],
    ["bloom", "Something came back", "I got a reply!"],
  ];
  if (s.chat.length <= 1) {
    const st = document.createElement("div");
    st.className = "starters";
    st.innerHTML = STARTERS.map(([ic, l], i) => `<button data-i="${i}"><span>${icon(ic)}</span><b>${l}</b></button>`).join("");
    log.append(st);
    $$("button", st).forEach((b) => (b.onclick = () => send(STARTERS[b.dataset.i][2])));
  } else setChips(["What should I do next?", "Draft a follow-up", "How am I doing?", "I got a reply!"]);

  async function send(text) {
    text = text.trim();
    if (!text) return;
    $(".starters", el)?.remove();
    ta.value = "";
    ta.style.height = "";
    const me = { from: "me", text, at: Date.now() };
    bubble(me);
    set((st) => void st.chat.push(me));
    setChips([]);
    const typing = document.createElement("div");
    typing.className = "msg cl typing";
    typing.innerHTML = `<span class="mAv">${cloverSVG("think", 26)}</span><p><i></i><i></i><i></i></p>`;
    log.append(typing);
    log.scrollTop = log.scrollHeight;
    const out = await ask(text);
    await new Promise((r) => setTimeout(r, out.ai ? 0 : 450));
    typing.remove();
    const receipts = (out.actions || []).map((a) => apply(a)).filter(Boolean);
    if (out.reroll) {
      const id = (get().deals[today()] || []).find(
        (x) =>
          get().quests[x]?.diff === out.reroll &&
          get().quests[x]?.status === "open",
      );
      if (id)
        (await swap(id, true),
          receipts.push("Swapped your " + out.reroll + " card"));
    }
    const msg = {
      from: "clover",
      text: out.reply,
      receipt: receipts.join(" · "),
      at: Date.now(),
    };
    bubble(msg);
    set((st) => void st.chat.push(msg));
    setChips(out.chips);
    if (receipts.length) buzz("success");
    if (/open my board/i.test(text)) go("board");
    if (/show my garden/i.test(text)) go("garden");
    if (/log a win/i.test(text)) openWin();
    if (tab === "today") rerender();
  }
  $(".composer", el).onsubmit = (e) => (e.preventDefault(), send(ta.value));
  ta.onkeydown = (e) => {
    e.key === "Enter" && !e.shiftKey && (e.preventDefault(), send(ta.value));
  };
  ta.oninput = () => (
    (ta.style.height = "auto"),
    (ta.style.height = Math.min(120, ta.scrollHeight) + "px")
  );
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const mic = $(".mic", el);
  if (!Rec) mic.remove();
  else
    mic.onclick = () => {
      const r = new Rec();
      r.interimResults = true;
      mic.classList.add("rec");
      r.onresult = (e) =>
        (ta.value = [...e.results].map((x) => x[0].transcript).join(""));
      r.onend = () => (mic.classList.remove("rec"), ta.value && send(ta.value));
      r.start();
    };
  if (prefill) {
    ta.value = prefill;
    ta.oninput();
  }
  setTimeout(() => ta.focus(), 300);
}

export function paintStats() {
  const a = $("#stXP"),
    b = $("#stStreak"),
    c = $("#stLuck");
  if (a) countUp(a, get().xp);
  if (b) b.textContent = streak();
  if (c) countUp(c, surface().score);
}
export { fmtDate };
