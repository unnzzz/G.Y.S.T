import { apiBase } from "./clover.js";
// Garden (ledger), People constellation, Vision board, Profile, Weekly luck letter.
import { scenarioChips, scenarioText, exportRolodex } from "./library.js";
import { streak } from "./streaks.js";
import {
  get,
  set,
  uid,
  addXP,
  XP,
  award,
  level,
  exportData,
  reset,
  BADGES,
  today,
} from "./store.js";
import {
  SECTORS,
  sector,
  KINDS,
  surface,
  questFromText,
  detect,
  targetsFor,
  CIRCLE,
  milestonesFor,
} from "./engine.js";
import { cloverSVG } from "./clover.js";
import {
  esc,
  icon,
  glyph,
  $,
  $$,
  sheet,
  toast,
  confetti,
  buzz,
  shareText,
  openLink,
  mailLink,
  sendMail,
} from "./ui.js";
import { go, rerender, openWin, openQuest } from "./app.js";
import { scheduleReminders, clearOpportunityCache } from "./data.js";
import { privacyHTML, wirePrivacy } from "./privacy.js";
import { openPause } from "./care.js";
import { ensurePlan } from "./plan.js";
import { networkRows, wireNetworks } from "./networks.js";
import { aboutPane, wireAbout as wireAboutMe } from "./about.js";
import { loadSample, clearSample } from "./sample.js";
import { aboutBlock, wireAbout, howPhrase } from "./context.js";
import { lookupBlock, wireLookup, emailBadge, channelsBlock, loadChannels } from "./finder.js";

const day = 86400000;
const ago = (t) => {
  if (!t) return "never";
  const d = Math.floor((Date.now() - t) / day);
  return d <= 0
    ? "today"
    : d === 1
      ? "yesterday"
      : d < 30
        ? `${d} days ago`
        : `${Math.floor(d / 30)} mo ago`;
};

// ---------- Garden ----------
export function openAddPerson(prefill = {}) {
  const { el, close } = sheet(
    `<div class="formSheet"><h2>Add a <em>person</em></h2><p class="sub">Where you met and one memory hook make every follow-up feel human.</p>
  <label class="field"><span>Name</span><input id="pn" value="${esc(prefill.name || "")}" placeholder="Maya Chen" autocomplete="off"></label>
  <label class="field"><span>Role or skill</span><input id="pr" placeholder="Editor, producer, recruiter…"></label>
  <label class="field"><span>Where you met</span><input id="pw" value="${esc(prefill.where || "")}" placeholder="AAFF screening, Mar 24"></label>
  <label class="field"><span>Memory hook</span><input id="ph" placeholder="Loves long takes, from Detroit"></label>
  <div class="field"><span>They are my…</span><div class="chips" id="pc">${CIRCLE.map((c) => `<button class="chip" data-c="${c.id}" aria-pressed="false">${esc(c.short)}</button>`).join("")}</div></div>
  <label class="field"><span>Work email (optional)</span><input id="pe" type="email" inputmode="email" autocomplete="off" placeholder="maya@studio.com"></label>
  <label class="field"><span>Public link (optional)</span><input id="pl" type="url" placeholder="https://linkedin.com/in/…"></label>
  <button class="btn primary wide" id="saveP">Add to constellation</button></div>`,
    { tall: true },
  );
  setTimeout(() => $("#pn", el).focus(), 300);
  let circle = "";
  $$("#pc .chip", el).forEach((b) => {
    b.onclick = () => {
      circle = circle === b.dataset.c ? "" : b.dataset.c;
      $$("#pc .chip", el).forEach((x) =>
        x.setAttribute("aria-pressed", x.dataset.c === circle),
      );
      buzz("light");
    };
  });
  $("#saveP", el).onclick = () => {
    let mapChanged = false;
    const name = $("#pn", el).value.trim();
    if (!name) return $("#pn", el).focus();
    const link = $("#pl", el).value.trim();
    set((s) => {
      s.people.push({
        id: uid(),
        name,
        role: $("#pr", el).value.trim(),
        where: $("#pw", el).value.trim(),
        hook: $("#ph", el).value.trim(),
        link: /^https:\/\//.test(link) ? link : "",
        email: /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test($("#pe", el).value.trim())
          ? $("#pe", el).value.trim()
          : "",
        lastContact: Date.now(),
        addedAt: Date.now(),
        warmth: 2,
        circle,
      });
      // A new kind of person in your corner closes that gap on the luck map.
      if (circle && !s.profile.circle.includes(circle)) {
        s.profile.circle = [...s.profile.circle, circle];
        const gap = CIRCLE.find((c) => c.id === circle).gap;
        const t = s.targets.find((x) => x.text === gap);
        if (t) {
          t.on = false;
          t.done = true;
          mapChanged = true;
        }
      }
      addXP(s, XP.person);
      if (s.people.length >= 5) award(s, "connector");
    });
    buzz("success");
    confetti(innerWidth / 2, innerHeight * 0.3, 18);
    close();
    toast(
      mapChanged
        ? `${esc(name)} is in your sky · ticked off your luck map`
        : `${esc(name)} is in your sky · nudges set for day 3, 10, 30`,
      "good",
    );
    go("people");
  };
}

export function openPerson(id) {
  const p = get().people.find((x) => x.id === id);
  if (!p) return;
  const s = get();
  const imported = /^(linkedin|contacts?|github|google|outlook|found on)/i.test(p.where || "");
  const g = (s.profile.goal || "").trim();
  const goalLine = !g
    ? "I'm starting a new project"
    : /^(become|get|make|start|find|learn|build|launch|write|land|grow|move|meet|save|run|finish|direct|release|publish)\b/i.test(g)
      ? `I'm trying to ${g.charAt(0).toLowerCase() + g.slice(1)}`
      : `I'm working on ${g.charAt(0).toLowerCase() + g.slice(1)}`;
  const draft = `Hi ${p.name.split(" ")[0]},\n\n${p.where && !imported ? `Great meeting you at ${p.where}. ` : imported ? `We're connected${/linkedin/i.test(p.where) ? " on LinkedIn" : ""}, and I've admired your work${p.role ? ` as ${p.role.replace(/ at .*/, "")}` : ""}. ` : ""}${howPhrase(p) ? howPhrase(p) + " " : ""}${p.hook ? `Still thinking about ${p.hook}. ` : ""}${goalLine}, and I'd love to keep in touch.\n\n${s.profile.name}`;
  const seeds = s.ledger.filter((e) => e.personId === id);
  const { el, close } = sheet(
    `<div class="personSheet"><div class="pHero"><span class="pAv big">${esc(p.name[0])}</span><h2>${esc(p.name)}</h2><p class="sub">${esc([p.role, p.where].filter(Boolean).join(" · "))}</p>${p.story ? `<p class="hook">${icon("calendar")} ${esc(p.story)}</p>` : ""}${p.hook ? `<p class="hook">${icon("bulb")} ${esc(p.hook)}</p>` : ""}</div>
  <div class="warmth"><span>Warmth</span><div>${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= (p.warmth || 1) ? "on" : ""}"></i>`).join("")}</div><small>Last contact ${ago(p.lastContact)}</small></div>
  <div class="draft"><div class="dHead"><b>${icon("mail")} Follow-up draft</b></div><p class="tiny">Three sentences: what you loved, who you are, one small ask.</p>${scenarioChips()}<textarea id="pd" rows="6">${esc(draft)}</textarea><div class="dActs"><button class="pill" id="cp">${icon("copy")} Copy</button><button class="pill" id="ml">${icon("mail")} Send email</button>${p.link ? `<button class="pill" id="lk">${icon("link")} Profile</button>` : ""}</div></div>
  ${p.email ? `<p class="pEmail">${icon("mail")} ${esc(p.email)} ${emailBadge(p.emailCheck)}</p>` : ""}
  ${aboutBlock(p)}
  ${lookupBlock(p)}
  ${seeds.length ? `<h4 class="mini">History</h4><ul class="timeline">${seeds.map((e) => `<li><span class="dot">${icon("seed")}</span><div><b>${esc(e.text)}</b><small>${ago(e.at)}</small></div></li>`).join("")}</ul>` : ""}
  <div class="rowBtns"><button class="btn coral" id="sent">I reached out ${icon("check")}</button><button class="btn ghost" id="quest">Make it a quest</button></div>
  <button class="textBtn danger" id="del">${icon("trash")} Remove</button></div>`,
    { tall: true },
  );
  $("#cp", el).onclick = async () => (
    await navigator.clipboard?.writeText($("#pd", el).value),
    toast("Copied")
  );
  $("#ml", el).onclick = () =>
    sendMail(
      p.email || "",
      "Great to meet you",
      $("#pd", el).value,
    );
  $("#lk", el) && ($("#lk", el).onclick = () => openLink(p.link));
  $$(".scen .chip", el).forEach((c) => (c.onclick = () => (($("#pd", el).value = scenarioText(+c.dataset.sc, p)), $$(".scen .chip", el).forEach((x) => x.classList.toggle("on", x === c)), buzz("light"))));
  wireAbout(el, p, () => ($("#pd", el).value = $("#pd", el).value));
  wireLookup(el, p, () => (close(), openPerson(id), rerender()));
  $("#sent", el).onclick = () => {
    set((s) => {
      const x = s.people.find((y) => y.id === id);
      x.lastContact = Date.now();
      x.warmth = Math.min(5, (x.warmth || 1) + 1);
      s.ledger.push({
        id: uid(),
        type: "seed",
        at: Date.now(),
        kind: "follow",
        diff: "easy",
        text: `Reached out to ${p.name}`,
        personId: id,
        xp: XP.easy,
      });
      addXP(s, XP.easy);
    });
    buzz("success");
    close();
    toast(`Seed planted with ${esc(p.name)} +${XP.easy} XP`, "good");
    go("people");
  };
  $("#quest", el).onclick = () => {
    const q = questFromText(`Follow up with ${p.name}`, "follow");
    q.draft = $("#pd", el).value;
    q.personId = id;
    q.diff = "easy";
    set((s) => {
      s.quests[q.id] = q;
      (s.deals[today()] ||= []).push(q.id);
    });
    close();
    toast("Added to today");
  };
  $("#del", el).onclick = () => {
    set((s) => void (s.people = s.people.filter((x) => x.id !== id)));
    close();
    go("people");
  };
}

// ---------- Vision board ----------
export function openPin(pin, sec) {
  const p = pin || {
    sector: sec,
    wish: "",
    outcome: "",
    obstacle: "",
    plan: "",
    img: "",
  };
  let img = p.img;
  const prompts = [
    "What does a good day look like in 3 years?",
    "Who do you want to work with?",
    "What would make you proud this year?",
  ];
  const { el, close } = sheet(
    `<div class="formSheet"><h2>${pin ? "Edit" : "New"} <em>pin</em></h2>
  <label class="photoDrop ${img ? "has" : ""}">${img ? `<img src="${img}" alt="">` : `<span>${icon("plus")} Add a photo</span>`}<input type="file" accept="image/*" id="pimg" hidden></label>
  <label class="field"><span>Wish</span><input id="w" value="${esc(p.wish)}" placeholder="${prompts[Math.floor(Math.random() * 3)]}"></label>
  <div class="woopHint">${cloverSVG("happy", 30)}<p>Now the part that makes it work: name the obstacle and an if-then plan.</p></div>
  <label class="field"><span>Best outcome</span><input id="o" value="${esc(p.outcome)}" placeholder="My short plays at a festival"></label>
  <label class="field"><span>Inner obstacle</span><input id="ob" value="${esc(p.obstacle)}" placeholder="I don't show my work"></label>
  <label class="field"><span>If-then plan</span><input id="pl" value="${esc(p.plan)}" placeholder="If I finish a cut, then I post 30 seconds that night"></label>
  <button class="btn primary wide" id="save">${icon("board")} ${pin ? "Save" : "Pin it"}</button>${pin ? `<button class="textBtn danger" id="del">${icon("trash")} Remove pin</button>` : ""}</div>`,
    { tall: true },
  );
  $("#pimg", el).onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    img = await downscale(f);
    const drop = $(".photoDrop", el);
    drop.classList.add("has");
    drop.innerHTML = `<img src="${img}" alt=""><input type="file" accept="image/*" id="pimg" hidden>`;
  };
  $("#save", el).onclick = () => {
    const data = {
      wish: $("#w", el).value.trim(),
      outcome: $("#o", el).value.trim(),
      obstacle: $("#ob", el).value.trim(),
      plan: $("#pl", el).value.trim(),
      img,
    };
    if (!data.wish) return $("#w", el).focus();
    set((s) => {
      if (pin)
        Object.assign(
          s.pins.find((x) => x.id === pin.id),
          data,
        );
      else {
        s.pins.push({
          id: uid(),
          sector: sec,
          at: Date.now(),
          evidence: [],
          ...data,
        });
        addXP(s, XP.pin);
      }
      if (data.plan) award(s, "dreamer");
    });
    buzz("success");
    close();
    go("board");
  };
  $("#del", el) &&
    ($("#del", el).onclick = () => (
      set((s) => void (s.pins = s.pins.filter((x) => x.id !== pin.id))),
      close(),
      go("board")
    ));
}
export function downscale(file) {
  return new Promise((res) => {
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, 520 / Math.max(im.width, im.height));
        const c = document.createElement("canvas");
        c.width = im.width * k;
        c.height = im.height * k;
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        res(c.toDataURL("image/jpeg", 0.8));
      };
      im.src = r.result;
    };
    r.readAsDataURL(file);
  });
}

// ---------- Profile & settings ----------
// Everything Clover uses to pick quests, in plain words, so nothing feels like magic.
function knows(s) {
  const p = s.profile;
  const ms = milestonesFor(p.domain).filter((m) =>
    (p.done || []).includes(m.id),
  );
  const nets = Object.entries(s.networks || {});
  const inField = s.people.filter((x) => x.inField).length;
  const rows = [
    ["Goal", p.goal || "Not set"],
    [
      "Already done",
      ms.length ? ms.map((m) => m.done).join(", ") : "Nothing ticked yet",
    ],
    [
      "In your corner",
      (p.circle || []).length
        ? CIRCLE.filter((c) => p.circle.includes(c.id))
            .map((c) => c.short)
            .join(", ")
        : "Not set",
    ],
    [
      "People",
      `${s.people.length}${inField ? `, ${inField} in your field` : ""}`,
    ],
    [
      "Networks",
      nets.length ? nets.map(([k]) => k).join(", ") : "None connected",
    ],
    ["City", p.city || "Not set"],
    ["Work link", p.link || "None"],
    [
      "Quests done",
      String(Object.values(s.quests).filter((q) => q.status === "done").length),
    ],
  ];
  return rows
    .map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`)
    .join("");
}

export function openProfile(pane = "about") {
  const s = get();
  const p = s.profile;
  const lv = level();
  const seg = (id, opts, cur) =>
    `<div class="setSeg" role="radiogroup" data-seg="${id}">${opts
      .map(
        ([v, label]) =>
          `<button type="button" role="radio" aria-checked="${String(v) === String(cur)}" class="${String(v) === String(cur) ? "on" : ""}" data-v="${v}">${label}</button>`,
      )
      .join("")}</div>`;
  const row = (title, help, control, cls = "") =>
    `<div class="setRow ${cls}"><div class="setLbl"><b>${title}</b>${help ? `<small>${help}</small>` : ""}</div><div class="setCtl">${control}</div></div>`;
  const PANES = [
    ["about", "user", "About you"],
    ["goal", "target", "Goal"],
    ["prefs", "sliders", "Preferences"],
    ["conn", "link", "Connections"],
    ["data", "shield", "Privacy and data"],
  ];
  const { el, close } = sheet(
    `<div class="set">
  <header class="setHead">
    <span class="setAv">${esc((p.name || "?")[0])}</span>
    <div class="setWho"><h2>${esc(p.name || "You")}</h2><p>Level ${lv.index} · ${lv.name} · ${s.xp} XP · ${streak()} day streak</p></div>
    <button class="iconBtn setX" data-close aria-label="Close settings">${icon("close")}</button>
  </header>
  <nav class="setNav" role="tablist" aria-label="Settings sections">${PANES.map(
    ([id, ic, label]) =>
      `<button role="tab" data-pane="${id}" aria-selected="${id === pane}" class="${id === pane ? "on" : ""}">${icon(ic)}<span>${label}</span></button>`,
  ).join("")}</nav>
  <div class="setBody">
    <section class="setPane" data-p="about" ${pane === "about" ? "" : "hidden"}>${aboutPane()}</section>

    <section class="setPane" data-p="goal" ${pane === "goal" ? "" : "hidden"}>
      <div class="goalCard"><small>Main quest</small><b>${esc(p.goal || "No goal yet")}</b><div class="tgts">${s.targets
        .filter((t) => t.on || t.done)
        .map(
          (t) =>
            `<span class="${t.done ? "done" : ""}">${t.done ? icon("check") + " " : ""}${esc(t.text)}</span>`,
        )
        .join("")}</div><button class="textBtn" id="redo">${icon("edit")} Change goal or redo setup</button></div>
      <h3 class="setH">What Clover knows about you</h3>
      <p class="setP">Quests are built from this. Anything missing? Change your goal above or connect a network.</p>
      <div class="knows">${knows(s)}</div>
    </section>

    <section class="setPane" data-p="prefs" ${pane === "prefs" ? "" : "hidden"}>
      <h3 class="setH">Quests</h3>
      <div class="setGroup">
        ${row("Time per day", "Clover sizes quests to fit", seg("minutes", [5, 15, 30, 60].map((m) => [m, m + " min"]), p.minutes))}
        ${row("City", "For events, venues and people near you", `<input id="sc" class="setIn" value="${esc(p.city)}" placeholder="e.g. Ann Arbor" autocomplete="address-level2">`)}
        ${row("Time frame", "When you want your goal by", seg("timeline", [["month", "1 mo"], ["3m", "3 mo"], ["6m", "6 mo"], ["1y", "1 yr+"]], p.timeline))}
        ${row("Hours a week", "What you can give it", seg("hoursWeek", [["2", "<2"], ["5", "2-5"], ["10", "5-10"], ["20", "10+"]], p.hoursWeek))}
        ${row("Budget", "For tickets, gear and fees", seg("budget", [["free", "Free"], ["low", "$20"], ["mid", "$100"], ["open", "Open"]], p.budget))}
        ${row("Getting around", "How you travel to events", seg("travel", [["walk", "Walk"], ["transit", "Transit"], ["car", "Car"], ["remote", "Online"]], p.travel))}
        ${row("Distance", "How far you will go, in miles", seg("radius", [["5", "5"], ["15", "15"], ["30", "30"], ["60", "60+"]], p.radius || "15"))}
        ${row("Comfort zone", "How you like to meet people", seg("comfort", [["rooms", "Rooms"], ["one", "1-on-1"], ["online", "Online"]], p.comfort))}
        ${row("Stuck on", "Clover leans quests toward this", seg("stuck", [["ideas", "Ideas"], ["building", "Making"], ["outreach", "Reaching out"], ["closing", "Closing"]], p.stuck))}
        ${row("Lane or niche", "Inside your goal, e.g. horror shorts", `<input id="sl" class="setIn" value="${esc(p.lane || "")}" placeholder="Your niche" maxlength="80">`)}
        ${row("Free events only", "Hide paid tickets from your deal", `<label class="switch"><input type="checkbox" id="sf" ${p.freeOnly ? "checked" : ""}><i></i></label>`)}
      </div>
      <h3 class="setH">Rhythm</h3>
      <div class="setGroup">
        ${row("Clover's tone", "How Clover talks to you", seg("tone", [["gentle", "Gentle"], ["hype", "Hype"], ["straight", "Straight"]], p.tone || "gentle"))}
        ${row("Take a break", get().pausedUntil > new Date().toISOString().slice(0, 10) ? "Paused until " + get().pausedUntil : "Pause a goal or everything. Your streak is safe.", `<button class="btn ghost" id="pauseBtn">${icon("moon")} Pause</button>`)}
        ${row("Morning deal", "When your new quests arrive", `<input id="sd" class="setIn time" type="time" value="${p.deliverAt}">`)}
        ${row("Rest days", "No quests on these days, only manifesting and your vision board", `<div class="chips restChips">${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, k) => `<button class="chip ${(p.restDays ?? [0]).includes(k) ? "on" : ""}" data-rest="${k}" aria-pressed="${(p.restDays ?? [0]).includes(k)}">${d}</button>`).join("")}</div>`)}
      </div>
      <h3 class="setH">Look</h3>
      <div class="setGroup">
        ${row("Theme", "Light is the default, Auto follows your device", seg("theme", [["auto", "Auto"], ["light", "Light"], ["dark", "Dark"]], p.theme || "light"))}
      </div>
    </section>

    <section class="setPane" data-p="conn" ${pane === "conn" ? "" : "hidden"}>
      <h3 class="setH">Every channel Clover searches</h3>
      <p class="setP">Where people, events and opportunities come from. Channels marked "Needs" switch on when that API key is added to the server.</p>
      ${channelsBlock()}
      <h3 class="setH">Clover's AI</h3>
      <p class="setP">Research, follow-up questions, goal splitting and relevance checks all use it. If quests look generic, test it here.</p>
      <div class="gRow"><span class="gT"><b>Test Clover's AI</b><small id="aiTestMsg">Makes one tiny call and shows what comes back</small></span><button class="btn ghost" id="aiTest">Test</button></div>
      <h3 class="setH">Google</h3>
      <p class="setP">Contacts, the people you email (headers only, never the messages) and people from past meetings in your calendar. Clover spots who works in your field and who you've lost touch with. Registered events go straight into your calendar. Your Google sign-in stays on this device.</p>
      ${googleRow()}
      <h3 class="setH">Events near you</h3>
      <p class="setP">Clover already looks at events around ${esc(p.city || "your city")} (libraries, museums, universities, venues, ticket sites) and plans the good ones into your days. You don't need to add anything. If you have a calendar of your own, such as a venue, a school or a group, add it here and Clover will include it.</p>
      ${(p.calFeeds || []).length ? `<p class="setP">Found for ${esc(p.city || "your city")} and read directly: ${p.calFeeds.map((f) => esc(f.name)).join(", ")}.</p>` : p.city ? `<p class="setP">Clover looks up the university, library, museum and city calendars for ${esc(p.city)} in the background.</p>` : ""}
      <div class="feeds">
        ${(p.feeds || []).length ? `<ul id="feedList">${p.feeds.map((f, k) => `<li><span>${icon("calendar")}</span><b>${esc(f.name)}</b><button class="iconBtn sm" data-rm="${k}" aria-label="Remove ${esc(f.name)}">${icon("close")}</button></li>`).join("")}</ul>` : `<ul id="feedList"></ul>`}
        <div class="feedAdd"><input id="fn" class="setIn" placeholder="Name, e.g. Downtown Library"><input id="fu" class="setIn" type="url" placeholder="https://…/events.ics"><button class="btn coral" id="fa">${icon("plus")} Add</button></div>
        <div class="feedFind"><small>Don't have a link?</small>${[
          ["book", "library"],
          ["museum", "museum"],
          ["school", "university"],
        ]
          .map(([e, w]) => `<button class="pill sm" data-find="${w}">${icon(e)} Find my ${w}</button>`)
          .join("")}</div>
      </div>
    </section>

    <section class="setPane" data-p="data" ${pane === "data" ? "" : "hidden"}>
      ${privacyHTML()}
      <h3 class="setH">Sample data</h3>
      <div class="setGroup">
        ${row(s.sampleLoaded ? "Sample data is on" : "Try with sample data", "Fictional people, quests and history for your goal, clearly marked “Sample”.", s.sampleLoaded ? `<button class="btn ghost" id="noSample">${icon("trash")} Remove</button>` : `<button class="btn ghost" id="trySample">${icon("spark")} Add</button>`)}
      </div>
      <h3 class="setH">Your data</h3>
      <div class="setGroup">
        ${row("Export", "Download everything as a JSON file", `<button class="btn ghost" id="exp">${icon("download")} Export</button>`)}
        ${row("Rolodex", "Your people as a spreadsheet (CSV)", `<button class="btn ghost" id="rolo">${icon("addressbook")} Export</button>`)}
        ${row("Delete everything", "Removes all quests, people and progress from this device. Can't be undone.", `<button class="btn ghost danger" id="wipe">${icon("trash")} Delete</button>`, "danger")}
      </div>
      <p class="setP small">Event data from Ticketmaster and campus calendars; film data from TMDB (this product uses the TMDB API but is not endorsed or certified by TMDB).</p>
    </section>
  </div>
  </div>`,
    { tall: true, cls: "setSheet" },
  );
  $$(".setNav [data-pane]", el).forEach(
    (b) =>
      (b.onclick = () => {
        $$(".setNav [data-pane]", el).forEach((x) => {
          x.classList.toggle("on", x === b);
          x.setAttribute("aria-selected", String(x === b));
        });
        $$(".setPane", el).forEach((x) => (x.hidden = x.dataset.p !== b.dataset.pane));
        $(".setBody", el).scrollTop = 0;
      }),
  );
  $$(".setSeg", el).forEach((g) =>
    $$("button", g).forEach(
      (b) =>
        (b.onclick = () => {
          $$("button", g).forEach((x) => {
            x.classList.toggle("on", x === b);
            x.setAttribute("aria-checked", String(x === b));
          });
          buzz("light");
          save();
        }),
    ),
  );
  const segVal = (id) => $(`[data-seg=${id}] .on`, el)?.dataset.v;
  const save = () => {
    set((st) => {
      st.profile.minutes = +segVal("minutes");
      st.profile.city = $("#sc", el).value.trim();
      for (const k of ["timeline", "hoursWeek", "budget", "travel", "radius", "comfort", "stuck"]) {
        const v = segVal(k);
        if (v !== undefined) st.profile[k] = v;
      }
      st.profile.lane = $("#sl", el).value.trim();
      st.profile.deliverAt = $("#sd", el).value;
      st.profile.theme = segVal("theme");
      st.profile.tone = segVal("tone") || st.profile.tone;
      st.profile.restDays = $$("[data-rest].on", el).map((b) => +b.dataset.rest);
    });
    const pref = get().profile.theme;
    document.body.classList.toggle(
      "night",
      pref === "dark" ||
        (pref === "auto" && matchMedia("(prefers-color-scheme: dark)").matches),
    );
    scheduleReminders();
  };
  wirePrivacy(el);
  $("#pauseBtn", el) && ($("#pauseBtn", el).onclick = () => openPause(() => ensurePlan({ force: true }).then(rerender)));
  $$("[data-rest]", el).forEach((b) => (b.onclick = () => (b.classList.toggle("on"), b.setAttribute("aria-pressed", b.classList.contains("on")), save())));
  ["#sc", "#sd", "#sl"].forEach((q) => ($(q, el).onchange = save));
  $$("[data-find]", el).forEach(
    (b) =>
      (b.onclick = () =>
        openLink(
          `https://www.google.com/search?q=${encodeURIComponent(`${p.city || ""} ${b.dataset.find} events calendar ical subscribe`)}`,
        )),
  );
  $("#fa", el).onclick = () => {
    const url = $("#fu", el)
      .value.trim()
      .replace(/^webcal:/, "https:");
    if (!/^https:\/\/[^\s]+$/.test(url))
      return toast("Paste an https:// or webcal:// calendar link");
    set(
      (st) =>
        void (st.profile.feeds = [
          ...(st.profile.feeds || []),
          { name: $("#fn", el).value.trim() || new URL(url).hostname, url },
        ].slice(0, 6)),
    );
    clearOpportunityCache();
    buzz("success");
    toast("Calendar added Its events join tomorrow's deal", "good");
    close();
    openProfile("conn");
  };
  $$("[data-rm]", el).forEach(
    (b) =>
      (b.onclick = () => {
        set((st) => void st.profile.feeds.splice(+b.dataset.rm, 1));
        clearOpportunityCache();
        close();
        openProfile("conn");
      }),
  );
  $("#sf", el).onchange = (e) => (
    set((st) => void (st.profile.freeOnly = e.target.checked)),
    clearOpportunityCache()
  );
  wireGoogle(el, () => rerender());
  $("#aiTest", el) && ($("#aiTest", el).onclick = async () => {
    const m = $("#aiTestMsg", el);
    m.textContent = "Testing…";
    try {
      const r = await (await fetch(apiBase() + "/api/selftest", { signal: AbortSignal.timeout(30000) })).json();
      m.textContent = r.ok ? `Working (${r.brain}, ${(r.ms / 1000).toFixed(1)}s)` : `Not working: ${r.error || "no answer"}`;
    } catch {
      m.textContent = "Couldn't reach GYST's server. Is it running (npm start)?";
    }
  });
  wireAboutMe(el, () => (close(), openProfile("about")));
  loadChannels(el);
  $("#trySample", el) &&
    ($("#trySample", el).onclick = () => {
      loadSample();
      close();
      toast(
        "Sample people and history added. Remove them any time in Settings → Your data.",
        "good",
      );
      rerender();
    });
  $("#noSample", el) &&
    ($("#noSample", el).onclick = () => {
      clearSample();
      close();
      toast("Sample data removed");
      rerender();
    });
  $("#redo", el).onclick = () => (
    close(),
    (location.hash = "onboarding"),
    location.reload()
  );
  $("#rolo", el).onclick = () => exportRolodex();
  $("#exp", el).onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([exportData()], { type: "application/json" }),
    );
    a.download = "gyst-export.json";
    a.click();
  };
  $("#wipe", el).onclick = () => {
    if ($("#wipe", el).dataset.armed) {
      reset();
      location.hash = "";
      location.reload();
    } else {
      $("#wipe", el).dataset.armed = 1;
      $("#wipe", el).textContent = "Tap again to confirm";
    }
  };
}

// ---------- Weekly luck letter ----------
export function openLetter() {
  const s = get();
  const since = Date.now() - 7 * day;
  const wk = s.ledger.filter((e) => e.at > since);
  const seeds = wk.filter((e) => e.type === "seed");
  const wins = wk.filter((e) => e.type === "win");
  const byKind = {};
  seeds.forEach((e) => (byKind[e.kind] = (byKind[e.kind] || 0) + 1));
  const top = Object.entries(byKind).sort((a, b) => b[1] - a[1])[0];
  const missing = Object.keys(KINDS).filter((k) => !byKind[k]);
  const focus = missing[0] ? KINDS[missing[0]] : null;
  const ppl = s.people.filter((p) => p.addedAt > since).length;
  set((st) => void (st.lastLetter = Date.now()));
  const text = `My GYST week: ${seeds.length} seeds planted, ${wins.length} came back, ${ppl} new people. Making my own luck`;
  const { el } = sheet(
    `<div class="letter"><div class="postcard"><div class="stampBox">${cloverSVG("wink", 40)}</div><p class="eyebrow">Weekly luck letter · ${new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" })}</p>
  <h2>Dear ${esc(s.profile.name)},</h2>
  <p>This week you planted <b>${seeds.length} seed${seeds.length === 1 ? "" : "s"}</b>${wins.length ? `, and <b>${wins.length}</b> came back` : ""}. ${ppl ? `Your constellation grew by <b>${ppl}</b>. ` : ""}${top ? `Your go-to channel was <b>${icon(KINDS[top[0]].icon)} ${KINDS[top[0]].label}</b>.` : "A quiet week is still a week. Luck doesn't keep score."}</p>
  ${focus ? `<p>Next week's focus: <b>${icon(focus.icon)} ${focus.label}</b>. You haven't tried it lately, and new channels widen your luck surface fastest.</p>` : `<p>You used every channel. That's rare. Keep the follow-through going.</p>`}
  <p class="sign">Rooting for you,<br><em>Clover</em></p>
  <div class="pcStats"><span>${icon("seed")} ${seeds.length}</span><span>${icon("bloom")} ${wins.length}</span><span>${icon("star")} ${ppl}</span><span>${icon("sun")} ${streak()}</span></div></div>
  <button class="btn primary wide" id="shareL">${icon("share")} Share my luck card</button></div>`,
    { tall: true },
  );
  $("#shareL", el).onclick = () => shareText(text);
}

// ---------- Google connect row (Settings and People) ----------
export function googleRow() {
  const g = get().profile.google;
  return `<div class="gRow"><span class="gIc">${icon("link")}</span><span class="gT"><b>${g ? "Google connected" : "Connect Google"}</b><small>${g ? `${g.people} people found · synced ${new Date(g.at).toLocaleDateString()}` : "Contacts, Gmail and Calendar"}</small></span><button class="btn ${g ? "ghost" : "primary"}" data-google>${g ? "Sync again" : "Connect"}</button></div><p class="tiny gMsg" aria-live="polite"></p>`;
}
export function wireGoogle(el, after = () => {}) {
  $$("[data-google]", el).forEach((b) => (b.onclick = async () => {
    const msg = b.closest(".gRow").nextElementSibling;
    b.disabled = true;
    try {
      const { syncGoogle } = await import("./google.js");
      const r = await syncGoogle((t) => (msg.textContent = t));
      msg.textContent = `${r.added} new people, ${r.updated} updated.`;
      toast(`${r.added} people added from Google`, "good");
      after();
    } catch (e) {
      msg.textContent = String(e.message || e);
    }
    b.disabled = false;
  }));
}
