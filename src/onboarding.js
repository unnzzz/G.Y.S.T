// Onboarding: 7 quick answers, ~60 seconds, every tap gives Clover more signal.
// Name → life sectors → main goal → stage → (luck map payoff) → your story → what you have → time → city → how you meet people → first deal.
// Every answer is a tap; each one shapes the plan (see INTAKE and the score in engine.js).
import { dictate } from "./voice.js";
import { goalsFromText, goalFrom } from "./goals.js";
import { get, set, today, addXP } from "./store.js";
import {
  SECTORS,
  GOAL_IDEAS,
  STAGES,
  detect,
  dealAll,
  targetsFor,
  milestonesFor,
  CIRCLE,
  mapFrom,
  stageFrom,
  deal,
  sector,
} from "./engine.js";
import { cloverSVG, aiStatus, apiBase } from "./clover.js";
import {
  esc,
  icon,
  glyph,
  noEmoji,
  buzz,
  confetti,
  $,
  $$,
  reduced,
  countUp,
  openLink,
} from "./ui.js";
import { loadOpportunities, scheduleReminders, startResearch, researchState, bestQuest } from "./data.js";
import { privacyHTML, setConsent } from "./privacy.js";
import { rememberLine } from "./care.js";
import { readIntoAbout, aboutForAI } from "./about.js";
import { splitText } from "./goals.js";
import { networkRows, wireNetworks } from "./networks.js";

const STEPS = ["hello", "name", "privacy", "city", "goal", "ask", "goals", "deal"];
let i = 0;
let d; // draft profile
// The first sentence of what someone desires, short enough to quote back in a heading.
const shortGoal = (t) => {
  const first = (t.split(/(?<=[.!?])\s|\n/)[0] || "").trim();
  return first.length > 120 ? first.slice(0, 117).replace(/\s+\S*$/, "") + "…" : first;
};
let xp = 0;
let root;
let onDone;
let oppsPromise = null;
let researchPromise = null;
let dealt = [];

const guessCity = () => {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    const c = tz.split("/").pop().replaceAll("_", " ");
    return /^[A-Z]/.test(c) && !/UTC|GMT/.test(c) ? c : "";
  } catch {
    return "";
  }
};

export function startOnboarding(el, done) {
  root = el;
  onDone = done;
  const p = get().profile;
  d = {
    ...p,
    sectors: [...p.sectors],
    done: [...(p.done || [])],
    circle: [...(p.circle || [])],
    tried: [...(p.tried || [])],
    gear: [...(p.gear || [])],
    link: p.link || "",
    city: p.city || guessCity(),
    targets: get().targets,
  };
  i = get().onboarded ? 1 : 0;
  xp = 0;
  render(1);
}

function say(text, mood = "talk") {
  text = noEmoji(text);
  const page = root.lastElementChild;
  const b = page && $(".bubble", page);
  const c = page && $(".obClover", page);
  if (!b) return;
  c.innerHTML = cloverSVG(mood, 58);
  c.classList.remove("hop");
  void c.offsetWidth;
  c.classList.add("hop");
  b.textContent = "";
  if (reduced()) return (b.textContent = text);
  let k = 0;
  clearInterval(say.t);
  say.t = setInterval(() => {
    b.textContent = text.slice(0, ++k);
    if (k >= text.length) {
      clearInterval(say.t);
      c.innerHTML = cloverSVG(mood === "talk" ? "happy" : mood, 58);
    }
  }, 14);
}

function gain(n, from) {
  xp += n;
  const chip = $(".obXP b", root);
  if (chip) countUp(chip, xp, 450);
  const f = document.createElement("span");
  f.className = "xpFloat";
  f.textContent = `+${n} XP`;
  const r = (from || $(".obXP", root)).getBoundingClientRect();
  f.style.left = r.left + r.width / 2 + "px";
  f.style.top = r.top + "px";
  document.body.append(f);
  setTimeout(() => f.remove(), 1000);
}

const doneRow = () => {
  const done = milestonesFor(d.domain).filter((m) => d.done.includes(m.id));
  return done.length
    ? `<div class="doneRow"><small>Already done</small>${done.map((m) => `<span class="doneChip">${icon("check")}${esc(m.done)}</span>`).join("")}</div>`
    : "";
};

const frame = (
  body,
  { cta = "Continue", disabled = false, skip = false, hideTop = false } = {},
) => `
<div class="ob step-${STEPS[i]}">
  ${
    hideTop
      ? ""
      : `<header class="obTop">
    <button class="iconBtn back" aria-label="Back" ${i <= 1 ? "style=visibility:hidden" : ""}>${icon("back")}</button>
    <div class="obBar" role="progressbar" aria-valuemin="0" aria-valuemax="${STEPS.length - 1}" aria-valuenow="${i}">${STEPS.slice(
      1,
    )
      .map(
        (_, k) =>
          `<i class="${k < i ? "on" : ""} ${k === i - 1 ? "now" : ""}"></i>`,
      )
      .join("")}</div>
    <div class="obXP" aria-label="XP earned">${icon("bolt")}<b>${xp}</b></div>
  </header>
  <div class="obSay"><div class="obClover">${cloverSVG("happy", 58)}</div><p class="bubble" aria-live="polite"></p></div>`
  }
  <div class="obBody">${body}</div>
  <footer class="obFoot">
    ${skip ? `<button class="textBtn skip">Skip for now</button>` : ""}
    <button class="btn primary next" ${disabled ? "disabled" : ""}>${cta} ${icon("arrow")}</button>
  </footer>
</div>`;

// Redraws the goals step in place after a toggle so the chosen lead and ticks update.
function rerenderGoals(w) {
  const html = VIEWS.goals();
  const tmp = document.createElement("div");
  tmp.innerHTML = html;
  $(".goalList", w).replaceWith($(".goalList", tmp));
  WIRE.goals(w);
}

// The chosen goals become the profile: the lead goal drives onboarding, all of them drive the plan.
function applyGoals(gs, lead) {
  d.goals = gs.map(({ id, text, domain, sector, steps }) => ({ id, text, domain, sector, steps, lead: id === lead.id, on: true }));
  d.goal = lead.text;
  d.domain = lead.domain;
  for (const g of [lead, ...gs.filter((x) => x !== lead)])
    if (g.sector && !d.sectors.includes(g.sector) && d.sectors.length < 3) d.sectors.push(g.sector);
  d.targets = targetsFor(lead.domain);
  oppsPromise = loadOpportunities({ goal: d.goal, domain: d.domain, city: d.city }).catch(() => []);
}

// Without AI: the same kind of questions (picture it, where you are, what gets in the way, an
// if-then plan, how ready you feel), asked about each goal found in what they wrote.
// First, what the goal really is (like a good psychologist would ask), then the WOOP questions.
const CLARIFY = {
  design: { q: "What kind of art pulls you most?", kind: "multi", options: ["Painting or drawing", "Illustration or digital", "Photography", "Ceramics or sculpture", "Textiles or fashion", "Something else"] },
  film: { q: "Which part of filmmaking pulls you most?", kind: "multi", options: ["Directing", "Writing", "Cinematography", "Editing", "Producing", "Acting"] },
  music: { q: "What kind of music do you want to make?", kind: "multi", options: ["Writing songs", "Producing beats", "Playing live", "Composing", "Singing", "DJing"] },
  writing: { q: "What do you want to write?", kind: "multi", options: ["Fiction", "Essays or articles", "Poetry", "Screenplays", "A book", "Newsletter"] },
  health: { q: "What kind of movement do you actually enjoy?", kind: "multi", options: ["Walking or hiking", "Gym", "Running", "Dance", "Yoga", "Team sports"] },
  love: { q: "What do you want your life together to feel like?", kind: "text", options: [] },
  friends: { q: "What kind of friendships are you hoping for?", kind: "multi", options: ["People to do things with", "Deep one-on-one", "A regular group", "People in my field"] },
  money: { q: "What is the money for?", kind: "text", options: [] },
};
const DRAWS = { design: "What draws you to it, or which artists inspire you?", film: "Which films or filmmakers made you want to do this?", music: "Which artists or songs made you want to do this?", writing: "Which writers or pieces made you want to do this?" };
function fallbackQuestions(text = "") {
  const found = splitText(text).goals;
  const goals = (found.length ? found : [shortGoal(text)]).slice(0, 4);
  const per = goals.length > 2 ? 4 : 6;
  return goals.flatMap((goal) => {
    const dom = detect(goal).domain;
    const first = CLARIFY[dom] ? { ...CLARIFY[dom] } : { q: "What does this mean to you, in your own words?", kind: "text", options: [] };
    const second = DRAWS[dom] ? { q: DRAWS[dom], kind: "text", options: [] } : { q: "Imagine this goes really well. What does that look like for you?", kind: "text", options: [] };
    return [
      { goal, ...first },
      { goal, q: dom === "love" ? "How do you like to meet new people, if at all?" : "What do you do now, or what have you done before, even small things?", kind: "text", options: [] },
      { goal, ...second },
      { goal, q: "What usually gets in the way, if you're honest?", kind: "multi", options: dom === "love" ? ["Not meeting new people", "Feeling shy", "Past hurt", "No time", "Not sure what I want"] : ["Not knowing where to start", "What people might think", "Finding the time", "Waiting until it's perfect", "Losing steam", "Money"] },
      { goal, q: "When that happens, what's one thing you could do instead?", kind: "text", options: [] },
      { goal, q: "How ready do you feel right now?", kind: "single", options: ["Just curious", "Thinking about it", "Ready to start", "Already on it"] },
    ].slice(0, per);
  });
}

function render(dir = 1) {
  const step = STEPS[i];
  const html = VIEWS[step]();
  const old = root.firstElementChild;
  const wrap = document.createElement("div");
  wrap.className = "obPage " + (dir > 0 ? "in-right" : "in-left");
  wrap.innerHTML = html;
  root.append(wrap);
  if (old) {
    old.classList.add(dir > 0 ? "out-left" : "out-right");
    setTimeout(() => old.remove(), 380);
  }
  requestAnimationFrame(() => wrap.classList.remove("in-right", "in-left"));
  const back = $(".back", wrap);
  if (back) back.onclick = () => go(-1);
  const next = $(".next", wrap);
  if (next) next.onclick = () => go(1);
  const skip = $(".skip", wrap);
  if (skip) skip.onclick = () => go(1);
  WIRE[step]?.(wrap);
}

function go(dir) {
  buzz("light");
  i = Math.max(0, Math.min(STEPS.length - 1, i + dir));
  render(dir);
}
const enable = (w, on) => ($(".next", w).disabled = !on);

// The luckmaxxing intake: ten questions, all taps. Goal is asked earlier; the rest live here.
const INTAKE = {
  intake1: {
    title: "Your story so <em>far</em>",
    sub: "So I don't hand you things you've already done.",
    say: "What have you tried, and where does it jam?",
    qs: [
      { k: "timeline", q: "When do you want this by?", opts: [["month", "This month"], ["3m", "3 months"], ["6m", "6 months"], ["1y", "A year or more"]] },
      { k: "tried", q: "What have you already tried?", multi: true, opts: [["posted", "Posted my work"], ["entered", "Entered contests or festivals"], ["cold", "Cold messages"], ["events", "Went to events"], ["applied", "Applied"], ["none", "Nothing yet"]] },
      { k: "stuck", q: "Where do you get stuck?", opts: [["ideas", "Ideas"], ["building", "Making the thing"], ["outreach", "Putting myself out there"], ["closing", "Following up and closing"]] },
    ],
    texts: [{ k: "traction", ph: "What got traction, and what flopped? (optional)" }],
  },
  intake2: {
    title: "What you've <em>got</em>",
    sub: "Proof and time make every ask easier.",
    say: "Proof, time and tools. The more I know, the better the quests fit.",
    qs: [
      { k: "hoursWeek", q: "Hours a week you can give it", opts: [["2", "Under 2"], ["5", "2 to 5"], ["10", "5 to 10"], ["20", "10 or more"]] },
      { k: "budget", q: "Budget for tickets, gear and fees", opts: [["free", "Free only"], ["low", "Up to $20"], ["mid", "Up to $100"], ["open", "Flexible"]] },
      { k: "gear", q: "What do you have access to?", multi: true, opts: [["phone", "Phone", "phone"], ["laptop", "Laptop", "laptop"], ["camera", "Camera", "camera"], ["studio", "Studio or workspace", "mic"], ["car", "Car", "car"]] },
    ],
    texts: [{ k: "proof", ph: "Portfolio, credentials or a past win (optional)" }],
  },
  intake3: {
    title: "How you <em>meet people</em>",
    sub: "Rooms, 1-on-1s or online first. I'll match it, and your distance.",
    say: "Last one: how far will you go, and how do you like to meet people?",
    qs: [
      { k: "travel", q: "How do you get around?", opts: [["walk", "On foot", "walk"], ["transit", "Transit", "transit"], ["car", "Car", "car"], ["remote", "Online only", "globe"]] },
      { k: "radius", q: "How far will you go?", opts: [["5", "5 miles"], ["15", "15 miles"], ["30", "30 miles"], ["60", "60+ miles"]] },
      { k: "comfort", q: "Where are you most comfortable?", opts: [["rooms", "Rooms on my own"], ["one", "1-on-1 chats"], ["online", "Online first"]] },
    ],
    texts: [{ k: "lane", ph: "Your lane or niche, e.g. horror shorts, indie folk (optional)" }],
  },
};
const chipRow = (c) => `<h3 class="mini">${c.q}</h3><div class="chips" data-k="${c.k}" data-multi="${c.multi ? 1 : 0}">${c.opts
  .map(([v, l, ic]) => {
    const on = c.multi ? (d[c.k] || []).includes(v) : String(d[c.k]) === v;
    return `<button class="chip ${on ? "on" : ""}" data-v="${v}" aria-pressed="${on}">${ic ? icon(ic) + " " : ""}${l}</button>`;
  })
  .join("")}</div>`;
const intakeView = (key) => {
  const c = INTAKE[key];
  return frame(
    `<h2>${c.title}</h2><p class="sub">${c.sub}</p>${c.qs.map(chipRow).join("")}${(c.texts || []).map((t) => `<label class="field"><input data-k="${t.k}" maxlength="140" value="${esc(d[t.k] || "")}" placeholder="${t.ph}"></label>`).join("")}`,
    { skip: true },
  );
};
const wireIntake = (key) => (w) => {
  say(INTAKE[key].say);
  $$(".chips[data-k]", w).forEach((g) => {
    const k = g.dataset.k;
    const multi = g.dataset.multi === "1";
    $$("button", g).forEach((b) => {
      b.onclick = () => {
        const v = b.dataset.v;
        if (multi) {
          const arr = d[k] || (d[k] = []);
          const j = arr.indexOf(v);
          j < 0 ? arr.push(v) : arr.splice(j, 1);
          b.classList.toggle("on", j < 0);
          b.setAttribute("aria-pressed", j < 0);
        } else {
          d[k] = d[k] === v && k !== "travel" && k !== "radius" ? "" : v;
          $$("button", g).forEach((x) => {
            x.classList.toggle("on", x.dataset.v === d[k]);
            x.setAttribute("aria-pressed", x.dataset.v === d[k]);
          });
        }
        buzz("light");
      };
    });
  });
  $$("input[data-k]", w).forEach((inp) => (inp.oninput = () => (d[inp.dataset.k] = inp.value.trim())));
  $(".next", w).onclick = () => (gain(5), go(1));
};

// ---------- views ----------
const VIEWS = {
  hello: () => `
  <div class="ob hello">
    <div class="helloArt"><div class="helloGlow"></div><div class="helloClover">${cloverSVG("happy", 190)}</div></div>
    <h1>Make your own luck</h1>
    <p class="lede">I'm Clover. Tell me what you want, and every morning I'll hand you a few small, real things to do about it: places to go, people to write to, things to apply for.</p>
    <footer class="obFoot"><button class="btn primary next big">Let's make some luck ${icon("arrow")}</button></footer>
  </div>`,

  name: () =>
    frame(
      `
    <h2>First, what should I <em>call you?</em></h2>
    <label class="field big"><input id="nm" autocomplete="given-name" maxlength="30" placeholder="Your first name" value="${esc(d.name)}" enterkeyhint="next"></label>
    <p class="hint">${icon("lock")} Only used to write your drafts. Never shared.</p>`,
      { disabled: !d.name },
    ),

  privacy: () =>
    frame(privacyHTML({ onboarding: true }), { cta: "Sounds good" }),

  sectors: () =>
    frame(
      `
    <h2>Where do you want <em>more luck?</em></h2>
    <p class="sub">Pick up to 3. Your first pick leads.</p>
    <div class="stickers">${SECTORS.map((s, k) => `<button class="sticker c-${s.color} ${d.sectors.includes(s.id) ? "on" : ""}" data-id="${s.id}" style="--r:${[-3, 2, -1, 3, -2, 1, -3][k]}deg" aria-pressed="${d.sectors.includes(s.id)}"><span class="em">${glyph(s.emoji)}</span><span>${s.label}</span><i class="rank">${d.sectors.indexOf(s.id) + 1 || ""}</i></button>`).join("")}</div>`,
      { disabled: !d.sectors.length },
    ),

  goal: () =>
    frame(
      `
    <h2>What do you want most right now?</h2>
    <p class="sub">Be as detailed as you can: what you want, why it matters, what you've done so far and what's in the way. Type it or say it.</p>
    <label class="field area goalBox"><textarea id="goal" rows="9" maxlength="6000" placeholder="I want to…">${esc(d.desire || d.goal)}</textarea></label>
    <button type="button" class="btn ghost wide micBtn" id="voice">${icon("mic")}<span class="vOff">Say it instead</span><span class="vOn">Listening… tap to stop</span></button>`,
      { disabled: (d.desire || d.goal).length < 4 },
    ),

  ask: () =>
    frame(
      `
    <h2>${new Set((d.questions || []).map((q) => q.goal)).size > 1 ? "A few questions about each" : "Tell me a bit more"}</h2>
    <p class="sub">${d.vague ? "That's a big one, so let's make it clearer together." : "Two quick ones per goal is enough to start. Clover asks the rest over the next few days, one a day."}</p>
    <div class="askList ${d.showAll ? "all" : ""}">${(d.questions || [])
      .map(
        (q, k, all) => `${q.goal && (k === 0 || all[k - 1].goal !== q.goal) && new Set(all.map((x) => x.goal)).size > 1 ? `<h2 class="askGoal">${esc(q.goal.charAt(0).toUpperCase() + q.goal.slice(1))}</h2>` : ""}<section class="askQ ${all.slice(0, k).filter((x) => x.goal === q.goal).length >= 2 ? "later" : ""}" data-k="${k}"><h3>${esc(q.q)}</h3>
        ${q.options?.length ? `<div class="chips" data-kind="${q.kind}">${q.options.map((o) => `<button type="button" class="chip ${((d.answerMap || {})[k] || []).includes(o) ? "on" : ""}" data-o="${esc(o)}" aria-pressed="${((d.answerMap || {})[k] || []).includes(o)}">${esc(o)}</button>`).join("")}</div>` : ""}
        <label class="field"><input data-free="${k}" maxlength="300" placeholder="${q.options?.length ? "Anything else? (optional)" : "Your answer"}" value="${esc((d.freeMap || {})[k] || "")}"></label></section>`,
      )
      .join("")}
    ${(d.questions || []).length > 2 * new Set((d.questions || []).map((x) => x.goal)).size ? `<button type="button" class="btn ghost wide" id="askMore">${d.showAll ? "Show fewer questions" : "Answer more now (optional)"}</button>` : ""}
    <section class="askQ"><h3>Have a resume, portfolio or reel?</h3><p class="sub">Optional. Clover reads it so it doesn't ask what you've already done and can match you to people looking for someone like you.</p>
      <label class="pill">${icon("plus")} <span id="obAbMsg">Add a file</span><input type="file" id="obAb" accept="application/pdf,image/*,.txt,.md" hidden></label>
      <label class="field"><input id="obReel" maxlength="300" placeholder="Link to your reel, site or portfolio (optional)" value="${esc(d.reel || "")}"></label></section></div>`,
      { cta: "Make my plan" },
    ),

  goals: () =>
    frame(
      `
    <h2>${d.goalList.length > 1 ? `Your plan: ${d.goalList.length} goals` : "Your plan"}</h2>
    <p class="sub">${d.goalList.length > 1 ? "Pick the one to start with. The others take turns. Each has smaller goals, and every day's quests move one of them forward." : "Your goal, broken into smaller goals. Every day's quests move one of them forward."}</p>
    <div class="goalList">${d.goalList
      .map(
        (g) => `<article class="goalCard ${g.on ? "on" : ""} ${g.lead ? "lead" : ""}" data-g="${g.id}">
      <header><button type="button" class="gLead" aria-pressed="${!!g.lead}">${icon(g.lead ? "star" : "target")}<span>${g.lead ? "Starting here" : "Start with this one"}</span></button>
      <button type="button" class="gOn" aria-pressed="${g.on}" aria-label="Include this goal"><span class="box">${icon("check")}</span></button></header>
      <input class="gText" value="${esc(g.text)}" maxlength="90" aria-label="Goal">
      <p class="mini">Smaller goals</p>
      <ol class="gSteps">${g.steps.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>
    </article>`,
      )
      .join("")}</div>
    <div class="wowSlot" aria-live="polite"></div>`,
      { cta: "Looks right" },
    ),

  stage: () => {
    const ms = milestonesFor(d.domain);
    return frame(
      `
    <h2>What have you <em>already done?</em></h2>
    <p class="sub">Tap everything that's true for “${esc(d.goal)}”. I'll skip it and build on it.</p>
    <div class="checks" role="group" aria-label="Already done">${ms.map((m) => `<button class="check ${d.done.includes(m.id) ? "on" : ""}" data-m="${m.id}" aria-pressed="${d.done.includes(m.id)}"><span class="box">${icon("check")}</span><span>${esc(m.done)}</span></button>`).join("")}</div>
    <h3 class="mini">Who's already in your corner?</h3>
    <div class="checks two" role="group" aria-label="Your circle">${CIRCLE.map((c) => `<button class="check ${d.circle.includes(c.id) ? "on" : ""}" data-c="${c.id}" aria-pressed="${d.circle.includes(c.id)}"><span class="box">${icon("check")}</span><span>${esc(c.label)}</span></button>`).join("")}</div>
    <label class="field linkField"><input id="lnk" type="url" inputmode="url" autocomplete="url" placeholder="Link to your work or profile (optional)" value="${esc(d.link)}"></label>`,
      { cta: "Build my map" },
    );
  },

  network: () =>
    frame(
      `
    <h2>Bring your <em>people</em></h2>
    <p class="sub">Clover finds who you already know in ${esc(d.goal ? "“" + d.goal + "”" : "your field")}, so your first quests use real names. Everything stays on this device.</p>
    ${networkRows({ compact: true })}
    <p class="tiny netNote"></p>`,
      { cta: "Continue", skip: true },
    ),

  map: () =>
    frame(
      `
    <h2>Your <em>luck map</em></h2>
    <p class="sub">Built from what you've done and who you know. Tap to switch any off. It updates as you log wins and add people.</p>
    ${doneRow()}
    <div class="thinking"><div class="dots"><i></i><i></i><i></i></div><span>Mapping where your luck lives…</span></div>
    <ol class="targets"></ol>`,
      { cta: "Looks right" },
    ),

  time: () =>
    frame(`
    <h2>How much <em>time</em> a day?</h2>
    <p class="sub">Clover sizes every quest to fit. You can change it any time.</p>
    <div class="seg">${[5, 15, 30, 60].map((m) => `<button class="${d.minutes === m ? "on" : ""}" data-m="${m}">${m < 60 ? m + " min" : "1 hr+"}</button>`).join("")}</div>`),

  city: () =>
    frame(
      `
    <h2>Where are you based?</h2>
    <p class="sub">For events, people and calls near you.</p>
    <label class="field big withIcon">${icon("pin")}<input id="city" autocomplete="off" placeholder="Start typing your city" value="${esc(d.city)}" enterkeyhint="next" role="combobox" aria-expanded="false" aria-controls="cityList"></label>
    <ul class="cityList" id="cityList" role="listbox"></ul>
`,
      { disabled: !d.city, skip: true },
    ),

  intake1: () => intakeView("intake1"),
  intake2: () => intakeView("intake2"),
  intake3: () => intakeView("intake3"),

  deal: () => `
  <div class="ob dealStep">
    <div class="obSay"><div class="obClover">${cloverSVG("wow", 58)}</div><p class="bubble" aria-live="polite"></p></div>
    <h2 class="dealH">Your first <em>deal</em></h2>
    <div class="table" aria-live="polite"><div class="deck">${[0, 1, 2, 3, 4].map(() => `<i></i>`).join("")}</div></div>
    <p class="sub center tapHint">Tap each card to flip it.</p>
    <div class="commit" hidden>
      <h3 class="mini">When should I deal tomorrow's cards?</h3>
      <div class="seg">${["07:00", "08:00", "09:00"].map((t) => `<button class="${d.deliverAt === t ? "on" : ""}" data-at="${t}">${t.replace(/^0/, "")}</button>`).join("")}</div>
    </div>
    <footer class="obFoot"><button class="btn primary next" disabled>Start my day ${icon("arrow")}</button></footer>
  </div>`,
};

// ---------- wiring ----------
const WIRE = {
  hello: (w) => {
    $(".next", w).onclick = () => {
      buzz("medium");
      confetti(innerWidth / 2, innerHeight * 0.3, 16);
      go(1);
    };
  },
  privacy: (w) => {
    say("The plain version of what I keep and what I send.");
    $(".next", w).onclick = () => (setConsent(true), gain(5), go(1));
    $("#noAI", w).onclick = () => (setConsent(false), go(1));
  },
  name: (w) => {
    say("Hi! I'm Clover, your luck sidekick.");
    const inp = $("#nm", w);
    setTimeout(() => inp.focus(), 350);
    let greeted = false;
    inp.oninput = () => {
      d.name = inp.value.trim().replace(/^./, (c) => c.toUpperCase());
      enable(w, d.name.length > 0);
      clearTimeout(inp.t);
      inp.t = setTimeout(
        () =>
          d.name &&
          say(
            `Nice to meet you, ${d.name}! Let's get your luck moving.`,
            "happy",
          ),
        450,
      );
    };
    inp.onkeydown = (e) => {
      e.key === "Enter" && d.name && $(".next", w).click();
    };
    $(".next", w).onclick = () => {
      if (!greeted) gain(5);
      greeted = true;
      go(1);
    };
  },
  sectors: (w) => {
    say(`Where would a bit of luck change things for you, ${d.name}?`);
    const comment = {
      career: "Career luck: warm intros beat cold applications.",
      creative:
        "Creative luck is mostly being seen. I'll get your work out there.",
      money: "Money luck hides in grants and asks people never make.",
      friends: "Friend luck = showing up to the same thing twice.",
      love: "Love I keep to exposure only: classes, clubs, events. Never cold outreach.",
      city: "City luck lives on waitlists and neighbourhood boards.",
      health: "Energy is the luck multiplier. Good pick.",
    };
    $$(".sticker", w).forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.id;
        if (d.sectors.includes(id))
          d.sectors = d.sectors.filter((x) => x !== id);
        else if (d.sectors.length < 3) {
          d.sectors.push(id);
          say(comment[id], "happy");
          buzz("light");
          const r = b.getBoundingClientRect();
          confetti(r.left + r.width / 2, r.top + r.height / 2, 8);
        } else {
          b.animate(
            [
              { transform: "translateX(-6px)" },
              { transform: "translateX(6px)" },
              { transform: "none" },
            ],
            240,
          );
          say("Three's the max. Focus is a superpower.", "wink");
          return;
        }
        $$(".sticker", w).forEach((x) => {
          const k = d.sectors.indexOf(x.dataset.id);
          x.classList.toggle("on", k >= 0);
          x.setAttribute("aria-pressed", k >= 0);
          $(".rank", x).textContent = k >= 0 ? k + 1 : "";
        });
        enable(w, d.sectors.length > 0);
      };
    });
    $(".next", w).onclick = () => {
      gain(5);
      go(1);
    };
  },
  goal: (w) => {
    say("The more detail, the better I can find real people and places for you.");
    const ta = $("#goal", w);
    const update = () => {
      d.desire = ta.value.trim();
      d.goal = shortGoal(d.desire);
      enable(w, d.desire.length > 3);
    };
    ta.oninput = update;
    dictate($("#voice", w), ta, () => (update(), (ta.scrollTop = ta.scrollHeight)));
    setTimeout(() => ta.focus(), 350);
    update();
    $(".next", w).onclick = async () => {
      const btn = $(".next", w);
      btn.disabled = true;
      say("Reading what you wrote. This takes about 20 seconds…", "think");
      btn.innerHTML = "Thinking…";
      d.questions = null;
      if (await aiStatus()) {
        try {
          const r = await fetch(apiBase() + "/api/followups", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ desire: d.desire, city: d.city, about: aboutForAI() }), signal: AbortSignal.timeout(60000) });
          const j = await r.json();
          if (j.questions?.length) ((d.questions = j.questions.slice(0, 24)), (d.vague = j.vague));
        } catch {}
      }
      if (!d.questions) d.questions = fallbackQuestions(d.desire);
      d.answerMap = {};
      d.freeMap = {};
      btn.disabled = false;
      gain(10);
      go(1);
    };
  },
  ask: (w) => {
    say(d.vague ? "Let's narrow it down so I can find the exact things." : "Quick ones. Tap what's true.");
    $$(".askQ[data-k]", w).forEach((sec) => {
      const k = +sec.dataset.k;
      const q = d.questions[k];
      $$(".chip", sec).forEach((c) => (c.onclick = () => {
        const cur = (d.answerMap[k] ||= []);
        const o = c.dataset.o;
        if (q.kind === "single") cur.splice(0, cur.length, ...(cur.includes(o) ? [] : [o]));
        else cur.includes(o) ? cur.splice(cur.indexOf(o), 1) : cur.push(o);
        $$(".chip", sec).forEach((x) => { const on = cur.includes(x.dataset.o); x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
        buzz("light");
      }));
      const f = $("[data-free]", sec);
      f.oninput = () => (d.freeMap[k] = f.value.trim());
    });
    const ob = $("#obAb", w);
    ob.onchange = async () => {
      const f = ob.files[0];
      if (!f) return;
      $("#obAbMsg", w).textContent = "Reading " + f.name + "…";
      try {
        const n = await readIntoAbout({ file: f });
        $("#obAbMsg", w).textContent = `Read ${f.name}: ${n} things noted`;
      } catch (e) {
        $("#obAbMsg", w).textContent = String(e.message || e).slice(0, 80);
      }
    };
    $("#obReel", w).oninput = (e) => (d.reel = e.target.value.trim());
    $("#askMore", w) && ($("#askMore", w).onclick = () => {
      d.showAll = !d.showAll;
      $(".askList", w).classList.toggle("all", d.showAll);
      $("#askMore", w).textContent = d.showAll ? "Show fewer questions" : "Answer more now (optional)";
    });
    $(".next", w).onclick = async () => {
      if (d.reel) {
        const u = /^https?:/.test(d.reel) ? d.reel : "https://" + d.reel;
        set((s) => void ((s.profile.about ||= { notes: "", summary: "", facts: [], links: [], files: [] }).links.some((l) => l.url === u) || s.profile.about.links.push({ label: "Reel", url: u })));
      }
      d.answers = d.questions.map((q, k) => ({ goal: q.goal || "", q: q.q, a: [...(d.answerMap[k] || []), d.freeMap[k]].filter(Boolean).join("; ") })).filter((x) => x.a);
      if (d.answers.some((x) => /\bfree only\b/i.test(x.a))) d.budget = "free";
      // Questions left unanswered come back as daily questions, one a day.
      d.laterQs = d.questions.filter((q, k) => !d.answers.some((a) => a.q === q.q && a.goal === (q.goal || ""))).map((q) => ({ goal: q.goal || "", q: q.q, options: q.options || [], kind: q.kind }));
      const btn = $(".next", w);
      btn.disabled = true;
      say("Making a plan for each goal from your answers. About 15 seconds…", "think");
      btn.innerHTML = "Making your plan…";
      const local = goalsFromText(d.desire || d.goal);
      let list = local.goals;
      d.why = local.why;
      d.obstacle = local.obstacle;
      // One small call per goal, in parallel, each with every answer about that goal: faster, and
      // nothing they said gets lost in one big request. Falls back per goal if a call fails.
      const named = [...new Set((d.questions || []).map((q) => q.goal).filter(Boolean))];
      if (named.length && (await aiStatus())) {
        const one = async (goal) => {
          try {
            const r = await fetch(apiBase() + "/api/goals", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ single: true, desire: goal, city: d.city, answers: d.answers.filter((a) => a.goal === goal) }), signal: AbortSignal.timeout(60000) });
            const j = await r.json();
            const g = j.goals?.[0];
            return g?.text ? goalFrom(g.text, { domain: g.domain, steps: g.steps?.length ? g.steps : undefined, asked: goal }) : goalFrom(goal, { asked: goal });
          } catch {
            return goalFrom(goal, { asked: goal });
          }
        };
        list = await Promise.all(named.map(one));
      } else if (await aiStatus()) {
        try {
          const r = await fetch(apiBase() + "/api/goals", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ desire: d.desire, city: d.city, answers: d.answers }), signal: AbortSignal.timeout(90000) });
          const j = await r.json();
          if (j.goals?.length) list = j.goals.filter((g) => g.text).map((g) => goalFrom(g.text, { domain: g.domain, steps: g.steps?.length ? g.steps : undefined }));
        } catch {}
      }
      if (!list.length) list = [goalFrom(d.goal || d.desire)];
      // Answers follow their goal's new, sharper wording, so research gets all of them.
      for (const g of list) if (g.asked) for (const a of d.answers) if (a.goal === g.asked) a.goal = g.text;
      list.forEach((g, k) => (g.lead = k === 0));
      const dom = detect(d.desire || d.goal);
      if (list[0].domain === "general") list[0].domain = dom.domain;
      d.goalList = list;
      applyGoals(list, list[0]);
      for (const q of d.laterQs || []) { const g = list.find((x) => x.asked === q.goal); if (g) q.goal = g.text; }
      // Research starts now, while they read their plan. It only restarts if they change the goals.
      commitDraft();
      researchSig = goalSig(list.filter((g) => g.on !== false));
      researchPromise = startResearch({ profile: { ...get().profile, ...d }, force: true }).catch(() => {});
      btn.disabled = false;
      gain(10);
      go(1);
    };
  },
  goals: (w) => {
    say(d.goalList.length > 1 ? `${d.goalList.length} goals. Every one gets a quest each day.` : "Here's your plan.", "wow");
    showWow(w);
    const list = () => d.goalList;
    const sync = () => enable(w, list().some((g) => g.on));
    $$(".goalCard", w).forEach((card) => {
      const g = list().find((x) => x.id === card.dataset.g);
      $(".gOn", card).onclick = () => {
        g.on = !g.on;
        if (!g.on && g.lead) {
          g.lead = false;
          const nx = list().find((x) => x.on);
          if (nx) nx.lead = true;
        }
        buzz("light");
        rerenderGoals(w);
      };
      $(".gLead", card).onclick = () => {
        list().forEach((x) => (x.lead = x === g));
        g.on = true;
        buzz("light");
        rerenderGoals(w);
      };
      $(".gText", card).oninput = (e) => {
        g.text = e.target.value;
        const dd = detect(g.text).domain;
        if (dd !== "general") g.domain = dd;
      };
    });
    sync();
    $(".next", w).onclick = () => {
      const gs = list().filter((x) => x.on);
      const lead = gs.find((x) => x.lead) || gs[0];
      gs.forEach((x) => (x.lead = x === lead));
      applyGoals(gs, lead);
      commitDraft();
      // Research already started on the ask step; only goals they changed need it again.
      if (goalSig(gs) !== researchSig) researchPromise = startResearch({ profile: { ...get().profile, ...d }, force: true }).catch(() => {});
      gain(10);
      go(1);
    };
  },
  stage: (w) => {
    say("Nothing ticked is fine too. It just tells me where to start.");
    const ms = milestonesFor(d.domain);
    const toggle = (list, id, b) => {
      const k = list.indexOf(id);
      if (k < 0) list.push(id);
      else list.splice(k, 1);
      b.classList.toggle("on", k < 0);
      b.setAttribute("aria-pressed", k < 0);
      buzz("light");
    };
    $$("[data-m]", w).forEach((b) => {
      b.onclick = () => {
        toggle(d.done, b.dataset.m, b);
        const n = d.done.length;
        say(
          n === 0
            ? "Starting fresh. I'll keep the first steps light."
            : n >= ms.length - 1
              ? "You're well on your way. I'll aim at the next tier."
              : `${n} down. I'll start from what's next.`,
          "happy",
        );
      };
    });
    $$("[data-c]", w).forEach((b) => {
      b.onclick = () => toggle(d.circle, b.dataset.c, b);
    });
    const l = $("#lnk", w);
    l.oninput = () => {
      d.link = l.value.trim().slice(0, 300);
    };
    $(".next", w).onclick = () => {
      d.stage = stageFrom(d.done.length, ms.length);
      d.targets = mapFrom(d);
      gain(10);
      go(1);
    };
  },
  network: (w) => {
    say("Optional, but it's how I get specific. LinkedIn takes 2 minutes.");
    const note = $(".netNote", w);
    const sync = () => {
      const p = get().profile;
      d.circle = [...new Set([...d.circle, ...p.circle])];
      d.done = [...new Set([...d.done, ...p.done])];
      const people = get().people.length;
      const inField = get().people.filter((x) => x.inField).length;
      note.textContent = people
        ? `${people} people in your constellation${inField ? `, ${inField} already in your field` : ""}.`
        : "";
      if (inField)
        say(
          `${inField} of your people already work in your field. I'll use them.`,
          "wow",
        );
    };
    wireNetworks(w, sync, openLink, d.domain);
    sync();
    const next = () => {
      d.targets = mapFrom(d);
      gain(get().people.length ? 15 : 5);
      go(1);
    };
    $(".next", w).onclick = next;
    $(".skip", w) && ($(".skip", w).onclick = next);
  },
  map: (w) => {
    say("Give me a sec, I'm mapping it…", "think");
    const ol = $(".targets", w);
    const think = $(".thinking", w);
    $(".next", w).disabled = true;
    const local = d.targets;
    const smart = aiStatus().then((ok) =>
      ok
        ? fetch(apiBase() + "/api/breakdown", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              goal: d.goal,
              stage: d.stage,
              city: d.city,
              done: milestonesFor(d.domain)
                .filter((m) => d.done.includes(m.id))
                .map((m) => m.done),
              circle: CIRCLE.filter((c) => d.circle.includes(c.id)).map(
                (c) => c.label,
              ),
            }),
            signal: AbortSignal.timeout(9000),
          })
            .then((r) => r.json())
            .then((j) =>
              j.targets?.length >= 3
                ? j.targets.map((t, k) => ({ id: "t" + k, text: t, on: k < 5 }))
                : local,
            )
            .catch(() => local)
        : local,
    );
    Promise.all([
      smart,
      new Promise((r) => setTimeout(r, reduced() ? 50 : 1300)),
    ]).then(([t]) => {
      d.targets = t;
      think.remove();
      d.targets.forEach((t, k) => {
        const li = document.createElement("li");
        li.className = "target " + (t.on ? "on" : "");
        li.innerHTML = `<button aria-pressed="${t.on}"><span class="tn">${k + 1}</span><span class="tt">${esc(t.text)}</span><span class="tick">${icon("check")}</span></button>`;
        li.style.animationDelay = k * 110 + "ms";
        ol.append(li);
        $("button", li).onclick = () => {
          t.on = !t.on;
          li.classList.toggle("on", t.on);
          $("button", li).setAttribute("aria-pressed", t.on);
          buzz("light");
          $(".next", w).disabled = !d.targets.some((x) => x.on);
        };
      });
      setTimeout(
        () => {
          $(".next", w).disabled = false;
          say(
            `${d.targets.length} targets. I'll find luck for each one.`,
            "happy",
          );
        },
        d.targets.length * 110 + 200,
      );
    });
    $(".next", w).onclick = () => (gain(10), go(1));
  },
  time: (w) => {
    say("Tiny moves compound. How long can you give it?");
    $$(".seg button", w).forEach(
      (b) =>
        (b.onclick = () => {
          d.minutes = +b.dataset.m;
          buzz("light");
          $$(".seg button", w).forEach((x) =>
            x.classList.toggle("on", x === b),
          );
          say(
            d.minutes <= 5
              ? "5 minutes is plenty. Tiny moves compound."
              : d.minutes >= 60
                ? "An hour a day? We're going to do big things."
                : "Perfect. Room for one stretch a day.",
            "happy",
          );
        }),
    );
    $(".next", w).onclick = () => (gain(5), go(1));
  },
  city: (w) => {
    say(d.city ? `Looks like you're near ${d.city}. Right?` : "Which city are you in?");
    const c = $("#city", w), list = $("#cityList", w);
    let t;
    const pick = (v) => {
      c.value = d.city = v;
      list.innerHTML = "";
      c.setAttribute("aria-expanded", "false");
      enable(w, true);
    };
    c.oninput = () => {
      d.city = c.value.trim();
      enable(w, !!d.city);
      clearTimeout(t);
      t = setTimeout(async () => {
        const q = c.value.trim();
        if (q.length < 2) return (list.innerHTML = "");
        try {
          const { cities = [] } = await (await fetch(apiBase() + "/api/cities?q=" + encodeURIComponent(q), { signal: AbortSignal.timeout(6000) })).json();
          if (c.value.trim() !== q) return;
          list.innerHTML = cities.map((x) => `<li role="option"><button type="button" data-c="${esc(x)}">${icon("pin")} ${esc(x)}</button></li>`).join("");
          c.setAttribute("aria-expanded", cities.length ? "true" : "false");
          $$("[data-c]", list).forEach((b) => (b.onclick = () => (pick(b.dataset.c), buzz("light"))));
        } catch {}
      }, 200);
    };
    c.onkeydown = (e) => e.key === "Enter" && d.city && $(".next", w).click();
    $(".next", w).onclick = () => {
      gain(5);
      go(1);
    };
  },

  intake1: wireIntake("intake1"),
  intake2: wireIntake("intake2"),
  intake3: wireIntake("intake3"),
  deal: async (w) => {
    if (d.budget === "free") d.freeOnly = true;
    // Commit the profile now so the engine can score against it.
    set((s) => {
      const { targets, goalList, questions, answerMap, freeMap, reel, showAll, wow, ...profile } = d;
      s.profile = { ...s.profile, ...profile };
      s.targets = targets;
    });
    say("Pulling together your first cards…", "think");
    const table0 = $(".table", w);
    table0.insertAdjacentHTML("beforeend", `<p class="sub center researchNote">A few seconds. Clover keeps researching in the background and adds more as it finds them.</p>`);
    // Up to 12 seconds for research; after that, deal what's ready and let the rest land on Today.
    const pending = researchPromise || startResearch({ profile: { ...get().profile, ...d } });
    const finished = await Promise.race([pending.then(() => true), new Promise((r) => setTimeout(() => r(false), 12000))]);
    $(".researchNote", w)?.remove();
    say("Shuffling…", "think");
    const opps =
      (await Promise.race([
        oppsPromise || Promise.resolve([]),
        new Promise((r) => setTimeout(() => r([]), 2500)),
      ])) || [];
    dealt = dealAll(opps, { dayIndex: 0 });
    // Cards dealt before research finished are swapped for researched ones when it lands, unless touched.
    if (!finished) dealt.forEach((q) => (q.quick = true));
    if (d.wow) {
      dealt = [{ ...d.wow, manual: true, quick: false }, ...dealt.filter((q) => q.title !== d.wow.title)].slice(0, 5);
    }
    const table = $(".table", w);
    await new Promise((r) => setTimeout(r, reduced() ? 0 : 700));
    table.innerHTML = dealt.map((q, k) => cardBack(q, k)).join("");
    if (!dealt.length) {
      table.innerHTML = `<p class="sub center">${researchState(d.goal) === "no-ai" ? "Clover needs a Gemini or Claude key on the server to research your goal. Your first cards will come from people you add and flyers you snap." : "Clover couldn't confirm anything specific yet. It will keep looking and deal your cards on Today."}</p>`;
      $(".tapHint", w) && ($(".tapHint", w).hidden = true);
      $(".commit", w).hidden = false;
      $(".next", w).disabled = false;
    } else say(finished ? `${d.name}, your ${dealt.length} cards are in. Each one names the exact place to go.` : `${d.name}, here's a start. More researched cards land on Today in a minute or two.`, "wow");
    let flipped = 0;
    $$(".flip", table).forEach(
      (c) =>
        (c.onkeydown = (e) => {
          (e.key === "Enter" || e.key === " ") && c.click();
        }),
    );
    $$(".flip", table).forEach(
      (c) =>
        (c.onclick = () => {
          if (c.classList.contains("flipped")) return;
          c.classList.add("flipped");
          buzz("medium");
          flipped++;
          const r = c.getBoundingClientRect();
          if (c.dataset.diff === "wild")
            confetti(r.left + r.width / 2, r.top + 40, 18);
          if (flipped === dealt.length) {
            $(".tapHint", w).textContent =
              `${dealt.length} quests across your goals. Do any one and it counts.`;
            $(".commit", w).hidden = false;
            $(".next", w).disabled = false;
            say(
              "That's your day. Do any one and a seed drops into your garden.",
              "happy",
            );
          }
        }),
    );
    $$(".commit .seg button", w).forEach(
      (b) =>
        (b.onclick = () => {
          d.deliverAt = b.dataset.at;
          buzz("light");
          $$(".commit .seg button", w).forEach((x) =>
            x.classList.toggle("on", x === b),
          );
        }),
    );
    $(".next", w).onclick = () => finish();
  },
};

function cardBack(q, k) {
  const label = { easy: "Easy win", stretch: "Stretch", wild: "Wild card" }[
    q.diff
  ];
  return `<div class="flip d-${q.diff}" data-diff="${q.diff}" style="--k:${k}" role="button" tabindex="0" aria-label="Flip ${label} card"><span class="flipIn">
    <span class="face back"><span class="logoMark">${cloverSVG("happy", 40)}</span><span class="bk">${label}</span></span>
    <span class="face front"><span class="rar">${label} · ${q.min} min</span><img src="./${{ easy: "pearl", stretch: "loop", wild: "twist" }[q.diff] || "pearl"}.webp" alt="" class="orb"><b>${esc(q.title)}</b></span>
  </span></div>`;
}

let researchSig = "";
const goalSig = (gs) => gs.map((g) => g.text.toLowerCase().trim()).sort().join("|");
// Save what we have so far, so research, dealing and the daily question can use it.
function commitDraft() {
  set((s) => {
    const { targets, goalList, questions, answerMap, freeMap, reel, showAll, wow, ...profile } = d;
    s.profile = { ...s.profile, ...profile };
  });
}

// While they read their plan, Clover shows the single best thing it has found so far.
async function showWow(w) {
  const slot = $(".wowSlot", w);
  if (!slot || d.wowSeen) return;
  const t0 = Date.now();
  let best = null;
  while (!best && Date.now() - t0 < 45000 && slot.isConnected) {
    const opps = await Promise.race([oppsPromise || Promise.resolve([]), new Promise((r) => setTimeout(() => r([]), 4000))]).catch(() => []);
    best = bestQuest(dealAll(opps || [], { dayIndex: 0 }).filter((q) => q.url && !q.stepOf));
    if (!best) await new Promise((r) => setTimeout(r, 3000));
  }
  if (!best || !slot.isConnected) return;
  d.wowSeen = true;
  const when = best.date || best.eventDate;
  const because = rememberLine(best, { ...get().profile, ...d });
  slot.innerHTML = `<article class="wowCard"><p class="mini">While you read this, Clover found one</p><h3>${esc(best.title)}</h3>
    <p>${esc(because || best.why).slice(0, 220)}</p>
    ${when || best.priceText || best.address ? `<p class="tiny">${[when ? new Date(when + "T12:00:00").toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" }) : "", best.time, best.priceText, best.address?.split(",")[0]].filter(Boolean).map(esc).join(" · ")}</p>` : ""}
    <div class="rowBtns"><button class="btn coral" id="wowYes">I want it</button><button class="btn ghost" id="wowNo">Not for me</button></div></article>`;
  say("Found something for you already.", "wow");
  buzz("medium");
  $("#wowYes", slot).onclick = () => {
    d.wow = best;
    buzz("success");
    confetti(innerWidth / 2, slot.getBoundingClientRect().top, 18);
    slot.innerHTML = `<p class="sub">${icon("check")} It's first in your hand.</p>`;
  };
  $("#wowNo", slot).onclick = () => {
    set((s) => void ((s.ratings ||= {})[best.url || best.id] = "meh"));
    slot.innerHTML = `<p class="sub">Got it. Clover won't show that one.</p>`;
  };
}

function finish() {
  buzz("success");
  confetti(innerWidth / 2, innerHeight * 0.4, 30);
  set((s) => {
    s.profile.deliverAt = d.deliverAt;
    for (const q of dealt) s.quests[q.id] = q;
    s.deals[today()] = dealt.map((q) => q.id);
    if (!s.onboarded) {
      addXP(s, xp);
      s.ledger.push({
        id: crypto.randomUUID?.() || String(Date.now()),
        type: "start",
        at: Date.now(),
        text: "Started GYST",
        kind: "start",
        xp,
      });
    }
    s.onboarded = true;
  });
  scheduleReminders();
  onDone();
}
