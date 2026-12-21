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
import { openPictures } from "./pics.js";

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

export function renderVision(v) {
  const s = get();
  const tiles = tilesOf(s);
  const m = s.manifest || {};
  const entries = Object.entries(m).sort(([a], [b]) => b.localeCompare(a));
  const pins = [...s.pins].sort((a, b) => b.at - a.at);
  const doneFor = (p) => Object.values(s.quests).filter((q) => q.pinId === p.id && q.status === "done").length;
  v.innerHTML = `
  <header class="pageHead"><p class="eyebrow">Vision board</p><h1>See it. Say it. <em>Do it.</em></h1><p class="sub">Pin what you want, write it as if it's already true, and look at it every day. Each goal keeps a plan, so it turns into quests.</p></header>
  <section class="card callIn">
    <p class="eyebrow">Today I'm calling in…</p>
    <div class="ciRow"><input id="ciIn" maxlength="140" value="${esc(m[today()] || "")}" placeholder="${esc(starters(s)[0])}" aria-label="What I'm calling in today"><button class="btn primary" id="ciSave">${m[today()] ? "Update" : "Save"}</button></div>
    <div class="ciFoot"><button class="btn coral" id="vizGo">${icon("spark")} Visualize · 30 sec</button><small>${entries.length ? `${entries.length} day${entries.length === 1 ? "" : "s"} manifested` : "One line a day counts for your streak"}</small></div>
    ${entries.length ? `<ul class="ciList">${entries.slice(0, 4).map(([d, t]) => `<li><b>${esc(t)}</b><small>${ago(d)}</small></li>`).join("")}</ul>` : ""}
  </section>
  <div class="vHead"><h2>Your board</h2><div class="vBtns"><button class="pill" id="vPics">${icon("camera")} Find pictures</button><button class="pill strong" id="addTile">${icon("plus")} Add to board</button></div></div>
  ${tiles.some((t) => t.type === "photo") ? "" : `<section class="card picPrompt"><div><b>Put your goals in pictures</b><p class="sub">Clover finds photos for the look and feel of each goal. Pick the ones that make you feel it, and they play in your 30-second visualization.</p></div><button class="btn coral" id="vPics2">${icon("camera")} Find pictures</button></section>`}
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
  $("#vizGo", v).onclick = () => openVisualize();
  $("#addTile", v).onclick = () => openAddTile(sec, () => renderVision(v));
  $("#vPics", v).onclick = () => openPictures(() => renderVision(v));
  if ($("#vPics2", v)) $("#vPics2", v).onclick = () => openPictures(() => renderVision(v));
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
