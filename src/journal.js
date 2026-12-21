// The daily log: take or choose photos, tick the quests you did, add pictures to them,
// and see it all back as a day, week or month calendar with your pictures on it.
// Data: state.journal[day] = { note, photos: [dataURL] }, quest.photos = [dataURL].
// A quest's photos show on the day it was done (or planned for, if not done yet).
import { get, set, today, uid } from "./store.js";
import { esc, icon, $, $$, buzz, toast, sheet } from "./ui.js";
import { questFromText } from "./engine.js";
import { addQuestOn } from "./plan.js";
import { markDone } from "./app.js";
import { openWrapped } from "./wrapped.js";

const DAY = 86400000;
const MAX_PX = 640;

// Pictures are shrunk before they are stored, so a month of photos still fits on the phone.
export function shrink(file, max = MAX_PX, quality = 0.72) {
  return new Promise((res) => {
    const r = new FileReader();
    r.onerror = () => res("");
    r.onload = () => {
      const im = new Image();
      im.onerror = () => res("");
      im.onload = () => {
        const k = Math.min(1, max / Math.max(im.width, im.height));
        const c = document.createElement("canvas");
        c.width = Math.round(im.width * k);
        c.height = Math.round(im.height * k);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        res(c.toDataURL("image/jpeg", quality));
      };
      im.src = r.result;
    };
    r.readAsDataURL(file);
  });
}

const dayOf = (t) => today(new Date(t));
export const pretty = (day, o = { weekday: "long", month: "long", day: "numeric" }) => new Date(day + "T12:00:00").toLocaleDateString(undefined, o);

// Quests that belong to a day: dealt there, or finished there.
export function questsOn(s, day) {
  const out = new Map();
  (s.deals[day] || []).forEach((id) => s.quests[id] && out.set(id, s.quests[id]));
  Object.values(s.quests).forEach((q) => q.status === "done" && q.doneAt && dayOf(q.doneAt) === day && out.set(q.id, q));
  return [...out.values()];
}
const qDay = (q, s) => (q.status === "done" && q.doneAt ? dayOf(q.doneAt) : Object.keys(s.deals).find((d) => (s.deals[d] || []).includes(q.id)) || "");

// Every picture, by day: {src, label, qid?}.
export function photosByDay(s = get()) {
  const map = {};
  const add = (day, p) => day && (map[day] ||= []).push(p);
  for (const [day, j] of Object.entries(s.journal || {})) (j.photos || []).forEach((src, i) => add(day, { src, label: j.note || "Photo", kind: "day", day, i }));
  for (const q of Object.values(s.quests)) (q.photos || []).forEach((src, i) => add(qDay(q, s), { src, label: q.title, qid: q.id, kind: "quest", i }));
  return map;
}

export function openPhoto(p) {
  const { el, close } = sheet(`<div class="photoView"><img src="${esc(p.src)}" alt="${esc(p.label || "")}"><p>${esc(p.label || "")}</p><div class="row"><button class="btn ghost" id="pvDel">${icon("trash")} Delete photo</button><button class="btn primary" data-close>Close</button></div></div>`, { tall: true });
  $("[data-close]", el).onclick = close;
  $("#pvDel", el).onclick = () => {
    set((s) => {
      if (p.kind === "quest" && s.quests[p.qid]) s.quests[p.qid].photos = (s.quests[p.qid].photos || []).filter((x) => x !== p.src);
      else if (s.journal?.[p.day]) s.journal[p.day].photos = s.journal[p.day].photos.filter((x) => x !== p.src);
    });
    close();
    toast("Photo deleted");
    p.after?.();
  };
}

function addDayPhotos(day, srcs) {
  set((s) => {
    const j = ((s.journal ||= {})[day] ||= { note: "", photos: [] });
    j.photos.push(...srcs.filter(Boolean));
  });
}
function addQuestPhotos(id, srcs) {
  set((s) => {
    if (s.quests[id]) (s.quests[id].photos ||= []).push(...srcs.filter(Boolean));
  });
}

// Day photos use a camera input on phones; the same button opens the file picker on a computer.
const picker = (id, camera) => `<input type="file" accept="image/*" ${camera ? 'capture="environment"' : "multiple"} id="${id}" hidden>`;

export function openLogDay(day = today(), after = () => {}) {
  const isToday = day === today();
  const future = day > today();
  const { el, close } = sheet(`<div class="formSheet logSheet"><h2>Log <em>${isToday ? "today" : pretty(day, { weekday: "long", month: "short", day: "numeric" })}</em></h2><div id="logBody"></div></div>`, { tall: true, onClose: after });
  const body = $("#logBody", el);
  function draw() {
    const s = get();
    const qs = questsOn(s, day);
    const j = s.journal?.[day] || { note: "", photos: [] };
    body.innerHTML = `
      <p class="sub">${future ? "This day hasn't happened yet. You can add pictures and notes after." : "Tick what you did, add a picture to it, and anything else from the day."}</p>
      ${qs.length ? `<ul class="logQ">${qs.map((q) => `<li class="${q.status === "done" ? "done" : ""}" data-id="${q.id}">
        <button class="lgCk" data-ck="${q.id}" aria-pressed="${q.status === "done"}" aria-label="${q.status === "done" ? "Done" : "Mark done"}: ${esc(q.title)}" ${future || q.status === "done" ? "disabled" : ""}>${icon("check")}</button>
        <span class="lgT"><b>${esc(q.title)}</b><small>${q.status === "done" ? "Done" : q.status === "skipped" ? "Skipped" : future ? "Planned" : "Tap the tick if you did it"}</small>
          ${(q.photos || []).length ? `<span class="lgPh">${q.photos.map((p, i) => `<button class="thumb" data-pv="${q.id}:${i}" aria-label="Open photo"><img src="${p}" alt=""></button>`).join("")}</span>` : ""}</span>
        <label class="pill sm lgAdd" aria-label="Add a picture to ${esc(q.title)}">${icon("camera")}<input type="file" accept="image/*" multiple hidden data-qp="${q.id}"></label>
      </li>`).join("")}</ul>` : `<p class="tiny">No quests on this day. Add what you did below.</p>`}
      <div class="lkForm"><input id="lgNew" class="setIn" maxlength="100" placeholder="Something else I did…" aria-label="Something else I did"><button class="btn ghost" id="lgAddQ">${icon("plus")} Add</button></div>
      <h4 class="mini">The day in pictures</h4>
      <div class="lgDay">${j.photos.map((p, i) => `<button class="thumb big" data-dv="${i}" aria-label="Open photo"><img src="${p}" alt=""></button>`).join("")}
        <label class="addPh">${icon("camera")}<span>Take a photo</span>${picker("lgCam", true)}</label>
        <label class="addPh alt">${icon("plus")}<span>Choose photos</span>${picker("lgPick", false)}</label></div>
      <label class="field"><span>A line about today (optional)</span><textarea id="lgNote" rows="2" maxlength="280" placeholder="Met two people at the screening. One wants to see my cut.">${esc(j.note || "")}</textarea></label>
      <button class="btn primary wide" id="lgDone">Save</button>`;
    wire();
  }
  const files = async (input) => Promise.all([...input.files].map((f) => shrink(f)));
  function wire() {
    $$("[data-ck]", body).forEach(
      (b) =>
        (b.onclick = () => {
          const { gain } = markDone(b.dataset.ck);
          buzz("success");
          toast(`Planted +${gain} XP`, "good");
          draw();
        }),
    );
    $$("[data-qp]", body).forEach(
      (i) =>
        (i.onchange = async () => {
          addQuestPhotos(i.dataset.qp, await files(i));
          buzz("light");
          draw();
        }),
    );
    $$("[data-pv]", body).forEach((b) => {
      b.onclick = () => {
        const [id, k] = b.dataset.pv.split(":");
        const q = get().quests[id];
        openPhoto({ src: q.photos[+k], label: q.title, kind: "quest", qid: id, after: draw });
      };
    });
    $$("[data-dv]", body).forEach((b) => {
      b.onclick = () => openPhoto({ src: get().journal[day].photos[+b.dataset.dv], label: get().journal[day].note || "Photo", kind: "day", day, after: draw });
    });
    for (const id of ["lgCam", "lgPick"])
      $("#" + id, body).onchange = async (e) => {
        addDayPhotos(day, await files(e.target));
        buzz("light");
        draw();
      };
    $("#lgNote", body).onchange = (e) =>
      set((s) => {
        ((s.journal ||= {})[day] ||= { note: "", photos: [] }).note = e.target.value.trim();
      });
    const addQ = () => {
      const t = $("#lgNew", body).value.trim();
      if (!t) return $("#lgNew", body).focus();
      const q = questFromText(t, "explore");
      q.diff = "easy";
      q.why = "You did this and logged it.";
      addQuestOn(q, day);
      if (!future) markDone(q.id);
      buzz("success");
      draw();
    };
    $("#lgAddQ", body).onclick = addQ;
    $("#lgNew", body).onkeydown = (e) => e.key === "Enter" && addQ();
    $("#lgDone", body).onclick = () => {
      const note = $("#lgNote", body).value.trim();
      set((s) => {
        if (note || s.journal?.[day]) ((s.journal ||= {})[day] ||= { note: "", photos: [] }).note = note;
      });
      close();
      if (!openWrapped(day, { auto: true })) toast("Saved to your calendar", "good");
    };
  }
  draw();
}

// ---------- Calendar views ----------
const strip = (list, n = 4) => list.slice(0, n).map((p, i) => `<img src="${p.src}" alt="" data-i="${i}">`).join("");
const stateOf = (q) => (q.status === "done" ? "done" : q.status === "skipped" ? "skipped" : "open");

export function weekDays(sel) {
  const d = new Date(sel + "T12:00:00");
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, k) => today(new Date(d.getTime() + k * DAY)));
}

export function weekHTML(sel, s = get()) {
  const days = weekDays(sel);
  const pics = photosByDay(s);
  return `<section class="card calCard weekCard">
    <div class="calHead"><button class="iconBtn" id="prevW" aria-label="Previous week">${`<span class="flip">${icon("back")}</span>`}</button><b>${pretty(days[0], { month: "short", day: "numeric" })} to ${pretty(days[6], { month: "short", day: "numeric" })}</b><button class="iconBtn calNext" id="nextW" aria-label="Next week">${icon("back")}</button></div>
    <div class="weekList">${days
      .map((d) => {
        const qs = questsOn(s, d);
        const ph = pics[d] || [];
        const done = qs.filter((q) => q.status === "done").length;
        return `<button class="wkDay ${d === today() ? "now" : ""} ${d === sel ? "sel" : ""}" data-wd="${d}" aria-label="${pretty(d)}, ${qs.length} quests, ${ph.length} photos">
          <span class="wkDate"><b>${pretty(d, { weekday: "short" })}</b><small>${new Date(d + "T12:00:00").getDate()}</small></span>
          <span class="wkBody"><span class="wkQ">${qs.length ? `${done} of ${qs.length} done${qs[0] ? " · " + esc(qs[0].title.replace(/^Go to /, "").slice(0, 38)) : ""}` : "Nothing planned"}</span>
          ${ph.length ? `<span class="wkPh">${strip(ph, 4)}${ph.length > 4 ? `<em>+${ph.length - 4}</em>` : ""}</span>` : ""}</span>
        </button>`;
      })
      .join("")}</div></section>`;
}

export function dayHTML(sel, s = get()) {
  const qs = questsOn(s, sel);
  const ph = photosByDay(s)[sel] || [];
  const j = s.journal?.[sel];
  return `<section class="card calCard dayCard">
    <div class="calHead"><button class="iconBtn" id="prevD" aria-label="Previous day"><span class="flip">${icon("back")}</span></button><b>${pretty(sel)}</b><button class="iconBtn calNext" id="nextD" aria-label="Next day">${icon("back")}</button></div>
    ${ph.length ? `<div class="dayPics">${ph.map((p, i) => `<button class="thumb big" data-ph="${i}" aria-label="Open photo: ${esc(p.label)}"><img src="${p.src}" alt=""></button>`).join("")}</div>` : `<p class="tiny">No pictures yet for this day.</p>`}
    ${j?.note ? `<p class="dayNote">${esc(j.note)}</p>` : ""}
    ${qs.length ? `<ul class="qList">${qs.map((q) => `<li><button class="dqRow" data-q="${q.id}"><span class="dots"><i class="${stateOf(q)}"></i></span><span class="qt"><b>${esc(q.title)}</b><small>${stateOf(q) === "done" ? "Done" : stateOf(q) === "skipped" ? "Skipped" : "Open"}${(q.photos || []).length ? ` · ${q.photos.length} photo${q.photos.length === 1 ? "" : "s"}` : ""}</small></span></button></li>`).join("")}</ul>` : ""}
    <div class="dayActs"><button class="btn coral" id="logDay">${icon("camera")} Log this day</button>${qs.some((q) => q.status === "done") || ph.length || j?.note ? `<button class="pill" id="wrapDay">${icon("spark")} Day wrapped</button>` : ""}</div>
  </section>`;
}

export function wireCalViews(v, sel, mode, { setSel, setMode, rerender }) {
  const days = weekDays(sel);
  const shift = (n) => setSel(today(new Date(new Date(sel + "T12:00:00").getTime() + n * DAY)));
  if ($("#prevW", v)) {
    $("#prevW", v).onclick = () => (setSel(today(new Date(new Date(days[0] + "T12:00:00").getTime() - 7 * DAY))), rerender());
    $("#nextW", v).onclick = () => (setSel(today(new Date(new Date(days[0] + "T12:00:00").getTime() + 7 * DAY))), rerender());
  }
  if ($("#prevD", v)) {
    $("#prevD", v).onclick = () => (shift(-1), rerender());
    $("#nextD", v).onclick = () => (shift(1), rerender());
  }
  $$("[data-wd]", v).forEach((b) => (b.onclick = () => (setSel(b.dataset.wd), setMode("day"), rerender())));
  $$("[data-ph]", v).forEach((b) => {
    b.onclick = () => openPhoto({ ...(photosByDay()[sel] || [])[+b.dataset.ph], after: rerender });
  });
  $("#logDay", v) && ($("#logDay", v).onclick = () => openLogDay(sel, rerender));
  $("#wrapDay", v) && ($("#wrapDay", v).onclick = () => openWrapped(sel));
}
