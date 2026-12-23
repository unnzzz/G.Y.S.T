// Every luck channel from the Luckmaxxing playbook, the 3-week channel test,
// the hidden ecosystem, flyer reading and the 3-sentence outreach formula.
import { get, set, today, uid } from "./store.js";
import { questFromText, KINDS } from "./engine.js";
import { channels, types, sourceLabel, laneOf, linkFor, ecosystem, scenarios } from "./catalog.js";
import { esc, icon, $, $$, buzz, toast, sheet, openLink } from "./ui.js";
import { openQuest, rerender } from "./app.js";
import { aiStatus, apiBase } from "./clover.js";

const MOVE_KIND = { Ask: "ask", Show: "show", "Show up": "show_up", Apply: "apply", Give: "give", Explore: "explore" };
const TYPE_ICON = { online: "chat", rooms: "ticket", institutions: "museum", feeds: "video", platforms: "briefcase", outreach: "mail", hubs: "city" };
const TEST_DAYS = 21;
const DAY = 86400000;

const ctx = () => {
  const p = get().profile;
  return { city: p.city, goal: p.goal || (p.goals || [])[0]?.text || "" };
};
function addQuest(q) {
  set((st) => {
    st.quests[q.id] = q;
    (st.deals[today()] ||= []).push(q.id);
  });
  buzz("success");
  toast("Added to today's quests", "good");
}
function channelQuest(ch) {
  const q = questFromText(ch.title, MOVE_KIND[ch.move] || "explore");
  q.channelId = ch.id;
  q.why = `From your channel library: ${ch.name}.`;
  q.steps = [ch.tip, "Do the smallest version today", "Log who or what you found"].filter(Boolean);
  const link = linkFor(ch, ctx());
  if (link) q.link = link;
  return q;
}

// ---------- 3-week channel tests ----------
export const activeTests = (s = get()) => (s.tests || []).filter((t) => !t.endedAt);
export function bumpTest(s, channelId, field) {
  if (channelId == null) return;
  const t = (s.tests || []).find((x) => x.chId === channelId && !x.endedAt);
  if (t) t[field] = (t[field] || 0) + 1;
}
function verdict(t) {
  const day = Math.min(TEST_DAYS, Math.floor((Date.now() - t.start) / DAY) + 1);
  const rate = t.attempts ? t.convos / t.attempts : 0;
  if (day < TEST_DAYS)
    return { day, label: `Day ${day} of ${TEST_DAYS}`, tone: "", text: t.attempts ? `${t.attempts} tries, ${t.convos} conversations so far.` : "Try it at least twice a week." };
  if (t.convos >= 2 || rate >= 0.2) return { day, label: "Keep it", tone: "good", text: "This channel starts real conversations. Make it a regular." };
  if (t.convos) return { day, label: "Tweak it", tone: "", text: "Some life here. Change one thing (time, place, message) and run it again." };
  return { day, label: "Drop it", tone: "bad", text: "Three weeks, no conversations. Free that time for a new channel." };
}
export function testsCard(s = get()) {
  const live = activeTests(s);
  const ended = (s.tests || []).filter((t) => t.endedAt).slice(-3).reverse();
  const row = (t) => {
    const v = verdict(t);
    return `<div class="tRow"><div class="tTop"><b>${esc(t.name)}</b><span class="tag ${v.tone}">${v.label}</span></div>
      <div class="tMeters"><span>Tries<b>${t.attempts || 0}</b></span><span>Conversations<b>${t.convos || 0}</b></span><span class="tDays"><i style="width:${(v.day / TEST_DAYS) * 100}%"></i></span></div>
      <p class="tiny">${v.text}</p>
      <div class="chips"><button class="chip" data-ta="${t.id}">${icon("plus")} I tried it</button><button class="chip" data-tc="${t.id}">${icon("chat")} Got a conversation</button><button class="chip" data-te="${t.id}">${icon("check")} ${v.day >= TEST_DAYS ? "Finish test" : "Stop test"}</button></div></div>`;
  };
  return `<section class="card testsCard">
    <h3>${icon("target")} Channel tests</h3>
    <p class="sub">${live.length ? "Three weeks each, then keep, tweak or drop it." : "Test a channel for three weeks and let the numbers decide."}</p>
    ${live.map(row).join("")}
    ${ended.length ? `<h4 class="mini">Finished</h4><ul class="tDone">${ended.map((t) => `<li><b>${esc(t.name)}</b><small>${t.attempts || 0} tries · ${t.convos || 0} conversations · ${esc(t.result || "")}</small></li>`).join("")}</ul>` : ""}
  </section>`;
}
export function wireTests(v, redraw) {
  const upd = (id, fn) => {
    set((st) => {
      fn((st.tests || []).find((t) => t.id === id));
    });
    buzz("light");
    redraw();
  };
  $$("[data-ta]", v).forEach((b) => (b.onclick = () => upd(b.dataset.ta, (t) => t.attempts++)));
  $$("[data-tc]", v).forEach((b) => (b.onclick = () => upd(b.dataset.tc, (t) => t.convos++)));
  $$("[data-te]", v).forEach(
    (b) =>
      (b.onclick = () =>
        upd(b.dataset.te, (t) => {
          t.result = verdict(t).day >= TEST_DAYS ? verdict(t).label : "Stopped early";
          t.endedAt = Date.now();
        })),
  );
  $$("[data-lib]", v).forEach((b) => (b.onclick = () => openLibrary({ onClose: redraw })));
}
function startTest(ch) {
  if (activeTests().some((t) => t.chId === ch.id)) return toast("Already testing that one");
  if (activeTests().length >= 3) return toast("Three tests at a time keeps them honest. Finish one first.");
  set((st) => {
    (st.tests ||= []).push({ id: uid(), chId: ch.id, name: ch.name, start: Date.now(), attempts: 0, convos: 0 });
  });
  addQuest(channelQuest(ch));
  toast(`Testing “${ch.name}” for 3 weeks`, "good");
}

// ---------- Channel library ----------
export function openLibrary({ onClose } = {}) {
  const c = ctx();
  const lane = laneOf(c.goal);
  let filter = "mine";
  let qtxt = "";
  const eco = ecosystem[lane] || ecosystem.all;
  const { el, close } = sheet(
    `<div class="libSheet">
      <div class="libHead"><h2>Channels</h2>
      <p class="sub">${channels.length} ways to meet people and find work. Quest one today or test it for three weeks.</p></div>
      <label class="field withIcon">${icon("search")}<input id="libQ" type="search" placeholder="Search: screenings, Discord, grants, run club…" /></label>
      <div class="chips libTypes" role="tablist">
        <button class="chip on" data-f="mine">${icon("star")} For my goal</button>
        ${types.map(([id, name]) => `<button class="chip" data-f="${id}">${icon(TYPE_ICON[id])} ${esc(name)}</button>`).join("")}
        <button class="chip" data-f="all">All</button>
      </div>
      <div id="libList"></div>
      <details class="card ecoCard"><summary><b>${icon("bulb")} Five backdoors into your field</b><small>The hidden ecosystem around ${esc(c.goal || "your goal")}</small></summary>
        <ol class="eco" id="ecoList">${eco.map(([d, w]) => `<li><b>${esc(d)}</b><span>${esc(w)}</span></li>`).join("")}</ol>
        <button class="pill" id="ecoAi">${icon("spark")} Map it for ${esc(c.city || "my city")}</button></details>
      <details class="card ecoCard"><summary><b>${icon("film")} The credit trail</b><small>How to reach anyone who made something you loved</small></summary>
        <ol class="eco"><li><b>Find the credits</b><span>End credits, IMDb or Letterboxd crew, album liner notes, a paper's author list, a product's changelog.</span></li>
        <li><b>Pick the reachable one</b><span>Skip the famous name. Choose the editor, the 1st AC, the second author, the designer.</span></li>
        <li><b>Find their public door</b><span>Their own site, Vimeo, a studio contact page, a university page. Never guess an address.</span></li>
        <li><b>Send three sentences</b><span>What you loved, who you are with one link, one tiny ask or none at all.</span></li></ol></details>
    </div>`,
    { tall: true, onClose },
  );
  const list = $("#libList", el);
  const draw = () => {
    const t = qtxt.toLowerCase();
    const pick = channels.filter(
      (ch) =>
        (filter === "all" || (filter === "mine" ? ch.lane === "all" || ch.lane === lane : ch.t === filter)) &&
        (!t || `${ch.name} ${ch.title} ${ch.tip}`.toLowerCase().includes(t)),
    );
    const testing = new Set(activeTests().map((x) => x.chId));
    const groups = types.map(([id, name, about]) => [id, name, about, pick.filter((ch) => ch.t === id)]).filter((g) => g[3].length);
    list.innerHTML = groups.length
      ? groups
          .map(
            ([id, name, about, chs]) => `<section class="libGroup"><h4 class="mini">${icon(TYPE_ICON[id])} ${esc(name)} <small>${chs.length}</small></h4><p class="tiny">${esc(about)}</p>
          ${chs
            .map(
              (ch) => `<article class="chCard">
            <div class="chTop"><span class="chMove">${icon(KINDS[MOVE_KIND[ch.move]]?.icon || "spark")} ${esc(ch.move)}</span><span class="chSrc s-${ch.src}">${esc(sourceLabel[ch.src])}</span></div>
            <b>${esc(ch.name)}</b><p>${esc(ch.title)}</p>
            <details><summary>How</summary><p class="tiny">${esc(ch.tip)}</p></details>
            <div class="chBtns"><button class="pill sm strong" data-q="${ch.id}">${icon("plus")} Quest it</button>${testing.has(ch.id) ? `<span class="tag good">${icon("target")} Testing</span>` : `<button class="pill sm" data-t="${ch.id}">${icon("target")} Test 3 weeks</button>`}${ch.link ? `<button class="pill sm" data-o="${ch.id}">${icon("link")} Look</button>` : ""}${ch.src === "snap" ? `<button class="pill sm" data-s>${icon("camera")} Snap</button>` : ""}</div>
          </article>`,
            )
            .join("")}</section>`,
          )
          .join("")
      : `<p class="sub">Nothing matches. Try another word, or <button class="textBtn" data-f2="all">see all channels</button>.</p>`;
    $$("[data-q]", list).forEach((b) => (b.onclick = () => { const q = channelQuest(channels[+b.dataset.q]); addQuest(q); close(); rerender(); openQuest(q.id); }));
    $$("[data-t]", list).forEach((b) => (b.onclick = () => (startTest(channels[+b.dataset.t]), draw())));
    $$("[data-o]", list).forEach((b) => (b.onclick = () => openLink(linkFor(channels[+b.dataset.o], c))));
    $$("[data-s]", list).forEach((b) => (b.onclick = () => (close(), openSnap())));
    $$("[data-f2]", list).forEach((b) => (b.onclick = () => setF("all")));
  };
  const setF = (f) => {
    filter = f;
    $$(".libTypes .chip", el).forEach((x) => x.classList.toggle("on", x.dataset.f === f));
    buzz("light");
    draw();
  };
  $$(".libTypes .chip", el).forEach((b) => (b.onclick = () => setF(b.dataset.f)));
  $("#libQ", el).oninput = (e) => ((qtxt = e.target.value.trim()), qtxt && filter === "mine" ? setF("all") : draw());
  $("#ecoAi", el).onclick = async (e) => {
    const b = e.currentTarget;
    if (!(await aiStatus())) return toast("Add a Gemini or Claude key on the server to map your city");
    b.disabled = true;
    b.innerHTML = `${icon("spark")} Mapping…`;
    try {
      const r = await fetch(apiBase() + "/api/ecosystem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ goal: c.goal, city: c.city }) });
      const { rows } = await r.json();
      if (!rows?.length) throw Error();
      $("#ecoList", el).innerHTML = rows.map((x) => `<li><b>${esc(x.door)}</b><span>${esc(x.where)}</span><button class="textBtn" data-eq="${esc(x.quest)}">${icon("plus")} ${esc(x.quest)}</button></li>`).join("");
      $$("[data-eq]", el).forEach((q) => (q.onclick = () => { addQuest(questFromText(q.dataset.eq, "explore")); q.disabled = true; }));
      b.remove();
    } catch {
      b.disabled = false;
      b.innerHTML = `${icon("refresh")} Try again`;
      toast("Couldn't map it right now");
    }
  };
  draw();
}

// ---------- Snap a flyer ----------
async function shrink(file) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const cv = Object.assign(document.createElement("canvas"), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
  return { mime: "image/jpeg", data: cv.toDataURL("image/jpeg", 0.85).split(",")[1] };
}
export function openSnap() {
  const { el, close } = sheet(
    `<div class="snapSheet">
      <div class="libHead"><h2>Snap a flyer</h2>
      <p class="sub">Clover reads a poster, screenshot or event page and turns it into a quest.</p></div>
      <label class="snapDrop"><input type="file" accept="image/*" capture="environment" id="snapFile" hidden />${icon("camera")}<b>Take or choose a photo</b><small>Flyers, posters, screenshots</small></label>
      <p class="orLine"><span>or</span></p>
      <label class="field withIcon">${icon("link")}<input id="snapUrl" type="url" placeholder="Paste an event link" /></label>
      <button class="btn primary wide" id="snapGo">${icon("spark")} Read it</button>
      <div id="snapOut"></div>
    </div>`,
    { tall: true },
  );
  let image = null;
  $("#snapFile", el).onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    image = await shrink(f).catch(() => null);
    $(".snapDrop b", el).textContent = image ? f.name || "Photo ready" : "Couldn't open that photo";
    $(".snapDrop", el).classList.toggle("on", !!image);
  };
  $("#snapGo", el).onclick = async () => {
    const url = $("#snapUrl", el).value.trim();
    const out = $("#snapOut", el);
    if (!image && !url) return toast("Add a photo or a link first");
    if (!(await aiStatus())) {
      out.innerHTML = `<p class="sub">Reading flyers needs Clover's brain. Add a Gemini key (GEMINI_API_KEY) or Claude key on the server.</p>${url ? `<button class="pill" id="asIs">${icon("plus")} Save the link as a quest instead</button>` : ""}`;
      $("#asIs", out) && ($("#asIs", out).onclick = () => { const q = questFromText("Check out this event", "show_up"); q.link = url; q.url = url; addQuest(q); close(); rerender(); });
      return;
    }
    const go = $("#snapGo", el);
    go.disabled = true;
    go.innerHTML = `${icon("spark")} Reading…`;
    out.innerHTML = `<div class="dealing"><div class="deck"><i></i><i></i><i></i></div></div>`;
    try {
      const r = await fetch(apiBase() + "/api/read", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image, url, city: get().profile.city }) });
      const j = await r.json();
      if (!j.items?.length) throw Error(j.error || "Nothing readable there.");
      out.innerHTML = `<h4 class="mini">Found ${j.items.length}</h4>${j.items
        .map(
          (x, i) => `<article class="chCard"><b>${esc(x.title)}</b><p class="tiny">${esc([x.date, x.time, x.place, x.price].filter(Boolean).join(" · "))}</p>${x.who ? `<p class="tiny">${icon("users")} ${esc(x.who)}</p>` : ""}<div class="chBtns"><button class="pill sm strong" data-i="${i}">${icon("plus")} Make it a quest</button></div></article>`,
        )
        .join("")}`;
      $$("[data-i]", out).forEach(
        (b) =>
          (b.onclick = () => {
            const x = j.items[+b.dataset.i];
            const q = questFromText(`Go to ${x.title}`, "show_up");
            Object.assign(q, { why: `You snapped this${x.who ? `. ${x.who}` : ""}.`, url: x.url, link: x.url, date: x.date, time: x.time, address: x.place, priceText: x.price, steps: ["Put it in your calendar", "Go, and say hello to two people", "Log who you met"] });
            if (x.date) q.hold = { start: x.date, title: x.title, place: x.place };
            addQuest(q);
            b.replaceWith(Object.assign(document.createElement("span"), { className: "tag good", innerHTML: `${icon("check")} Added` }));
            rerender();
          }),
      );
    } catch (e) {
      out.innerHTML = `<p class="sub">${esc(e.message || "Couldn't read that. Try a clearer photo.")}</p>`;
    }
    go.disabled = false;
    go.innerHTML = `${icon("spark")} Read another`;
  };
}

// ---------- 3-sentence notes ----------
export function scenarioChips() {
  return `<div class="chips scen">${scenarios.map(([name], i) => `<button class="chip" data-sc="${i}">${esc(name)}</button>`).join("")}</div>`;
}
export function scenarioText(i, p) {
  const s = get().profile;
  const [, a, b, c] = scenarios[i];
  const me = [s.name, s.lane || s.goal].filter(Boolean).join(", ").toLowerCase().replace(/^./, (m) => m.toUpperCase()) || "new here";
  const fill = (t) =>
    t.replaceAll("{detail}", p.hook || (p.role ? `your work as ${p.role.replace(/ at .*/, "")}` : "your work")).replaceAll("{me}", me).replaceAll("{link}", s.link || "[your link]");
  return `Hi ${p.name.split(" ")[0]},\n\nI ${fill(a)}. ${fill(b)}${b ? " " : ""}${fill(c)}\n\n${s.name}`.replace(/ +\n/g, "\n");
}

// ---------- Rolodex export ----------
export function exportRolodex() {
  const rows = [["Name", "Role", "Where you met", "Email", "Link", "Warmth", "Last contact", "Hook"]];
  for (const p of get().people.filter((x) => !x.sample))
    rows.push([p.name, p.role, p.where, p.email, p.link, p.warmth || 1, p.lastContact ? new Date(p.lastContact).toISOString().slice(0, 10) : "", p.hook]);
  const csv = rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "gyst-rolodex.csv";
  a.click();
  toast(`Exported ${rows.length - 1} people`, "good");
}

// Test a researched group, event series or place for three weeks.
export function testQuest(q) {
  if (!q?.channelId) return;
  if (activeTests().some((t) => t.chId === q.channelId)) return toast("Already testing this one");
  if (activeTests().length >= 3) return toast("Three tests at a time keeps them honest. Finish one first.");
  set((st) => {
    (st.tests ||= []).push({ id: uid(), chId: q.channelId, name: q.researched?.name || q.title, start: Date.now(), attempts: 0, convos: 0 });
  });
  buzz("success");
  toast(`Testing “${q.researched?.name || q.title}” for 3 weeks. Results show on Progress.`, "good");
}
