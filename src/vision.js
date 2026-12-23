// The vision board. See it, say it, do it:
// - a collage of photos, words and goals (tap one to edit, resize or move it)
// - "I'm calling in…": one present-tense line a day, which also counts for your streak
// - a 30-second visualisation that walks through your board
// - each goal keeps its plan (best outcome, what gets in the way, if-then) and can become today's quest
import { get, set, uid, today, award, addXP, XP } from "./store.js";
import { questFromText } from "./engine.js";
import { esc, icon, glyph, $, $$, buzz, toast, sheet } from "./ui.js";
import { openQuest, go, logManifest } from "./app.js";
import { openPin, downscale } from "./views.js";
import { openPictures, lookFor } from "./pics.js";
import { apiBase } from "./clover.js";
import { loadMeditation } from "./data.js";
import { aboutForAI } from "./about.js";
import { detect } from "./engine.js";

const COLORS = [
  ["butter", "#FFD966"],
  ["peach", "#FFAD87"],
  ["mint", "#8EDDB8"],
  ["peri", "#A9B8FF"],
  ["lilac", "#D4B8FF"],
];
const SIZES = [
  ["s", "Small"],
  ["m", "Medium"],
  ["l", "Large"],
];
const ago = (d) => {
  const n = Math.round((Date.parse(today() + "T12:00:00") - Date.parse(d + "T12:00:00")) / 86400000);
  return n <= 0 ? "Today" : n === 1 ? "Yesterday" : `${n} days ago`;
};

// Present-tense starters, so the first tile is one tap.
function starters(s) {
  const g = (s.profile.goal || "").trim().replace(/[.!]+$/, "");
  const lane = (s.profile.lane || "").trim();
  return [
    g ? `It's already happening: ${g.charAt(0).toLowerCase() + g.slice(1)}.` : "I'm already becoming who I want to be.",
    "I show my work and the right people notice it.",
    "Every small step I take opens a door.",
    "I am easy to say yes to.",
    lane ? `I'm known for ${lane}.` : "I follow through, and it shows.",
  ];
}

function tilesOf(s) {
  const own = (s.board || []).map((t) => ({ ...t, own: true }));
  const goals = s.pins.map((p) => ({ id: "pin-" + p.id, type: p.img ? "photo" : "goal", img: p.img, text: p.wish, pin: p, size: "m", sample: p.sample }));
  return [...own, ...goals];
}

const tileHTML = (t) => {
  const mark = t.sample ? '<em class="sTag">Sample</em>' : "";
  if (t.type === "photo") return `<article class="vTile photo ${t.size}" data-t="${t.id}" tabindex="0" role="button" aria-label="${esc(t.text || "Photo")}"><img src="${t.img}" alt="">${t.text ? `<p>${esc(t.text)}</p>` : ""}${mark}</article>`;
  if (t.type === "word") return `<article class="vTile word k-${t.color || "butter"} ${t.size}" data-t="${t.id}" tabindex="0" role="button"><p>${esc(t.text)}</p></article>`;
  return `<article class="vTile goal ${t.size}" data-t="${t.id}" tabindex="0" role="button"><span>${icon("star")}</span><b>${esc(t.text)}</b><small>Goal with a plan</small>${mark}</article>`;
};

// A new board fills itself: pictures for each goal's look and feel, and each goal as words.
// AI-written manifestation statements (per goal) and feeling words, once a week.
let writing = false;
async function loadManifest(force = false) {
  const s = get();
  const goals = (s.profile.goals || []).filter((g) => g.on !== false).map((g) => g.text);
  if (writing || !goals.length) return null;
  if (!force && s.manifestations && Date.now() - s.manifestations.at < 7 * 864e5 && s.manifestations.key === goals.join("|")) return s.manifestations;
  writing = true;
  try {
    const r = await fetch(apiBase() + "/api/manifest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: s.profile.name, goals, answers: (s.profile.answers || []).slice(0, 14), about: aboutForAI() }), signal: AbortSignal.timeout(40000) });
    const j = await r.json();
    if (j.goals?.length) set((st) => void (st.manifestations = { at: Date.now(), key: goals.join("|"), goals: j.goals, words: j.words || [] }));
  } catch {}
  writing = false;
  return get().manifestations || null;
}
let filling = false;
async function autoFill(after) {
  const s = get();
  if (filling || s.boardAuto || (s.board || []).some((t) => t.type === "photo")) return;
  const goals = (s.profile.goals || []).filter((g) => g.on !== false).slice(0, 3);
  if (!goals.length && !s.profile.goal) return;
  filling = true;
  const man = await loadManifest();
  const rows = goals.length ? goals : [{ text: s.profile.goal, domain: s.profile.domain }];
  const tiles = [];
  const sizes = ["l", "m", "s", "m"];
  for (const g of rows) {
    const dom = g.domain && g.domain !== "general" ? g.domain : detect(g.text).domain;
    const qs = lookFor(dom).slice(0, 2);
    for (const q of qs) {
      try {
        const r = await fetch(`${apiBase()}/api/images?q=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(15000) });
        const j = r.ok ? await r.json() : null;
        for (const p of (j?.items || []).slice(0, 2))
          tiles.push({ id: uid(), at: Date.now(), size: sizes[tiles.length % 4], type: "photo", img: p.thumb, full: p.full, text: "", credit: [p.by && `Photo: ${p.by}`, p.source].filter(Boolean).join(" · "), creditUrl: p.page || "", auto: true });
      } catch {}
    }
    const line = man?.goals?.find((x) => x.goal.toLowerCase() === g.text.toLowerCase())?.statements?.[0] || man?.goals?.[rows.indexOf(g)]?.statements?.[0];
    tiles.push({ id: uid(), at: Date.now(), size: "m", type: "word", color: ["butter", "mint", "peri", "peach", "lilac"][tiles.length % 5], text: line || present(g.text), auto: true });
  }
  for (const [k, w] of (man?.words || []).slice(0, 3).entries()) tiles.push({ id: uid(), at: Date.now(), size: "s", type: "word", color: ["lilac", "sky", "mint"][k % 3], text: w, auto: true });
  filling = false;
  if (!tiles.some((t) => t.type === "photo")) return set((st) => void (st.boardAutoTried = Date.now()));
  // Words between pictures, like a real board.
  const photos = tiles.filter((t) => t.type === "photo"), words = tiles.filter((t) => t.type === "word");
  const mixed = [];
  while (photos.length || words.length) {
    mixed.push(...photos.splice(0, 2));
    if (words.length) mixed.push(words.shift());
  }
  set((st) => {
    (st.board ||= []).push(...mixed);
    st.boardAuto = true;
  });
  after();
}
const present = (g = "") => {
  const t = g.trim().replace(/[.!]+$/, "");
  const m = t.match(/^(?:i\s+)?(?:want|need|would like|hope|plan)\s+to\s+(.+)$/i);
  const core = (m ? m[1] : t).replace(/^become\s+/i, "being ").replace(/^be\s+/i, "being ");
  return `I'm ${core.charAt(0).toLowerCase() + core.slice(1)}`.replace(/^I'm being /, "I'm ");
};

function manifestHTML(s) {
  const m = s.manifestations;
  if (!m?.goals?.length) return writing ? `<section class="card manifest"><h2>Your manifestations</h2><p class="sub">Writing them for you…</p></section>` : "";
  return `<section class="card manifest"><h2>Your manifestations</h2>
    <p class="sub">Read them slowly, out loud if you can. Say each one like it's already true.</p>
    ${m.goals.map((g) => `<div class="mfGoal"><h3>${esc(g.goal)}</h3><ul>${g.statements.map((t) => `<li><button class="mfLine" data-mf="${esc(t)}">${esc(t)}</button></li>`).join("")}</ul></div>`).join("")}
    ${m.words?.length ? `<p class="mfWords">${m.words.map(esc).join(" · ")}</p>` : ""}
    <div class="row"><button class="btn ghost" id="mfNew">${icon("refresh")} Write new ones</button></div>
    <p class="tiny">Tap a line to make it today's calling-in.</p></section>`;
}

export function renderVision(v) {
  const s = get();
  if (!s.manifestations && (s.profile.goals || []).length && !writing) loadManifest().then((m) => m && renderVision(v));
  if (!s.boardAuto && !(s.board || []).some((t) => t.type === "photo") && !(s.boardAutoTried > Date.now() - 3600e3)) autoFill(() => renderVision(v));
  const tiles = tilesOf(s);
  const m = s.manifest || {};
  const entries = Object.entries(m).sort(([a], [b]) => b.localeCompare(a));
  const pins = [...s.pins].sort((a, b) => b.at - a.at);
  const doneFor = (p) => Object.values(s.quests).filter((q) => q.pinId === p.id && q.status === "done").length;
  v.innerHTML = `
  <header class="pageHead"><h1>Vision board</h1><p class="sub">What you want, and the plan that turns it into quests.</p></header>
  <section class="card callIn">
    <p class="eyebrow">Today I'm calling in…</p>
    <div class="ciRow"><input id="ciIn" maxlength="140" value="${esc(m[today()] || "")}" placeholder="${esc(starters(s)[0])}" aria-label="What I'm calling in today"><button class="btn primary" id="ciSave">${m[today()] ? "Update" : "Save"}</button></div>
    <div class="ciFoot"><button class="btn coral" id="vizGo">${icon("spark")} Guided meditation · 4 min</button><small>${entries.length ? `${entries.length} day${entries.length === 1 ? "" : "s"} manifested` : "One line a day counts for your streak"}</small></div>
    ${entries.length ? `<ul class="ciList">${entries.slice(0, 4).map(([d, t]) => `<li><b>${esc(t)}</b><small>${ago(d)}</small></li>`).join("")}</ul>` : ""}
  </section>
  ${manifestHTML(s)}
  <div class="vHead"><h2>Your board</h2><div class="vBtns"><button class="pill" id="vPics">${icon("search")} From Unsplash</button><label class="pill">${icon("camera")} My photos<input type="file" accept="image/*" multiple id="vOwn" hidden></label><button class="pill strong" id="addTile">${icon("plus")} Words or goal</button></div></div>
  ${tiles.some((t) => t.type === "photo") ? "" : `<p class="sub">${filling ? "Filling your board with pictures for your goals…" : ""}</p>`}
  ${
    tiles.length
      ? `<div class="vBoard">${tiles.map(tileHTML).join("")}</div>`
      : `<div class="emptyCta"><p>Your board is empty. Start with one line, then add photos and goals.</p><div class="chips">${starters(s).slice(0, 3).map((t, k) => `<button class="chip" data-st="${k}">${esc(t)}</button>`).join("")}</div></div>`
  }
  ${pins.length ? `<h2 class="vH2">Goals with a plan</h2><p class="sub vSub">A wish becomes real when it has a plan. Each goal here keeps three things: the best outcome, what could get in your way, and an if-then for when it does. Tap a goal to edit it, or press "Make today's quest" for one small step toward it.</p><div class="dreams">${pins.map((p) => `<article class="dream">
      <div class="dTop" ${p.img ? `style="background-image:url('${p.img}')"` : ""}><span class="dEm">${p.img ? "" : glyph(p.emoji || "star")}</span>${p.evidence?.length ? `<span class="dWon">${icon("check")} Came true in part</span>` : ""}${p.sample ? '<em class="sTag">Sample</em>' : ""}</div>
      <div class="dBody"><h3>${esc(p.wish)}</h3><dl>
        <div><dt>Best outcome</dt><dd>${esc(p.outcome || "Add one")}</dd></div>
        <div><dt>What gets in the way</dt><dd>${esc(p.obstacle || "Name it")}</dd></div>
        <div><dt>If-then plan</dt><dd>${esc(p.plan || "If ___, then I ___")}</dd></div></dl>
        <p class="dProg">${doneFor(p)} quest${doneFor(p) === 1 ? "" : "s"} done toward this${p.evidence?.length ? ` · ${p.evidence.length} win` : ""}</p>
        <div class="acts"><button class="pill strong" data-q="${p.id}">${icon("spark")} Make today's quest</button><button class="iconBtn" data-e="${p.id}" aria-label="Edit goal" title="Edit">${icon("edit")}</button></div></div></article>`).join("")}</div>` : ""}
  <p class="tiny center">Wishing alone doesn't move things. The plan and the small quests do.</p><div class="spacer"></div>`;

  const sec = s.profile.sectors[0] || "career";
  $("#ciSave", v).onclick = () => {
    const t = $("#ciIn", v).value.trim() || $("#ciIn", v).placeholder;
    logManifest(t);
    buzz("success");
    toast("Counted for your streak +5 XP", "good");
    renderVision(v);
  };
  $("#vizGo", v).onclick = () => openMeditation();
  $$("[data-mf]", v).forEach((b) => (b.onclick = () => {
    const t = b.dataset.mf;
    set((s) => void ((s.manifest ||= {})[today()] = t));
    buzz("success");
    toast("Today's calling-in is set", "good");
    renderVision(v);
  }));
  $("#mfNew", v) && ($("#mfNew", v).onclick = async () => {
    $("#mfNew", v).disabled = true;
    await loadManifest(true);
    renderVision(v);
  });
  $("#addTile", v).onclick = () => openAddTile(sec, () => renderVision(v));
  $("#vPics", v).onclick = () => openPictures(() => renderVision(v));
  $("#vOwn", v).onchange = async (e) => {
    const imgs = (await Promise.all([...e.target.files].slice(0, 12).map((f) => downscale(f)))).filter(Boolean);
    imgs.forEach((img, k) => addTile({ type: "photo", img, text: "", size: ["m", "l", "s"][k % 3] }));
    buzz("success");
    renderVision(v);
  };
  $$("[data-st]", v).forEach((b) => (b.onclick = () => (addTile({ type: "word", text: starters(get())[+b.dataset.st], color: "butter", size: "m" }), renderVision(v))));
  $$(".vTile", v).forEach((el) => {
    const open = () => {
      const t = tilesOf(get()).find((x) => x.id === el.dataset.t);
      if (!t) return;
      if (t.pin) openPin(t.pin, sec);
      else openTile(t, () => renderVision(v));
    };
    el.onclick = open;
    el.onkeydown = (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), open());
  });
  $$("[data-q]", v).forEach((b) => {
    b.onclick = () => {
      const p = get().pins.find((x) => x.id === b.dataset.q);
      const q = questFromText(p.plan ? `If-then: ${p.plan}` : `One small step toward “${p.wish}”`, "show");
      q.why = `From your vision board: “${p.wish}”. What gets in the way: ${p.obstacle || "not named yet"}.`;
      q.pinId = p.id;
      set((st) => {
        st.quests[q.id] = q;
        (st.deals[today()] ||= []).push(q.id);
        award(st, "dreamer");
        addXP(st, XP.pin || 5);
      });
      buzz("success");
      toast("Added to today's quests", "good");
      openQuest(q.id);
    };
  });
  $$("[data-e]", v).forEach((b) => (b.onclick = () => openPin(get().pins.find((x) => x.id === b.dataset.e), sec)));
}

function addTile(t) {
  set((st) => void (st.board ||= []).push({ id: uid(), at: Date.now(), size: "m", ...t }));
}

function openAddTile(sec, after) {
  const s = get();
  const { el, close } = sheet(`<div class="formSheet vAdd"><h2>Add to your <em>board</em></h2>
    <div class="vTabs"><button class="on" data-tab="word">${icon("write")} Words</button><button data-tab="photo">${icon("camera")} Photo</button><button data-tab="goal">${icon("target")} Goal with a plan</button></div>
    <div class="vPane" data-pane="word">
      <label class="field"><span>Write it as if it's already true</span><textarea id="vtW" rows="3" maxlength="140" placeholder="${esc(starters(s)[1])}"></textarea></label>
      <div class="chips">${starters(s).map((t, k) => `<button class="chip" data-s="${k}">${esc(t)}</button>`).join("")}</div>
      <div class="swatches" role="radiogroup" aria-label="Colour">${COLORS.map(([k, c], i) => `<button type="button" class="${i === 0 ? "on" : ""}" data-c="${k}" style="background:${c}" aria-label="${k}"></button>`).join("")}</div>
      <button class="btn primary wide" id="vtAdd">Add words</button>
    </div>
    <div class="vPane" data-pane="photo" hidden>
      <button class="btn coral wide" id="vtFind">${icon("camera")} Find pictures for my goals</button>
      <p class="tiny center">or use your own</p>
      <label class="photoDrop" id="vtDrop"><span>${icon("plus")} Choose a photo</span><input type="file" accept="image/*" id="vtImg" hidden></label>
      <label class="field"><span>Caption (optional)</span><input id="vtCap" maxlength="80" placeholder="Premiere night"></label>
      <button class="btn primary wide" id="vtPhoto" disabled>Add photo</button>
    </div>
    <div class="vPane" data-pane="goal" hidden>
      <p class="sub">A goal keeps its own plan: best outcome, what gets in the way, an if-then. It can become today's quest.</p>
      <button class="btn primary wide" id="tGoal">Add a goal with a plan</button>
    </div></div>`, { tall: true });
  let color = "butter";
  let img = "";
  $$("[data-tab]", el).forEach((b) => (b.onclick = () => {
    $$("[data-tab]", el).forEach((x) => x.classList.toggle("on", x === b));
    $$(".vPane", el).forEach((p) => (p.hidden = p.dataset.pane !== b.dataset.tab));
  }));
  $$("[data-s]", el).forEach((b) => (b.onclick = () => ($("#vtW", el).value = starters(get())[+b.dataset.s])));
  $$("[data-c]", el).forEach((b) => (b.onclick = () => ((color = b.dataset.c), $$("[data-c]", el).forEach((x) => x.classList.toggle("on", x === b)))));
  $("#vtAdd", el).onclick = () => {
    const t = $("#vtW", el).value.trim();
    if (!t) return $("#vtW", el).focus();
    addTile({ type: "word", text: t, color });
    buzz("success");
    close();
    after();
  };
  $("#vtImg", el).onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    img = await downscale(f);
    $("#vtDrop", el).classList.add("has");
    $("#vtDrop", el).innerHTML = `<img src="${img}" alt=""><input type="file" accept="image/*" id="vtImg" hidden>`;
    $("#vtPhoto", el).disabled = false;
  };
  $("#vtPhoto", el).onclick = () => {
    if (!img) return;
    addTile({ type: "photo", img, text: $("#vtCap", el).value.trim() });
    buzz("success");
    close();
    after();
  };
  $("#tGoal", el).onclick = () => (close(), openPin(null, sec));
  $("#vtFind", el).onclick = () => (close(), openPictures(after));
}

function openTile(t, after) {
  const { el, close } = sheet(`<div class="formSheet"><h2>Edit <em>tile</em></h2>
    ${t.type === "photo" ? `<div class="photoDrop has"><img src="${esc(t.img)}" alt=""></div>${t.credit ? `<p class="tiny">${esc(t.credit)}${t.creditUrl ? ` · <a data-href="${esc(t.creditUrl)}" role="link" tabindex="0">source</a>` : ""}</p>` : ""}` : ""}
    <label class="field"><span>${t.type === "photo" ? "Caption" : "Words"}</span><textarea id="etT" rows="2" maxlength="140">${esc(t.text || "")}</textarea></label>
    <h4 class="mini">Size</h4><div class="chips" id="etS">${SIZES.map(([k, l]) => `<button class="chip ${t.size === k ? "on" : ""}" data-v="${k}">${l}</button>`).join("")}</div>
    ${t.type === "word" ? `<div class="swatches" id="etC">${COLORS.map(([k, c]) => `<button type="button" class="${t.color === k ? "on" : ""}" data-c="${k}" style="background:${c}" aria-label="${k}"></button>`).join("")}</div>` : ""}
    <div class="rowBtns"><button class="btn ghost" id="etL">${icon("back")} Earlier</button><button class="btn ghost" id="etR">Later ${icon("arrow")}</button></div>
    <button class="btn primary wide" id="etSave">Save</button>
    <button class="textBtn danger" id="etDel">${icon("trash")} Remove from board</button></div>`);
  let size = t.size;
  let color = t.color;
  $$("#etS .chip", el).forEach((b) => (b.onclick = () => ((size = b.dataset.v), $$("#etS .chip", el).forEach((x) => x.classList.toggle("on", x === b)))));
  $$("#etC [data-c]", el).forEach((b) => (b.onclick = () => ((color = b.dataset.c), $$("#etC [data-c]", el).forEach((x) => x.classList.toggle("on", x === b)))));
  const move = (d) => {
    set((st) => {
      const a = st.board;
      const i = a.findIndex((x) => x.id === t.id);
      const j = i + d;
      if (i < 0 || j < 0 || j >= a.length) return;
      [a[i], a[j]] = [a[j], a[i]];
    });
    close();
    after();
  };
  $("#etL", el).onclick = () => move(-1);
  $("#etR", el).onclick = () => move(1);
  $("#etSave", el).onclick = () => {
    set((st) => Object.assign(st.board.find((x) => x.id === t.id), { text: $("#etT", el).value.trim(), size, color }));
    close();
    after();
  };
  $("#etDel", el).onclick = () => {
    set((st) => void (st.board = st.board.filter((x) => x.id !== t.id)));
    close();
    after();
  };
}

// 30 seconds with your board: one tile at a time, then it counts.
function openVisualize() {
  const s = get();
  const all = tilesOf(s).sort(() => Math.random() - 0.5);
  // Pictures lead; words fill in between so each picture is paired with a line.
  const pics = all.filter((t) => t.type === "photo");
  const rest = all.filter((t) => t.type !== "photo");
  const tiles = [];
  while (tiles.length < 5 && (pics.length || rest.length)) {
    if (pics.length) tiles.push(pics.shift());
    if (tiles.length < 5 && rest.length) tiles.push(rest.shift());
  }
  if (!tiles.length) return toast("Add one line or photo first", "info");
  const per = 6;
  let k = 0;
  let left = tiles.length * per;
  const total = left;
  const show = (t) => (t.type === "photo" ? `<img src="${esc(t.img)}" alt=""><p>${esc(t.text || "")}</p>${t.credit ? `<small class="vCredit">${esc(t.credit)}</small>` : ""}` : `<p class="big">${esc(t.text)}</p>`);
  const { el, close } = sheet(`<div class="visSheet"><p class="eyebrow">Breathe in. Picture it as already true.</p><div class="visStage" id="vs">${show(tiles[0])}</div><div class="visBar"><i id="vb"></i></div><p class="tiny" id="vt">${left}s</p><button class="btn coral wide" id="vDone" hidden>I felt it ${icon("check")}</button><button class="textBtn" id="vSkip">Close</button></div>`, { tall: true, cls: "visWrap", onClose: () => clearInterval(timer) });
  const timer = setInterval(() => {
    left--;
    $("#vt", el).textContent = left > 0 ? `${left}s` : "";
    $("#vb", el).style.width = `${((total - left) / total) * 100}%`;
    const nk = Math.min(tiles.length - 1, Math.floor((total - left) / per));
    if (nk !== k && left > 0) {
      k = nk;
      const st = $("#vs", el);
      st.classList.remove("in");
      void st.offsetWidth;
      st.innerHTML = show(tiles[k]);
      st.classList.add("in");
    }
    if (left <= 0) {
      clearInterval(timer);
      $("#vDone", el).hidden = false;
      $("#vSkip", el).hidden = true;
    }
  }, 1000);
  $("#vSkip", el).onclick = close;
  $("#vDone", el).onclick = () => {
    logManifest(tiles[0].text || "my vision");
    buzz("success");
    toast("Counted for your streak +5 XP", "good");
    close();
    go("board");
  };
}

// A guided meditation written for this person: their goals, their field, their city, lived as already true.
// Read at your own pace, or have it read aloud; the board's pictures drift behind the words.
const fallbackMeditation = (s) => {
  const g = (s.profile.goals || []).filter((x) => x.on !== false).map((x) => x.text);
  const city = s.profile.city ? s.profile.city.split(",")[0] : "your city";
  const main = present(g[0] || s.profile.goal || "living the life I want").replace(/^I'm /, "");
  return {
    title: "A day in the life you're building",
    paragraphs: [
      "Close your eyes if you can. Breathe in for four, hold for a moment, and let it go slowly. Again. One more time, and let your shoulders drop.",
      `It's morning in ${city}, some time from now. You wake up and, before you check anything, you remember: you're ${main}. Not someday. Now. Notice how that sits in your chest.`,
      "You get ready without rushing. The work ahead of you today is work you chose, and the people you'll see are people who know what you do and want you there.",
      g[1] ? `On the way you think about the other things that came together too: ${g.slice(1).map((x) => present(x).replace(/^I'm /, "")).join(", and ")}. They happened the same way, one small step and one conversation at a time.` : "You think back to the small steps that got you here: the emails you almost didn't send, the rooms you almost didn't walk into. Each one mattered.",
      "Later, someone you admire shakes your hand and says your name like they already know it. You feel steady, not surprised. You were ready for this.",
      "In the evening you look back on the day. Hear the sounds around you, feel the light changing, and let yourself be proud. This is ordinary now, and it is exactly what you wanted.",
      "Carry one thing into today: the next small step is enough. Breathe in. Breathe out. Once more. When you're ready, open your eyes.",
    ],
    mantra: "The next small step is enough.",
  };
};

async function openMeditation() {
  const s = get();
  const pics = tilesOf(s).filter((t) => t.type === "photo").map((t) => t.full || t.img);
  const { el, close } = sheet(`<div class="medSheet"><div class="medBg"></div><div class="medIn"><p class="medTop" id="mdTop">Writing today's meditation for you…</p><h2 id="mdT"></h2><div class="medText" id="mdP"></div>
    <div class="medBar"><i id="mdBar"></i></div>
    <div class="medBtns"><button class="btn ghost" id="mdVoice">${icon("chat")} Read it to me</button><button class="btn primary" id="mdNext">Next</button></div></div></div>`, { tall: true, cls: "medWrap", onClose: () => (speechSynthesis?.cancel?.(), clearInterval(bgT)) });
  let bgK = 0;
  const bg = $(".medBg", el);
  const nextBg = () => pics.length && (bg.style.backgroundImage = `url("${pics[bgK++ % pics.length]}")`);
  nextBg();
  const bgT = setInterval(nextBg, 9000);
  const m = (await loadMeditation()) || fallbackMeditation(s);
  let k = 0;
  let voice = false;
  const speak = () => {
    if (!voice || !("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(m.paragraphs[k]);
    u.rate = 0.86;
    u.pitch = 0.95;
    u.onend = () => voice && k < m.paragraphs.length - 1 && setTimeout(() => (k++, draw()), 1800);
    speechSynthesis.speak(u);
  };
  const draw = () => {
    $("#mdTop", el).textContent = `${k + 1} of ${m.paragraphs.length}`;
    $("#mdT", el).textContent = k === 0 ? m.title : "";
    const p = $("#mdP", el);
    p.classList.remove("in");
    void p.offsetWidth;
    p.textContent = m.paragraphs[k];
    p.classList.add("in");
    $("#mdBar", el).style.width = `${((k + 1) / m.paragraphs.length) * 100}%`;
    $("#mdNext", el).textContent = k < m.paragraphs.length - 1 ? "Next" : "I felt it";
    speak();
  };
  $("#mdVoice", el).hidden = !("speechSynthesis" in window);
  $("#mdVoice", el).onclick = () => {
    voice = !voice;
    $("#mdVoice", el).textContent = voice ? "Stop reading" : "Read it to me";
    voice ? speak() : speechSynthesis.cancel();
  };
  $("#mdNext", el).onclick = () => {
    if (k < m.paragraphs.length - 1) return (k++, draw());
    voice = false;
    logManifest(m.mantra || "my vision");
    buzz("success");
    toast("Counted for your streak +5 XP", "good");
    close();
    go("board");
  };
  draw();
}
