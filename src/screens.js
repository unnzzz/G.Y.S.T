// Calendar, Progress, People and Manifest board.
// Each screen says in one line what it is for, works with sample data, and leads to one action.
import { testsCard, wireTests, exportRolodex } from "./library.js";
import { get, set, today, daysAgo, award, addXP, XP } from "./store.js";
import { streak, streakInfo } from "./streaks.js";
import { KINDS, questFromText } from "./engine.js";
import { discoverBlock, wireDiscover } from "./finder.js";
import { contextBanner, wireContextBanner } from "./context.js";
import { renderVision } from "./vision.js";
import { peopleMapHTML, wirePeopleMap } from "./netmap.js";
import { esc, icon, glyph, $, $$, buzz, toast, openLink, mailLink, sendMail, sheet } from "./ui.js";
import { openQuest, openWin, go, rerender } from "./app.js";
import { openAddPerson, openPerson, openPin, openProfile, googleRow, wireGoogle } from "./views.js";
import { researchFor } from "./engine.js";
import { loadSample } from "./sample.js";
import { isRest, setRest, moveQuest, addQuestOn, dayKey, ensurePlan } from "./plan.js";
import { deal } from "./engine.js";
import { photosByDay, weekHTML, dayHTML, wireCalViews } from "./journal.js";
import { openLogDay } from "./daylog.js";
import { loadOpportunities } from "./data.js";

const DAY = 86400000;
const ago = (t) => {
  if (!t) return "not yet";
  const d = Math.floor((Date.now() - t) / DAY);
  return d <= 0
    ? "today"
    : d === 1
      ? "yesterday"
      : d < 30
        ? `${d} days ago`
        : `${Math.floor(d / 30)} mo ago`;
};
const iso = (d) => today(d);
const sampleBtn = (id = "loadSample") =>
  get().sampleLoaded
    ? ""
    : `<button class="pill" id="${id}">${icon("spark")} Fill with sample data</button>`;
const wireSample = (v, id = "loadSample") =>
  $("#" + id, v) &&
  ($("#" + id, v).onclick = () => {
    loadSample();
    buzz("success");
    toast("Sample data added. Remove it any time in Settings → Your data.", "good");
    rerender();
  });

// ---------------- Calendar ----------------
// Every quest by day: dealt cards (done, skipped, open) and dated quests (events).
function questsByDay(s = get()) {
  const map = {};
  const add = (day, q) => {
    (map[day] ||= []).some((x) => x.id === q.id) || map[day].push(q);
  };
  for (const [day, ids] of Object.entries(s.deals))
    ids.forEach((id) => s.quests[id] && add(day, s.quests[id]));
  for (const q of Object.values(s.quests)) {
    if (q.date) add(iso(new Date(q.date)), q);
    else if (q.hold?.start) add(iso(new Date(q.hold.start)), q);
  }
  return map;
}
const stateOf = (q) =>
  q.status === "done"
    ? "done"
    : q.status === "skipped"
      ? "skipped"
      : q.date && Date.parse(q.date) > Date.now()
        ? "planned"
        : "open";
const timeOf = (q) =>
  q.date && q.date.length > 10
    ? new Date(q.date).toLocaleTimeString(undefined, {
        hour: "numeric",
        minute: "2-digit",
      })
    : `${q.min} min`;

export function renderCalendar(v) {
  const s = get();
  const byDay = questsByDay(s);
  const base = new Date();
  base.setDate(1);
  base.setMonth(base.getMonth() + (renderCalendar.offset || 0));
  const month = base.getMonth();
  const start = new Date(base);
  start.setDate(1 - ((base.getDay() + 6) % 7)); // weeks start Monday
  const sel = renderCalendar.sel || today();
  const mode = renderCalendar.mode || "month";
  const pics = photosByDay(s);
  const cells = [];
  for (let k = 0; k < 42; k++) {
    const d = new Date(start);
    d.setDate(start.getDate() + k);
    const key = iso(d);
    const qs = byDay[key] || [];
    const rest = key >= today() && isRest(key, s) && !qs.length;
    const ph = pics[key] || [];
    cells.push(`<button class="calDay ${rest ? "rest" : ""} ${d.getMonth() !== month ? "out" : ""} ${key === today() ? "now" : ""} ${key === sel ? "sel" : ""} ${ph.length ? "hasPic" : ""}" data-d="${key}" ${ph.length ? `style="background-image:url('${ph[0].src}')"` : ""} aria-label="${d.toDateString()}, ${qs.length} quests${ph.length ? ", " + ph.length + " photos" : ""}">
      ${ph.length ? `<span class="pcount">${icon("camera")}${ph.length}</span>` : ""}
      <span class="n">${d.getDate()}</span>
      ${rest ? `<span class="restTag">${icon("moon")}<small>Rest</small></span>` : ""}
      <span class="dots">${qs
        .slice(0, 4)
        .map((q) => `<i class="${stateOf(q)}"></i>`)
        .join("")}</span>
      <span class="cts">${qs
        .slice(0, 2)
        .map((q) => `<span class="ct ${stateOf(q)}">${esc(q.title.replace(/^Go to /, ""))}</span>`)
        .join("")}${qs.length > 2 ? `<span class="ctMore">+${qs.length - 2} more</span>` : ""}</span>
    </button>`);
    if (
      k === 34 &&
      start.getMonth() !== month &&
      new Date(start.getTime() + 35 * DAY).getMonth() !== month
    )
      break;
  }
  const list = (byDay[sel] || []).sort((a, b) =>
    String(a.date || "").localeCompare(String(b.date || "")),
  );
  const upcoming = Object.entries(byDay)
    .filter(([k]) => k > today())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(0, 8)
    .flatMap(([, qs]) => qs);
  const done30 = Object.values(s.quests).filter(
    (q) => q.status === "done" && q.doneAt > Date.now() - 30 * DAY,
  ).length;
  v.innerHTML = `
  <header class="pageHead"><h1>Calendar</h1><p class="sub">Your next 30 days. Days you edit stay as you set them.</p></header>
  <div class="segTabs"><button data-go="today">Today</button><button class="on">Calendar</button></div>
  <div class="calTools"><div class="viewSwitch" role="group" aria-label="Calendar view">${[["day", "Day"], ["week", "Week"], ["month", "Month"]].map(([k, l]) => `<button data-cm="${k}" class="${mode === k ? "on" : ""}" aria-pressed="${mode === k}">${l}</button>`).join("")}</div><button class="pill strong" id="logToday">${icon("camera")} Log today</button></div>
  ${mode === "week" ? weekHTML(sel, s) : mode === "day" ? dayHTML(sel, s) : ""}
  <section class="card calCard" ${mode !== "month" ? "hidden" : ""}>
    <div class="calHead"><button class="iconBtn" id="prevM" aria-label="Previous month">${icon("back")}</button><b>${base.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</b><button class="iconBtn calNext" id="nextM" aria-label="Next month">${icon("back")}</button></div>
    <div class="calGrid">${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => `<span class="wd">${d}</span>`).join("")}${cells.join("")}</div>
    <div class="legend"><span><i class="done"></i>Done</span><span><i class="open"></i>Open</span><span><i class="planned"></i>Planned</span><span><i class="skipped"></i>Skipped</span><span>${icon("moon")} Rest day</span><span class="tot">${done30} done in 30 days</span></div>
  </section>
  <section class="card" ${mode === "day" ? "hidden" : ""}>
    <h3>${new Date(sel + "T12:00:00").toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</h3>
    ${isRest(sel, s) && !list.length ? `<p class="tiny">${icon("moon")} Rest day. No quests, only manifesting and your vision board. Rest keeps your streak.</p>` : list.length ? `<ul class="qList">${list.map((q) => qRow(q, true)).join("")}</ul>` : `<p class="tiny">No quests on this day.</p>`}
    <div class="dayActs"><button class="pill" id="logSel">${icon("camera")} Log this day</button><button class="pill" id="addQ">${icon("plus")} Add a quest here</button><button class="pill" id="togRest">${isRest(sel, s) && !list.length ? "Make it a quest day" : "Make it a rest day"}</button></div>
  </section>
  ${upcoming.length && mode !== "day" ? `<section class="card"><h3>Coming up</h3><ul class="qList">${upcoming.map(qRow).join("")}</ul></section>` : ""}
  ${Object.keys(byDay).length < 3 ? `<div class="emptyCta"><p>Your calendar fills as you play. Want to see how it looks?</p>${sampleBtn()}</div>` : ""}
  <div class="spacer"></div>`;
  $("[data-go=today]", v).onclick = () => go("today");
  $("#prevM", v).onclick = () => (
    (renderCalendar.offset = (renderCalendar.offset || 0) - 1),
    renderCalendar(v)
  );
  $("#nextM", v).onclick = () => (
    (renderCalendar.offset = (renderCalendar.offset || 0) + 1),
    renderCalendar(v)
  );
  $$("[data-cm]", v).forEach(
    (b) =>
      (b.onclick = () => {
        renderCalendar.mode = b.dataset.cm;
        buzz("light");
        renderCalendar(v);
      }),
  );
  $("#logToday", v).onclick = () => openLogDay(today(), () => renderCalendar(v));
  $("#logSel", v).onclick = () => openLogDay(sel, () => renderCalendar(v));
  wireCalViews(v, sel, mode, {
    setSel: (d) => (renderCalendar.sel = d),
    setMode: (m) => (renderCalendar.mode = m),
    rerender: () => renderCalendar(v),
  });
  $$(".calDay", v).forEach((b) => {
    b.onclick = () => {
      renderCalendar.sel = b.dataset.d;
      buzz("light");
      renderCalendar(v);
    };
  });
  $$("[data-q]", v).forEach((b) => {
    b.onclick = () => openQuest(b.dataset.q);
  });
  $("#togRest", v).onclick = async () => {
    const rest = isRest(sel, get()) && !list.length;
    setRest(sel, !rest);
    if (!rest) {
      // A rest day clears what Clover planned there; quests you added yourself stay.
      set((st) => {
        for (const id of st.deals[sel] || []) {
          const q = st.quests[id];
          if (q?.auto && !q.manual && q.status === "open") delete st.quests[id];
        }
        st.deals[sel] = (st.deals[sel] || []).filter((id) => st.quests[id]);
      });
    }
    buzz("light");
    await ensurePlan({ force: true });
    renderCalendar(v);
  };
  $("#addQ", v).onclick = () => openAddQuest(sel, () => renderCalendar(v));
  $$("[data-mv]", v).forEach((b) => (b.onclick = () => openMove(b.dataset.mv, () => renderCalendar(v))));
  wireSample(v);
}
const qRow = (q, mv = false) => `<li><button class="qRow s-${stateOf(q)}" data-q="${q.id}">
  <span class="qDot"></span>
  <span class="qT"><b>${esc(q.title)}</b><small>${KINDS[q.kind]?.icon ? icon(KINDS[q.kind].icon) : ""} ${KINDS[q.kind]?.label || ""} · ${esc(timeOf(q))}${q.address ? " · " + esc(q.address) : ""}${q.isSample ? ' · <em class="sTag">Sample</em>' : ""}</small></span>
  <span class="qS">${{ done: "Done", skipped: "Skipped", planned: q.date ? new Date(q.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "Planned", open: "Open" }[stateOf(q)]}</span>
</button>${mv && stateOf(q) !== "done" ? `<button class="textBtn mvBtn" data-mv="${q.id}">Move to another day</button>` : ""}</li>`;

function openMove(id, after) {
  const q = get().quests[id];
  const { el, close } = sheet(`<div class="formSheet"><h2>Move to <em>another day</em></h2><p class="sub">${esc(q.title)}</p>
    <label class="field"><span>New day</span><input type="date" id="mvd" min="${dayKey(0)}" max="${dayKey(60)}" value="${dayKey(1)}"></label>
    <button class="btn primary wide" id="mvGo">Move it</button></div>`);
  $("#mvGo", el).onclick = () => {
    const d = $("#mvd", el).value;
    if (!d) return;
    moveQuest(id, d);
    renderCalendar.sel = d;
    close();
    toast("Moved. That day is now yours, Clover won't change it.", "good");
    after();
  };
}

function openAddQuest(day, after) {
  const { el, close } = sheet(`<div class="formSheet"><h2>Add a quest on <em>${new Date(day + "T12:00:00").toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</em></h2>
    <label class="field"><span>Your own quest</span><input id="aqT" maxlength="100" placeholder="Email the festival programmer"></label>
    <button class="btn primary wide" id="aqOwn">Add it</button>
    <p class="tiny center">or</p>
    <button class="btn ghost wide" id="aqPick">${icon("spark")} Let Clover pick one for this day</button></div>`);
  $("#aqOwn", el).onclick = () => {
    const t = $("#aqT", el).value.trim();
    if (!t) return $("#aqT", el).focus();
    addQuestOn(questFromText(t, "explore"), day);
    close();
    toast("Added", "good");
    after();
  };
  $("#aqPick", el).onclick = async () => {
    const opps = await loadOpportunities().catch(() => []);
    const used = new Set((get().deals[day] || []).map((id) => get().quests[id]?.template));
    const q = deal(opps, { day, avoid: used })[0];
    if (!q) return toast("Nothing new to suggest for that day");
    addQuestOn(q, day);
    close();
    toast("Clover added one", "good");
    after();
  };
}

// ---------------- Progress (was "Garden") ----------------
// Each goal with the smaller goals under it. Tick them off here, or turn the next one into today's quest.
// Every goal, side by side: how many quests you've done for it, who you met, a two-week strip of
// the days you moved it, its smaller goals, and the full list of what you did.
function goalsCard(s) {
  const gs = s.profile.goals;
  const doneFor = (g) => Object.values(s.quests).filter((q) => q.status === "done" && (q.goalId === g.id || (!q.goalId && q.goalText === g.text))).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  const days = [...Array(14)].map((_, i) => daysAgo(13 - i));
  const day = (q) => (q.doneAt ? today(new Date(q.doneAt)) : "");
  const short = (ms) => new Date(ms).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  return `<section class="card goalsCard"><h3>Your goals</h3>
    <p class="sub">${gs.length > 1 ? "Every goal gets a quest each day. Here's how each one is moving." : "How your goal is moving."}</p>
    ${gs
      .map((g) => {
        const qs = doneFor(g);
        const met = qs.reduce((n, q) => n + (q.met || []).length, 0);
        const active = new Set(qs.map(day));
        const stepsDone = (g.done || []).length;
        return `<div class="gBlock">
          <div class="gHead"><b>${esc(g.text)}</b>${g.lead ? `<small>Start here</small>` : ""}</div>
          <p class="gStats">${qs.length ? `${qs.length} quest${qs.length > 1 ? "s" : ""} done · ${met} ${met === 1 ? "person" : "people"} met · last ${short(qs[0].doneAt)}` : "No quests done yet"}</p>
          <div class="gStrip" aria-label="Days you moved this goal in the last two weeks">${days.map((d) => `<i class="${active.has(d) ? "on" : ""}" title="${d}"></i>`).join("")}</div>
          <details class="gSteps"><summary>Smaller goals · ${stepsDone} of ${g.steps.length}</summary>
            <ul class="gChecks">${g.steps.map((x, k) => `<li><button class="gCk ${(g.done || []).includes(k) ? "on" : ""}" data-gs="${g.id}:${k}" aria-pressed="${(g.done || []).includes(k)}"><span class="box">${icon("check")}</span><span>${esc(x)}</span></button></li>`).join("")}</ul></details>
          ${qs.length ? `<details class="gDone"><summary>What you did · ${qs.length}</summary><ul>${qs.slice(0, 30).map((q) => `<li><button class="textBtn" data-oq="${q.id}"><span>${esc(q.title)}</span><small>${short(q.doneAt)}${(q.met || []).length ? ` · met ${q.met.map((m) => esc(m.name)).join(", ")}` : ""}</small></button></li>`).join("")}</ul></details>` : ""}
          ${stepsDone < g.steps.length ? `<button class="btn ghost" data-gq="${g.id}">${icon("spark")} Another quest for this</button>` : `<p class="tiny">All smaller goals done. Time for the big one.</p>`}
        </div>`;
      })
      .join("")}</section>`;
}

// A real nearby listing to show up at, if the feeds have one for your goal.
function fromOppsShowUp(opps) {
  try {
    const q = deal(opps, {}).find((x) => x.kind === "show_up");
    return q || null;
  } catch {
    return null;
  }
}

// Luck surface area: how often you show up, and in how many different places and with how many people.
// Luck needs somewhere to land, so the target is a number of doors a week, not a number of tasks.
const DOORS_PER_WEEK = 3;
const DOOR_KINDS = new Set(["show_up", "ask", "show", "apply", "give", "follow"]);
export function surfaceStats(s, now = Date.now()) {
  const seeds = s.ledger.filter((e) => e.type === "seed" && DOOR_KINDS.has(e.kind));
  const weeks = [0, 1, 2, 3].map((w) => seeds.filter((e) => e.at <= now - w * 7 * DAY && e.at > now - (w + 1) * 7 * DAY));
  const month = weeks.flat();
  const distinct = new Set(month.map((e) => e.personId || e.text)).size;
  return { weeks: weeks.map((w) => w.length).reverse(), thisWeek: weeks[0].length, distinct, total: month.length };
}
function surfaceCard(s) {
  const st = surfaceStats(s);
  const peak = Math.max(DOORS_PER_WEEK, ...st.weeks);
  const left = Math.max(0, DOORS_PER_WEEK - st.thisWeek);
  const msg = st.total === 0
    ? "A door is any quest where you show up, ask, share your work, apply or follow up. The more doors you open, the more chances to be seen by the right person. Aim for three a week."
    : left
      ? `${st.thisWeek} of ${DOORS_PER_WEEK} doors this week. ${left} more and your week is wide open.`
      : `${st.thisWeek} doors this week. That's a lot of doors. Keep it going.`;
  return `<section class="card surfCard">
    <h3>${icon("compass")} Doors you opened</h3>
    <p class="sub">${msg}</p>
    <div class="surfBars" role="img" aria-label="Doors opened per week, last four weeks: ${st.weeks.join(", ")}">${st.weeks.map((n, i) => `<div class="sb ${i === 3 ? "now" : ""}"><i style="height:${Math.max(6, (n / peak) * 100)}%"></i><b>${n}</b><small>${i === 3 ? "This week" : `${3 - i}w ago`}</small></div>`).join("")}</div>
    <p class="tiny">${st.distinct ? `${st.distinct} different people and places in the last 4 weeks. ` : ""}A door is any quest where you show up, ask, share your work, apply or follow up.</p>
    ${left ? `<button class="btn coral wide" id="newDoor">${icon("pin")} Show up somewhere new</button>` : ""}
  </section>`;
}

export function renderProgress(v) {
  const s = get();
  const since = Date.now() - 30 * DAY;
  const done = s.ledger.filter((e) => e.type === "seed");
  const wins = s.ledger.filter((e) => e.type === "win");
  const kinds = Object.entries(KINDS)
    .map(([k, m]) => ({
      k,
      m,
      done: done.filter((e) => e.kind === k && e.at > since).length,
      wins: wins.filter((w) => w.kind === k).length,
    }))
    .filter((x) => x.done || x.wins)
    .sort((a, b) => b.wins - a.wins || b.done - a.done);
  const max = Math.max(1, ...kinds.map((x) => x.done));
  const best = kinds.find((x) => x.wins);
  const timeline = [...s.ledger]
    .filter((e) => e.type === "seed" || e.type === "win")
    .sort((a, b) => b.at - a.at)
    .slice(0, 20);
  const seedText = (id) => s.ledger.find((e) => e.id === id)?.text;
  v.innerHTML = `
  <header class="pageHead"><h1>Progress</h1><p class="sub">What you did, and what came back from it.</p></header>
  <section class="pStats">
    <div class="pStat"><b>${done.filter((e) => e.at > since).length}</b><small>Quests done<br>last 30 days</small></div>
    <div class="pStat"><b>${wins.length}</b><small>Things that<br>came back</small></div>
    <div class="pStat"><b>${s.people.length}</b><small>People in<br>your network</small></div>
    <div class="pStat"><b>${streak()}</b><small>Day streak<br>best ${streakInfo().longest}</small></div>
  </section>
  <button class="btn primary wide" id="came">${icon("spark")} Something came back</button>
  ${surfaceCard(s)}
  ${channelDashboard(s)}
  ${(s.profile.goals || []).length ? goalsCard(s) : ""}
  <section class="card">
    <h3>Which kinds of quests pay off</h3>
    <p class="sub">${best ? `So far, <b>${icon(best.m.icon)} ${best.m.label}</b> quests bring the most back. Clover is dealing more of them.` : "Finish a few quests and log what comes back. This shows which kinds work for you."}</p>
    ${kinds.length ? `<div class="payBars">${kinds.map((x) => `<div class="payRow"><span class="bl">${icon(x.m.icon)} ${x.m.label}</span><span class="bt"><i style="width:${(x.done / max) * 100}%"></i></span><span class="bn">${x.done} done${x.wins ? ` · <b>${x.wins} back</b>` : ""}</span></div>`).join("")}</div>` : ""}
  </section>
  <section class="card">
    <h3>History</h3>
    ${
      timeline.length
        ? `<ul class="hist">${timeline
            .map((e) =>
              e.type === "win"
                ? `<li class="win"><span class="hi">${icon("bloom")}</span><div><b>${esc(e.text)}</b><small>${ago(e.at)}${e.from && seedText(e.from) ? ` · came from “${esc(seedText(e.from))}”` : ""}${e.sample ? ' · <em class="sTag">Sample</em>' : ""}</small></div></li>`
                : `<li><span class="hi">${icon("check")}</span><div><b>${esc(e.text)}</b><small>${KINDS[e.kind]?.label || "Quest"} · ${ago(e.at)}${e.sample ? ' · <em class="sTag">Sample</em>' : ""}</small></div></li>`,
            )
            .join("")}</ul>`
        : `<div class="emptyCta"><p>Nothing yet. Do today's first quest and it shows up here.</p>${sampleBtn()}</div>`
    }
  </section><div class="spacer"></div>`;
  $("#came", v).onclick = () => openWin();
  wireTests(v, () => renderProgress(v));
  if ($("#newDoor", v))
    $("#newDoor", v).onclick = async () => {
      const opps = await loadOpportunities().catch(() => []);
      const q = fromOppsShowUp(opps);
      if (!q) return toast("Clover is still researching events for your goal. Check back in a minute.");
      set((st) => {
        st.quests[q.id] = q;
        (st.deals[today()] ||= []).push(q.id);
      });
      buzz("success");
      toast("Added to today's quests", "good");
      openQuest(q.id);
    };
  $$("[data-gs]", v).forEach((b) => {
    b.onclick = () => {
      const [gid, k] = b.dataset.gs.split(":");
      set((st) => {
        const g = st.profile.goals.find((x) => x.id === gid);
        g.done = g.done || [];
        const at = g.done.indexOf(+k);
        if (at < 0) {
          g.done.push(+k);
          addXP(st, 5);
        } else g.done.splice(at, 1);
      });
      buzz("light");
      renderProgress(v);
    };
  });
  $$("[data-oq]", v).forEach((b) => (b.onclick = () => openQuest(b.dataset.oq)));
  $$("[data-gq]", v).forEach((b) => {
    b.onclick = () => {
      const g = get().profile.goals.find((x) => x.id === b.dataset.gq);
      const k = g.steps.findIndex((_, i) => !(g.done || []).includes(i));
      const used = new Set((get().deals[today()] || []).map((id) => get().quests[id]?.template));
      // A researched, specific quest for this goal first; the smaller goal itself only if research has nothing yet.
      let q = deal([], { goal: g, avoid: used })[0];
      if (!q) {
        q = questFromText(g.steps[Math.max(0, k)], "show");
        q.why = `A smaller goal under “${g.text}”. Clover is still researching specific events, people and calls for it.`;
      }
      q.goalId = g.id;
      q.goalText = g.text;
      set((st) => {
        st.quests[q.id] = q;
        (st.deals[today()] ||= []).push(q.id);
      });
      buzz("success");
      toast("Added to today's quests", "good");
      openQuest(q.id);
    };
  });
  wireSample(v);
}

// ---------------- People ----------------
const FILTERS = [
  ["all", "All"],
  ["field", "In your field"],
  ["due", "Follow up"],
  ["new", "Not contacted"],
];
const isDue = (p) =>
  p.lastContact &&
  [3, 10, 30].some(
    (d) => Math.abs((Date.now() - p.lastContact) / DAY - d) < 1.5,
  );

export function renderPeople(v) {
  const s = get();
  const f = renderPeople.f || "all";
  const view = renderPeople.view || "map";
  const qText = (renderPeople.q || "").toLowerCase();
  const list = s.people
    .filter((p) =>
      f === "field"
        ? p.inField
        : f === "due"
          ? isDue(p)
          : f === "new"
            ? !p.lastContact
            : true,
    )
    .filter(
      (p) =>
        !qText ||
        `${p.name} ${p.role} ${p.where} ${p.email}`
          .toLowerCase()
          .includes(qText),
    )
    .sort(
      (a, b) =>
        (b.inField ? 1 : 0) - (a.inField ? 1 : 0) ||
        (b.warmth || 0) - (a.warmth || 0),
    );
  const counts = {
    all: s.people.length,
    field: s.people.filter((p) => p.inField).length,
    due: s.people.filter(isDue).length,
    new: s.people.filter((p) => !p.lastContact).length,
  };
  v.innerHTML = `
  <header class="pageHead"><h1>People</h1><p class="sub">Tap someone for a ready-written note.</p></header>
  <div class="peopleBar">
    <label class="search">${icon("people")}<input id="pq" placeholder="Search name, role, where you met" value="${esc(renderPeople.q || "")}"></label>
  </div>
  ${get().profile.google ? "" : `<section class="card gCard">${googleRow()}</section>`}
  ${reachOut(s)}
  <div class="viewSwitch" role="group" aria-label="How to view people"><button data-view="map" class="${view === "map" ? "on" : ""}" aria-pressed="${view === "map"}">${icon("people")} Map</button><button data-view="list" class="${view === "list" ? "on" : ""}" aria-pressed="${view === "list"}">${icon("board")} List</button></div>
  <div class="chips filt">${FILTERS.map(([k, l]) => `<button class="chip ${k === f ? "on" : ""}" data-f="${k}" aria-pressed="${k === f}">${l} <span>${counts[k]}</span></button>`).join("")}</div>
  ${
    view === "map" && s.people.length
      ? peopleMapHTML(s.people, list)
      : list.length
      ? `<ul class="plist">${list
          .map(
            (p) => `<li class="prow">
      <button class="pmain" data-p="${p.id}"><span class="pAv ${p.inField ? "field" : ""}">${esc(p.name[0])}</span>
        <span class="pt"><b>${esc(p.name)}${p.sample ? ' <em class="sTag">Sample</em>' : ""}</b><small>${esc(p.role || p.story || "No role yet")}</small><small class="mt">${esc(p.role && p.story ? p.story : p.where || "")}${p.where || p.story ? " · " : ""}last contact ${ago(p.lastContact)}</small></span>
        <span class="warm" aria-label="Warmth ${p.warmth || 1} of 5">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= (p.warmth || 1) ? "on" : ""}"></i>`).join("")}</span>
      </button>
      <span class="pacts">${p.email ? `<button class="iconBtn sm" data-mail="${p.id}" aria-label="Email ${esc(p.name)}">${icon("mail")}</button>` : ""}${p.link ? `<button class="iconBtn sm" data-link="${p.id}" aria-label="Open profile">${icon("link")}</button>` : ""}<button class="pill sm" data-ask="${p.id}">Make a quest</button></span>
    </li>`,
          )
          .join("")}</ul>`
      : s.people.length
        ? `<p class="tiny center">No one matches. Try another filter.</p>`
        : `<div class="emptyCta"><p>No one here yet. Connect Google to bring in people you know, and everyone you meet on quests is saved here from your day log.</p><div class="row">${sampleBtn()}</div></div>`
  }
  ${contextBanner()}
  <p class="tiny center">Public work contacts only. One note per person; a follow-up only after a reply or one polite nudge.</p><div class="spacer"></div>`;
  wireGoogle(v, () => renderPeople(v));
  wireReach(v);
  wirePeopleMap(v);
  $$("[data-view]", v).forEach((b) => (b.onclick = () => ((renderPeople.view = b.dataset.view), buzz("light"), renderPeople(v))));
  wireContextBanner(v, () => renderPeople(v));
  const q = $("#pq", v);
  q.oninput = () => {
    renderPeople.q = q.value;
    clearTimeout(q.t);
    q.t = setTimeout(() => {
      renderPeople(v);
      const n = $("#pq", v);
      n.focus();
      n.setSelectionRange(n.value.length, n.value.length);
    }, 200);
  };
  $$("[data-f]", v).forEach((b) => {
    b.onclick = () => (
      (renderPeople.f = b.dataset.f),
      buzz("light"),
      renderPeople(v)
    );
  });
  $$("[data-p]", v).forEach((b) => {
    b.onclick = () => openPerson(b.dataset.p);
  });
  const find = (id) => get().people.find((x) => x.id === id);
  $$("[data-mail]", v).forEach((b) => {
    b.onclick = () => {
      const p = find(b.dataset.mail);
      sendMail(
        p.email,
        "Hello from " + (get().profile.name || ""),
        `Hi ${p.name.split(" ")[0]},\n\n\n\n${get().profile.name || ""}`,
      );
    };
  });
  $$("[data-link]", v).forEach((b) => {
    b.onclick = () => openLink(find(b.dataset.link).link);
  });
  $$("[data-ask]", v).forEach((b) => {
    b.onclick = () => {
      const p = find(b.dataset.ask);
      const qq = questFromText(`Ask ${p.name} one specific question`, "ask");
      qq.personId = p.id;
      qq.why = `${p.role ? p.role + ". " : ""}A short, specific question is the easiest yes.`;
      qq.draft = `Hi ${p.name.split(" ")[0]},\n\nI'm working towards ${(get().profile.goal || "my next step").toLowerCase()} and would value your take on one question: [question]. Two lines back would be plenty.\n\n${get().profile.name || ""}`;
      set((st) => {
        st.quests[qq.id] = qq;
        (st.deals[today()] ||= []).push(qq.id);
      });
      toast(`Quest added to today: ask ${esc(p.name)}`, "good");
      openQuest(qq.id);
    };
  });
  wireSample(v);
}

// What's working: worked out from what you did, no tapping. Per channel over the last 30 days:
// quests done, people met, replies and wins traced back to them.
const CH_LABEL = { event: "Events", community: "Groups and communities", person: "Emailing people", grant: "Grants", open_call: "Open calls", festival: "Festivals", program: "Programs", job: "Jobs", place: "Places", ask: "Asking people", show_up: "Showing up", show: "Showing your work", apply: "Applying", give: "Giving", explore: "Exploring", follow: "Following up" };
function channelDashboard(s) {
  const since = Date.now() - 30 * 864e5;
  const done = Object.values(s.quests).filter((q) => q.status === "done" && (q.doneAt || 0) > since);
  if (!done.length) return "";
  const wins = s.ledger.filter((e) => e.type === "win" && e.at > since);
  const rows = {};
  for (const q of done) {
    const k = q.researched?.kind || q.kind;
    const r = (rows[k] ||= { k, done: 0, met: 0, wins: 0, feel: [] });
    r.done++;
    r.met += (q.met || []).length;
    if (q.debrief?.feel) r.feel.push(q.debrief.feel);
    r.wins += wins.filter((w) => (w.seedIds || [w.seedId]).includes(q.seedId)).length;
  }
  const list = Object.values(rows).map((r) => ({ ...r, score: r.met * 2 + r.wins * 5 + r.done })).sort((a, b) => b.score - a.score);
  const max = Math.max(...list.map((r) => r.score), 1);
  const best = list[0];
  return `<section class="card chDash"><h3>What's working</h3>
    <p class="sub">${best.met || best.wins ? `${CH_LABEL[best.k] || best.k} brings you the most people and luck. Clover deals more of it.` : "Last 30 days, from what you've done and logged."}</p>
    <ul>${list.slice(0, 6).map((r) => `<li><span class="cdL">${esc(CH_LABEL[r.k] || r.k)}</span><span class="cdBar"><i style="width:${Math.max(6, (r.score / max) * 100)}%"></i></span><span class="cdN">${r.done} done · ${r.met} met${r.wins ? ` · ${r.wins} win${r.wins > 1 ? "s" : ""}` : ""}${r.feel.length ? ` · felt ${["rough", "meh", "okay", "good", "amazing"][Math.round(r.feel.reduce((a, b) => a + b, 0) / r.feel.length) - 1]}` : ""}</span></li>`).join("")}</ul>
  </section>`;
}

// Who to write to now: people you know in your field you've lost touch with, and named people
// Clover found for your goals (with a public work email and a drafted note).
function reachOut(s) {
  const stale = s.people.filter((p) => p.inField && p.email && p.lastContact && Date.now() - p.lastContact > 90 * 864e5).sort((a, b) => (b.threads || 0) - (a.threads || 0)).slice(0, 4);
  const known = new Set(s.people.map((p) => (p.email || "").toLowerCase()).filter(Boolean));
  const goals = (s.profile.goals || []).filter((g) => g.on !== false).map((g) => g.text);
  const found = [...new Map(goals.flatMap((g) => researchFor(g)).filter((x) => x.kind === "person" && x.email && !known.has(x.email.toLowerCase())).map((x) => [x.email, x])).values()].slice(0, 6);
  if (!stale.length && !found.length) return "";
  return `<section class="reach"><h2>Reach out this week</h2>
    ${stale.map((p) => `<button class="reachRow" data-p="${p.id}"><span class="pAv field">${esc(p.name[0])}</span><span><b>${esc(p.name)}</b><small>${esc(p.role || p.where || "")} · last talked ${ago(p.lastContact)}</small></span><span class="pill sm">Reconnect</span></button>`).join("")}
    ${found.map((x, k) => `<button class="reachRow" data-rf="${k}"><span class="pAv">${esc(x.name[0])}</span><span><b>${esc(x.name)}</b><small>${esc(x.role || x.org || "")}${x.outcome ? " · " + esc(x.outcome) : ""}</small></span><span class="pill sm">Email</span></button>`).join("")}
  </section>`;
}
function wireReach(v) {
  const s = get();
  const known = new Set(s.people.map((p) => (p.email || "").toLowerCase()).filter(Boolean));
  const goals = (s.profile.goals || []).filter((g) => g.on !== false).map((g) => g.text);
  const found = [...new Map(goals.flatMap((g) => researchFor(g)).filter((x) => x.kind === "person" && x.email && !known.has(x.email.toLowerCase())).map((x) => [x.email, x])).values()].slice(0, 6);
  $$("[data-rf]", v).forEach((b) => (b.onclick = () => {
    const x = found[+b.dataset.rf];
    const qq = questFromText(`Email ${x.name}${x.role ? ", " + x.role : ""}`, "ask");
    qq.why = [x.what, x.outcome ? "What you get: " + x.outcome + "." : ""].filter(Boolean).join(" ");
    qq.steps = [`Read ${x.name.split(" ")[0]}'s page and pick one thing they made or ran`, `Send the note below to ${x.email}`, "Log it; Clover reminds you to follow up in 5 days"];
    qq.draft = (x.draft || `Hi ${x.name.split(" ")[0]},\n\n`).replaceAll("{name}", s.profile.name || "");
    qq.organizer = { name: x.name, email: x.email };
    qq.url = qq.link = x.url;
    qq.researched = { name: x.name, org: x.org, kind: "person" };
    set((st) => {
      st.quests[qq.id] = qq;
      (st.deals[today()] ||= []).push(qq.id);
    });
    openQuest(qq.id);
  }));
}

// ---------------- Manifest board ----------------
// The Board tab is the vision board (src/vision.js). Sample data is offered when it is empty.
export function renderBoard(v) {
  renderVision(v);
  const empty = $(".emptyCta", v);
  if (empty && !get().pins.length) empty.insertAdjacentHTML("beforeend", sampleBtn());
  wireSample(v);
}
