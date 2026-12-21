// A phone's address book only gives a name and a number. This file adds the missing context:
// how you know someone, what they do and where they work, and whether they could help with your goal.
// It works in three quick ways so a big list doesn't mean a big chore:
//   1. Guesses from the email address (acme.com -> Acme, uni.edu -> school), shown as one tap.
//   2. "Sort in bulk": tick many people, tap how you know them once.
//   3. "One by one": a card per person with tap answers, skippable.
// Everything stays on the device; nothing is looked up unless you press "Look them up" on a person.
import { get, set } from "./store.js";
import { esc, icon, $, $$, sheet, toast, buzz } from "./ui.js";
import { detect } from "./engine.js";

export const HOW = [
  ["school", "School or uni", "school", 2],
  ["work", "Worked together", "briefcase", 2],
  ["friend", "Friend", "heart", 3],
  ["family", "Family", "home", 3],
  ["event", "Met at an event or class", "ticket", 1],
  ["online", "Met online", "chat", 1],
  ["fof", "Friend of a friend", "link", 1],
  ["local", "Neighbour or local", "pin", 2],
];
export const HELP = [
  ["intro", "Could introduce me"],
  ["advice", "Could give advice"],
  ["collab", "Could work with me"],
  ["hire", "Could hire or refer me"],
  ["none", "Just keep in touch"],
];
const howLabel = (k) => (HOW.find((h) => h[0] === k) || [])[1] || "";

const FREE = /^(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|msn|icloud|me|mac|aol|proton|protonmail|pm|gmx|mail|zoho|yandex|qq|163|126|fastmail|hey)\./i;
const titleCase = (s) =>
  s
    .split(/[-_.]/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");

// "sam@acme.co.uk" -> { org: "Acme", kind: "work" }. Free mail domains tell us nothing.
export function guessFromEmail(email) {
  const m = /@([^@\s]+)$/.exec(email || "");
  if (!m) return null;
  const d = m[1].toLowerCase();
  if (FREE.test(d)) return null;
  const parts = d.split(".");
  const school = /(^|\.)(edu|ac)(\.|$)/.test(d);
  const skip = new Set(["co", "com", "org", "net", "edu", "ac", "gov", "uk", "au", "in", "ca", "io", "ai", "us"]);
  const core = [...parts].reverse().find((x, i) => i > 0 && !skip.has(x)) || parts[0];
  if (!core || core.length < 2) return null;
  return { org: titleCase(core), kind: school ? "school" : "work", domain: d };
}

export const needsContext = (p) => !p.sample && !p.how && !p.skipContext;
export const contextCount = () => get().people.filter(needsContext).length;

// One sentence the follow-up draft can use. Never invents more than the person said.
export function howPhrase(p) {
  const org = (p.role || "").includes(" at ") ? p.role.split(" at ").pop() : "";
  return (
    {
      school: "It's been a while since our school days.",
      work: org ? `I still think about working together${/^(at|with)/i.test(org) ? "" : " around " + org}.` : "I still think about working together.",
      friend: "It's been too long.",
      family: "",
      event: "It was good to cross paths.",
      online: "I've enjoyed following your work online.",
      fof: "We have people in common.",
      local: "We're neighbours in the area.",
    }[p.how] || ""
  );
}

// Banner on the People tab. Empty when everyone has context.
export function contextBanner() {
  const n = contextCount();
  if (!n) return "";
  return `<section class="ctxBanner" aria-label="Optional">
    <div><b>${n} ${n === 1 ? "person" : "people"} with no story yet</b>
    <p>Nothing to fill in. Workplaces are guessed from email addresses, and Clover asks "how do you know them?" with one tap when you open someone. Want to do many at once?</p></div>
    <div class="ctxActs"><button class="pill" id="ctxBulk">Sort in bulk</button></div>
  </section>`;
}
export function wireContextBanner(v, rerender) {
  $("#ctxBulk", v) && ($("#ctxBulk", v).onclick = () => openBulk(rerender));
}

function apply(ids, patch) {
  set((s) => {
    for (const id of ids) {
      const p = s.people.find((x) => x.id === id);
      if (!p) continue;
      Object.assign(p, patch);
      if (patch.how && (p.warmth || 1) < (HOW.find((h) => h[0] === patch.how) || [0, 0, 0, 1])[3]) p.warmth = HOW.find((h) => h[0] === patch.how)[3];
      if (patch.role !== undefined) {
        const f = s.profile.domain;
        p.inField = f !== "general" && detect(p.role || "").domain === f;
      }
    }
  });
}

// ---------- bulk ----------
export function openBulk(rerender = () => {}) {
  const todo = get().people.filter(needsContext);
  if (!todo.length) return toast("Everyone has context already", "good");
  const picked = new Set();
  const groups = {};
  for (const p of todo) {
    const g = guessFromEmail(p.email);
    if (g) (groups[g.domain] ||= { ...g, ids: [] }).ids.push(p.id);
  }
  const grp = Object.values(groups).filter((g) => g.ids.length >= 2).sort((a, b) => b.ids.length - a.ids.length).slice(0, 6);
  const { el, close } = sheet(
    `<div class="ctxSheet"><h2>Sort your <em>contacts</em></h2>
    <p class="sub">Tick people, then tap how you know them. Do a whole group at once.</p>
    ${grp.length ? `<h4 class="mini">Same workplace, from email</h4><div class="chips">${grp.map((g, i) => `<button class="chip" data-g="${i}">${esc(g.org)} <span>${g.ids.length}</span></button>`).join("")}</div>` : ""}
    <div class="ctxTools"><button class="textBtn" id="all">Tick all</button><button class="textBtn" id="none">Clear</button><span id="cnt" class="tiny"></span></div>
    <ul class="ctxList">${todo.slice(0, 300).map((p) => `<li><label><input type="checkbox" value="${p.id}"><span class="pAv">${esc(p.name[0])}</span><span class="pt"><b>${esc(p.name)}</b><small>${esc(p.role || p.email || p.where || "")}</small></span></label></li>`).join("")}</ul>
    <div class="ctxBar" id="bar"><span class="tiny">Tap how you know the ticked people</span><div class="chips">${HOW.map(([k, l, e]) => `<button class="chip" data-how="${k}" disabled>${icon(e)} ${l}</button>`).join("")}</div></div>
    <button class="btn ghost wide" id="done">Done</button></div>`,
    { tall: true, onClose: rerender },
  );
  const sync = () => {
    $$("input[type=checkbox]", el).forEach((c) => (c.checked = picked.has(c.value)));
    $("#cnt", el).textContent = picked.size ? `${picked.size} ticked` : "";
    $$("[data-how]", el).forEach((b) => (b.disabled = !picked.size));
  };
  $$("input[type=checkbox]", el).forEach((c) => (c.onchange = () => (c.checked ? picked.add(c.value) : picked.delete(c.value), sync())));
  $("#all", el).onclick = () => (todo.slice(0, 300).forEach((p) => picked.add(p.id)), sync());
  $("#none", el).onclick = () => (picked.clear(), sync());
  $$("[data-g]", el).forEach((b) => {
    b.onclick = () => {
      const g = grp[+b.dataset.g];
      apply(g.ids, { how: g.kind === "school" ? "school" : "work", role: `Works at ${g.org}`, guessed: false });
      buzz("success");
      toast(`${g.ids.length} people marked as ${g.org}`, "good");
      close();
      openBulk(rerender);
    };
  });
  $$("[data-how]", el).forEach((b) => {
    b.onclick = () => {
      const ids = [...picked];
      apply(ids, { how: b.dataset.how });
      buzz("success");
      toast(`${ids.length} marked: ${howLabel(b.dataset.how)}`, "good");
      close();
      rerender();
      if (contextCount()) openBulk(rerender);
    };
  });
  $("#done", el).onclick = close;
  sync();
}

// ---------- one by one ----------
export function openContext(ids = null, rerender = () => {}) {
  const queue = (ids ? ids.map((id) => get().people.find((p) => p.id === id)).filter(Boolean) : get().people.filter(needsContext))
    .sort((a, b) => (guessFromEmail(b.email) ? 1 : 0) - (guessFromEmail(a.email) ? 1 : 0))
    .map((p) => p.id);
  if (!queue.length) return toast("Everyone has context already", "good");
  let i = 0;
  const { el, close } = sheet(`<div class="ctxSheet" id="ctxBody"></div>`, { tall: true, onClose: rerender });
  const body = $("#ctxBody", el);
  const draw = () => {
    if (i >= queue.length) {
      body.innerHTML = `<div class="ctxDone"><h2>All <em>caught up</em></h2><p class="sub">Clover will use this in your luck map, quests and follow-up drafts.</p><button class="btn primary wide" id="fin">Back to People</button></div>`;
      $("#fin", body).onclick = close;
      return;
    }
    const p = get().people.find((x) => x.id === queue[i]);
    const g = guessFromEmail(p.email);
    const curOrg = (p.role || "").includes(" at ") ? p.role.split(" at ").pop() : "";
    const curRole = (p.role || "").replace(/ at .*/, "");
    let how = p.how || (g && g.kind === "school" ? "school" : "");
    let help = p.help || "";
    body.innerHTML = `
      <div class="ctxProg"><i style="width:${(i / queue.length) * 100}%"></i></div>
      <p class="tiny">${i + 1} of ${queue.length}</p>
      <div class="pHero"><span class="pAv big">${esc(p.name[0])}</span><h2>${esc(p.name)}</h2><p class="sub">${esc(p.email || p.where || "")}</p></div>
      <h4 class="mini">How do you know them?</h4>
      <div class="chips" id="how">${HOW.map(([k, l, e]) => `<button class="chip ${k === how ? "on" : ""}" data-how="${k}" aria-pressed="${k === how}">${icon(e)} ${l}</button>`).join("")}</div>
      <h4 class="mini">What do they do?</h4>
      <label class="field"><span>Role</span><input id="role" value="${esc(curRole)}" placeholder="Film editor, recruiter, student…"></label>
      <label class="field"><span>Where they work or study</span><input id="org" value="${esc(curOrg)}" placeholder="${g ? esc(g.org) : "Company, school or studio"}"></label>
      ${g && !curOrg ? `<button class="pill" id="useG">${icon("check")} Use ${esc(g.org)} <small>(from their email)</small></button>` : ""}
      <h4 class="mini">Could they help with your goal?</h4>
      <div class="chips" id="help">${HELP.map(([k, l]) => `<button class="chip ${k === help ? "on" : ""}" data-help="${k}" aria-pressed="${k === help}">${l}</button>`).join("")}</div>
      <label class="field"><span>One thing to remember (optional)</span><input id="hook" value="${esc(p.hook || "")}" placeholder="Loves jazz. Moved to Detroit last year."></label>
      <div class="rowBtns"><button class="btn primary" id="save">Save and next</button><button class="btn ghost" id="skip">Skip</button></div>
      <button class="textBtn" id="look">${icon("search")} Look them up instead</button>`;
    $$("[data-how]", body).forEach((b) => (b.onclick = () => ((how = how === b.dataset.how ? "" : b.dataset.how), $$("[data-how]", body).forEach((x) => (x.classList.toggle("on", x.dataset.how === how), x.setAttribute("aria-pressed", x.dataset.how === how))))));
    $$("[data-help]", body).forEach((b) => (b.onclick = () => ((help = help === b.dataset.help ? "" : b.dataset.help), $$("[data-help]", body).forEach((x) => (x.classList.toggle("on", x.dataset.help === help), x.setAttribute("aria-pressed", x.dataset.help === help))))));
    $("#useG", body) && ($("#useG", body).onclick = () => (($("#org", body).value = g.org), (how ||= g.kind), $$("[data-how]", body).forEach((x) => x.classList.toggle("on", x.dataset.how === how)), $("#useG", body).remove()));
    $("#save", body).onclick = () => {
      const role = $("#role", body).value.trim();
      const org = $("#org", body).value.trim();
      apply([p.id], { how: how || "unsure", help, hook: $("#hook", body).value.trim(), role: [role, org].filter(Boolean).join(" at ") || p.role || "" });
      buzz("light");
      i++;
      draw();
    };
    $("#skip", body).onclick = () => {
      if (!ids) set((s) => void (s.people.find((x) => x.id === p.id).skipContext = true));
      i++;
      draw();
    };
    $("#look", body).onclick = async () => {
      close();
      const { openPerson } = await import("./views.js");
      openPerson(p.id);
    };
  };
  draw();
}

// One row inside a person's sheet: tap how you know them, saved at once. No form.
export function aboutBlock(p) {
  return `<div class="aboutBlock"><h4 class="mini">How do you know ${esc(p.name.split(" ")[0])}?${p.guessed ? ' <small class="tiny">Guessed from their email</small>' : ""}</h4><div class="chips" id="howRow">${HOW.map(([k, l, e]) => `<button class="chip ${k === p.how ? "on" : ""}" data-how="${k}" aria-pressed="${k === p.how}">${icon(e)} ${l}</button>`).join("")}</div></div>`;
}
export function wireAbout(el, p, after) {
  $$("#howRow [data-how]", el).forEach((b) => {
    b.onclick = () => {
      const k = p.how === b.dataset.how ? "" : b.dataset.how;
      apply([p.id], { how: k, guessed: false });
      buzz("light");
      $$("#howRow [data-how]", el).forEach((x) => x.classList.toggle("on", x.dataset.how === k));
      p.how = k;
      after?.(k);
    };
  });
}
