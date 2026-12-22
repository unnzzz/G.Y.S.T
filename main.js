const uid = () =>
  crypto.randomUUID?.() || crypto.getRandomValues(new Uint32Array(4)).join("-");
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/wght-italic.css";
import "./style.css";
import { pics, decor, landscape } from "./art";
import {
  types as chTypes,
  channels,
  sourceLabel,
  laneOf,
  linkFor,
  ecosystem,
  scenarios,
  intake,
} from "./channels";
import {
  sources,
  byId,
  ready,
  tellCors,
  hunterDomain,
  apolloSearch,
  pdlSearch,
  tmdbFilm,
  googleContacts,
} from "./sources";
import { ask, hasAI } from "./ai";
import {
  createIcons,
  ArrowRight,
  ArrowUpRight,
  ArrowDown,
  CirclePlay,
  Sparkles,
  Clock3,
  X,
  Settings,
  Sun,
  Flower2,
  Check,
  Plus,
  RefreshCw,
  Search,
  Mail,
  Copy,
  Users,
  Radar,
  MessageCircle,
  Camera,
  KeyRound,
  Shuffle,
} from "lucide";
import { Capacitor } from "@capacitor/core";
import { Share } from "@capacitor/share";
import { Browser } from "@capacitor/browser";
const main = document.querySelector("main"),
  modal = document.querySelector("dialog");
const icons = () =>
  createIcons({
    icons: {
      ArrowRight,
      ArrowUpRight,
      ArrowDown,
      CirclePlay,
      Sparkles,
      Clock3,
      X,
      Settings,
      Sun,
      Flower2,
      Check,
      Plus,
      RefreshCw,
      Search,
      Mail,
      Copy,
      Users,
      Radar,
      MessageCircle,
      Camera,
      KeyRound,
      Shuffle,
    },
  });
const icon = (n) => '<i data-lucide="' + n + '"></i>',
  arrow = icon("arrow-right");
const btn = (label, action, cls = "") =>
  `<button class="${cls}" data-act="${action}">${label}</button>`;
const brand =
  '<a href="#home" class="brand"><img src="/logo.svg" alt="">GYST</a>';
const tag = (s) => '<div class="tag">' + icon("sparkles") + s + "</div>";
const types = ["Easy win", "Stretch", "Wild card"],
  minutes = [5, 15, 10];
function landing() {
  const card = (i, color) =>
    `<button class="card ${color}" data-act="sample:${i}"><i>✦</i>${pics[i]}<b class="serif">${types[i]}</b><span>${icon("clock-3")}${minutes[i]} min</span><i>✦</i></button>`;
  return `<div class="intro" id="home"><header>${brand}<nav><a href="#how">How it works</a><a href="#quests">Quests</a><a href="#faq">FAQ</a></nav>${btn("Open app " + icon("arrow-up-right"), "start", "btn small")}</header>
<div class="hero"><div>${tag("Your daily luck engine")}<h1>Make your<br>own <em>luck.<svg viewBox="0 0 230 20"><path d="M4 16Q84 -4 225 9Q114 4 45 17" fill="none" stroke="#f46554" stroke-width="5" stroke-linecap="round"/></svg></em></h1>
<p>GYST deals you three personal quests a day to meet more people, find opportunities, and get closer to your goals.</p><div class="row">${btn("Get started " + arrow, "start", "btn")}<a class="link" href="#how">${icon("circle-play")} How it works</a></div></div><div class="scene">${decor}${card(1, "blue")}${card(2, "purple")}${card(0, "yellow")}</div></div><div class="land">${landscape()}</div></div>
<section class="wrap center" id="how">${tag("How it works")}<h2>Small moves. Bigger chances.</h2><div class="grid">${["Set a goal", "Play your cards", "See what grows"].map((s, i) => `<div><img width="62" src="/logo.svg" alt="" style="transform:rotate(${i * 25 - 25}deg)"><h3>${s}</h3><p>${["Tell GYST what you want, what you’ve tried, and how much time you have.", "Choose an easy win, a stretch, or a wild card from 100+ channels. Open a draft or put time on your calendar.", "Record what happened in your luck ledger. Your wins help shape future deals."][i]}</p></div>`).join("")}</div>
<div id="quests">${tag("Try a sample deal")}<h2>Want to direct a film?</h2>${tiles(samples, true)}</div>${btn("Deal my cards " + arrow, "start", "btn")}</section>
<section class="wrap center" id="faq"><h2>Good questions</h2>${[
    ["Is GYST free?", "Yes. You can start without an account."],
    [
      "Does GYST send messages for me?",
      "No. You review every draft and send it yourself from your mail app.",
    ],
    [
      "Where does my data live?",
      "Your profile, plans, people and ledger stay on this device in local storage. Export or delete them in Settings. Clearing browser data removes them. We never sell data or use it for ads. Live sources you connect, such as Gemini or Ticketmaster, are called from your device with your own keys.",
    ],
    [
      "Can I use GYST on my phone?",
      "Yes. Open the web app on your phone or add it to your Home Screen from Safari. Data stays separate on each device.",
    ],
  ]
    .map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`)
    .join(
      "",
    )}</section><footer>${brand}<a href="#home">Back to top ↑</a></footer>`;
}
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const day = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
const plus = (n, from = day()) =>
  new Date(Date.parse(from) + n * 86400000).toISOString().slice(0, 10);
const empty = () => ({
  log: [],
  people: [],
  pins: [],
  plans: {},
  sent: [],
  keys: {},
  opps: [],
  tests: [],
  chat: [],
  swaps: {},
  notebook: [],
});
let d = { ...empty(), ...(JSON.parse(localStorage.gyst || "null") || {}) },
  page = "Today",
  sub = { Radar: "Opportunities", People: "Circle" },
  current,
  jobs = [],
  found = [],
  busy = "";
const save = () => {
  try {
    localStorage.gyst = JSON.stringify(d);
  } catch {
    alert(
      "Storage full. Export your ledger before leaving. Changes could not be saved.",
    );
  }
};
const q = (i, title, why, prep, channel, url) => ({
  i,
  title,
  why,
  prep,
  channel,
  url,
});
const samples = [
  q(
    0,
    "Write to a former classmate",
    "An old classmate may know someone building a crew.",
    "I’m making a short film. Know anyone who’d like to work on sound?",
    "Ask",
  ),
  q(
    1,
    "Find a film festival shift",
    "Volunteering puts you in the room with programmers.",
    "Check the festival website for volunteer openings and save a shift.",
    "Show up",
    "https://www.aafilmfest.org/",
  ),
  q(
    2,
    "Thank a director you admire",
    "A specific question makes it easy to respond.",
    "I loved the pacing of your last short. How did you decide when to cut the final scene?",
    "Ask",
  ),
];
const profile = () => d.profile || {},
  age = (t) => Math.floor((Date.parse(day()) - Date.parse(t)) / 86400000),
  dayNum = () => Math.floor(Date.parse(day()) / 86400000);
const goals = () => {
  const p = profile();
  return [
    { goal: p.goal, sector: p.sector, targets: p.targets || "" },
    ...(p.extra || []),
  ].filter((g) => g.goal);
};
const keys = () => d.keys || {};
const ctx = (g = goals()[0] || {}) => ({
  goal: g.goal || "",
  lane: laneOf(g.goal),
  city: profile().city || "",
  radius: profile().radius || 15,
  keys: keys(),
  today: day(),
});
const why = {
  Ask: "One specific message can open a door you can’t see yet.",
  Show: "Visible work tells people where to help.",
  "Show up": "Being in the room is how chance meetings happen.",
  Apply:
    "Every application is a lottery ticket with better odds than you think.",
  Give: "Helping first makes people want to help back.",
  Explore: "A new setting shows you ideas your routine hides.",
};
// Quests made from the channel catalog, tiered by effort.
function fromChannel(ch, g) {
  const c = ctx(g),
    tier =
      ch.src === "you" && ch.move !== "Ask"
        ? 0
        : ["Show up", "Apply"].includes(ch.move)
          ? 1
          : ch.move === "Ask"
            ? 2
            : 0;
  return {
    ...q(
      tier,
      ch.title.replace("{city}", (c.city || "your city").split(",")[0]),
      why[ch.move],
      ch.tip,
      ch.move,
      linkFor(ch, c),
    ),
    ch: ch.id,
    goal: g.goal,
  };
}
function pool(g) {
  const p = profile(),
    { goal, targets = "" } = g,
    city = p.city,
    name = d.people.at(-1)?.name || "an old friend",
    list = targets.split("\n").filter(Boolean),
    target = list[dayNum() % (list.length || 1)] || goal;
  let out = [
    q(
      0,
      "Ask " + name + " for a lead",
      "A familiar face can introduce you to a new circle.",
      `I’m working on this goal — ${goal}. Do you know anyone with experience who might be open to a quick chat?`,
      "Ask",
    ),
    q(
      0,
      "Share one small milestone",
      "A visible update lets people know where to help.",
      `Write two lines about your progress toward “${goal}”. End with one thing you need for “${target}”. Share with your circle.`,
      "Show",
    ),
    q(
      1,
      "Find a gathering in " + city,
      "A recurring group gives you another chance to connect.",
      `Pick one event related to “${target}”. Check the date and travel time, then RSVP on the organizer’s page.`,
      "Show up",
      "https://www.eventbrite.com/d/" +
        encodeURIComponent(city) +
        "/" +
        encodeURIComponent(target) +
        "/",
    ),
    q(
      1,
      "Offer help to a peer",
      "Giving useful feedback can start a lasting collaboration.",
      `I’m working toward “${goal}”. I have some time this week to help with a similar project. Would a second pair of eyes help?`,
      "Give",
    ),
    q(
      2,
      "Try a different room",
      "An unfamiliar setting can uncover unexpected ideas.",
      `Visit a library in ${city}. Ask about one free class outside your field and note one idea for “${goal}”.`,
      "Explore",
    ),
    q(
      2,
      "Pitch a tiny collaboration",
      "A small experiment is easier to say yes to.",
      `I have a project idea around “${target}”. Would you be open to a 15-minute brainstorm this week?`,
      "Ask",
    ),
  ].map((x) => ({ ...x, goal }));
  if (/film|direct|cinema/i.test(goal))
    out.unshift(...samples.map((x) => ({ ...x, goal })));
  if (g.sector === "Love")
    return types.map((_, i) => ({
      ...q(
        i,
        [
          "Find a local club",
          "Try a group class",
          "Join an unfamiliar activity",
        ][i],
        "Shared interests make conversation easier.",
        `Choose a public group activity in ${city} and check its schedule. Exposure only: never cold outreach to one specific person.`,
        "Explore",
        "https://www.meetup.com/",
      ),
      goal,
    }));
  out.push(
    q(
      0,
      "Find a model for your next step",
      "A concrete example can make your target easier to reach.",
      "Look up one person who has achieved “" +
        goal +
        "”. Save one early step from their story to try this week.",
      "Explore",
    ),
    q(
      1,
      "Make a sample in public",
      "Small examples make it easier for others to offer feedback.",
      "Make a rough sketch, outline or short clip for “" +
        target +
        "”. Post it in a relevant community and ask for one improvement.",
      "Show",
    ),
    q(
      2,
      "Find an open call",
      "An application can put your work in front of a new audience.",
      "Search for a competition or grant related to “" +
        goal +
        "”. Verify eligibility and note the closing date on the official site.",
      "Apply",
      "https://www.google.com/search?q=" +
        encodeURIComponent(goal + " open call " + city),
    ),
  );
  const lane = laneOf(goal),
    online = /online/i.test(p.mobility || "");
  for (const ch of channels)
    if (ch.lane === "all" || ch.lane === lane)
      if (!(online && ch.move === "Show up")) out.push(fromChannel(ch, g));
  return out.map((x) => ({ ...x, goal }));
}
function score(x) {
  const p = profile(),
    test = d.tests.find((t) => !t.end && t.ch === x.ch);
  return (
    d.log.reduce(
      (n, l) =>
        n +
        (l.channel === x.channel
          ? l.wins.length * 3 +
            (l.mood === "Good" ? 0.3 : l.mood === "Hard" ? -0.3 : 0)
          : 0) -
        (l.title === x.title && age(l.date) < 4 ? 4 : 0),
      0,
    ) +
    (x.channel === "Ask" ? +p.comfort - 2 : 0) +
    (test ? 2.5 : 0) +
    (/Putting myself out there|Knowing the right people/.test(p.stuck || "") &&
    x.channel === "Ask"
      ? 0.6
      : 0) +
    (/Making the thing|Ideas/.test(p.stuck || "") && x.channel === "Show"
      ? 0.6
      : 0) +
    (p.social === "Online first" && x.channel === "Show up" && x.i === 0
      ? -1
      : 0) +
    // a small daily rotation so the catalog gets explored
    (((x.title.length * 7 + dayNum()) % 13) / 13) * 1.4
  );
}
function deal() {
  if (d.plans[day()]) return d.plans[day()];
  const p = profile(),
    gs = goals();
  let cards = types.map((_, i) => {
    const g = gs[(dayNum() + i) % gs.length];
    return pool(g)
      .filter((x) => x.i === i)
      .sort((a, b) => score(b) - score(a))[0];
  });
  cards = cards.map((x, i) => ({
    ...x,
    id: uid(),
    min: Math.max(1, Math.round((minutes[i] * p.time) / 30)),
  }));
  d.plans[day()] = cards;
  save();
  return cards;
}
const done = (x) => d.log.find((l) => l.id === x.id);
function tiles(cards, sample = false) {
  return (
    '<div class="grid">' +
    cards
      .map((x, j) =>
        btn(
          `<div class="tag">${types[x.i]} · ${x.min || minutes[x.i]} min</div>${pics[x.i]}<h3>${esc(x.title)}</h3>${!sample && goals().length > 1 && x.goal ? "<small>" + esc(x.goal) + "</small>" : ""}<strong>${!sample && done(x) ? "✓ In ledger" : "View quest " + arrow}</strong>`,
          (sample ? "sample:" : "quest:") + j,
          "tile " + (!sample && done(x) ? "mint" : "c" + x.i),
        ),
      )
      .join("") +
    "</div>"
  );
}
const field = (l, k, v = "", type = "text", opt = false) =>
  `<label>${l}${type === "area" ? `<textarea ${opt ? "" : "required"} name="${k}">${esc(v)}</textarea>` : `<input ${opt ? "" : "required"} name="${k}" type="${type}" value="${esc(v)}">`}</label>`;
const select = (l, k, opts, v) =>
  `<label>${l}<select name="${k}">${opts.map((o) => `<option ${o == v ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></label>`;
function show(title, content, label, fn) {
  modal.innerHTML =
    btn(icon("x"), "close", "close") +
    "<h3>" +
    esc(title) +
    "</h3><form>" +
    content +
    (label ? '<button class="btn">' + label + "</button>" : "") +
    "</form>";
  modal.querySelectorAll("[data-act]").forEach((b) => (b.type = "button"));
  modal.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    if (
      [...e.target.querySelectorAll("[required]")].some(
        (el) => !el.value.trim(),
      )
    )
      return alert("Please fill in each field.");
    let v = Object.fromEntries(new FormData(e.target));
    modal.close();
    fn(v);
  };
  modal.showModal();
  modal.scrollTop = 0;
  icons();
}
const note = (title, html) => show(title, html);
function setup() {
  let p = profile();
  show(
    "What’s your big goal?",
    field("Your name", "name", p.name) +
      select(
        "Life sector",
        "sector",
        ["Career", "Creativity", "Friends", "Health", "Money", "Home", "Love"],
        p.sector,
      ) +
      field("Goal · e.g. Become a film director", "goal", p.goal) +
      field("City", "city", p.city) +
      select("Minutes per day", "time", [15, 30, 60], p.time || 30) +
      select(
        "Comfort with outreach · 1 low to 3 high",
        "comfort",
        [1, 2, 3],
        p.comfort || 2,
      ),
    "Next " + arrow,
    (a) =>
      show(
        "Where are you starting?",
        "<p>The more GYST knows, the fewer quests you’ve already done. All optional.</p>" +
          field(
            "What have you already tried? What worked, what flopped?",
            "tried",
            p.tried,
            "area",
            true,
          ) +
          select(
            "Where do you usually get stuck?",
            "stuck",
            intake.stuck,
            p.stuck,
          ) +
          field(
            "Proof you already have · work, wins, skills",
            "proof",
            p.proof,
            "area",
            true,
          ) +
          field(
            "Who’s already in your extended circle?",
            "circle",
            p.circle,
            "text",
            true,
          ),
        "Next " + arrow,
        (b) =>
          show(
            "Your time, money and reach",
            select(
              "Hours a week you can give",
              "hours",
              intake.hours,
              p.hours,
            ) +
              select("Budget", "budget", intake.budget, p.budget) +
              select(
                "How you get around",
                "mobility",
                intake.mobility,
                p.mobility,
              ) +
              field(
                "How far will you travel? · miles",
                "radius",
                p.radius || 15,
                "number",
                true,
              ) +
              field(
                "Cities you’ll visit soon · optional",
                "travel",
                p.travel,
                "text",
                true,
              ) +
              field(
                "Your lane · e.g. horror shorts, music videos",
                "lane",
                p.lane,
                "text",
                true,
              ) +
              select(
                "Your social comfort zone",
                "social",
                intake.social,
                p.social,
              ),
            "Next " + arrow,
            (c) => {
              const v = { ...a, ...b, ...c };
              const targets = /film|cinema/i.test(v.goal)
                ? "Build a film crew\nFind film festivals\nMeet a producer\nFinish a short film"
                : "Find a local community\nPractice a core skill\nComplete a small project\nLearn from an expert";
              show(
                "Pick your targets",
                "<p>Shrink the goal into small, repeatable bets you can try every week.</p>" +
                  field(
                    "Edit your stepping stones, one per line",
                    "targets",
                    p.goal === v.goal ? p.targets : targets,
                    "area",
                  ),
                "Deal my cards",
                (t) => {
                  d.profile = { ...p, ...v, ...t };
                  delete d.plans[day()];
                  page = "Today";
                  save();
                  location.hash = "app";
                  render();
                  scrollTo(0, 0);
                },
              );
            },
          ),
      ),
  );
}
const pill = (s, cls = "") => `<span class="pill ${cls}">${esc(s)}</span>`;
const seg = (pg, opts) =>
  `<div class="seg">${opts.map((o) => btn(o, "sub:" + pg + ":" + o, sub[pg] === o ? "active" : "")).join("")}</div>`;
const statuses = [
  "To contact",
  "Sent",
  "Replied",
  "Meeting booked",
  "Met",
  "No reply",
];
const dueFollowUps = () =>
  d.people
    .map((a, i) => [a, i])
    .filter(
      ([a]) =>
        a.next &&
        a.next <= day() &&
        ["Sent", "Met", "Replied"].includes(a.status || "Met"),
    );
function todayPage() {
  const p = profile(),
    cards = deal(),
    film = /film|cinema/i.test(p.goal),
    bank = [
      "What did you read or listen to this week?",
      "Whose career would you copy, and what was their first break?",
      "Who in your circle hasn’t heard about your project?",
      "What did you make this week that nobody has seen?",
      "What room would scare you to walk into?",
    ],
    question = film
      ? "What film did you last see in a theater?"
      : bank[dayNum() % bank.length],
    pin = d.pins[dayNum() % (d.pins.length || 1)];
  let out =
    tag(
      new Date().toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      }),
    ) +
    "<h2>Your daily deal</h2>" +
    esc(
      goals()
        .map((g) => g.goal)
        .join(" · "),
    ) +
    " · " +
    cards.filter(done).length +
    "/" +
    cards.length +
    " complete" +
    tiles(cards) +
    `<div class="row">${hasAI(keys()) ? btn(icon("sparkles") + " Smarter deal with Gemini", "smart", "btn small") : ""}${btn("Snap a flyer or paste a link", "add", "btn small")}${btn("Something lucky happened", "win", "btn small")}</div>`;
  const due = dueFollowUps(),
    old = d.people.filter((a) => [3, 10, 30].includes(age(a.date)) && !a.next);
  if (due.length || old.length)
    out +=
      '<div class="panel">' +
      tag("Follow-ups due") +
      due
        .map(
          ([a, i]) =>
            `<p><b>${esc(a.name)}</b> · ${esc(a.status || "Met")} ${esc(a.place || "")}. Follow up once, kindly.</p><div class="row">${btn("Draft follow-up " + arrow, "compose:" + i + ":4", "btn small")}${btn("Done for now", "snooze:" + i)}</div>`,
        )
        .join("") +
      old
        .map(
          (a) =>
            "<p>It’s been " +
            age(a.date) +
            " days since you met " +
            esc(a.name) +
            ". Review your notes and any replies.</p>",
        )
        .join("") +
      btn("Review people", "page:People") +
      "</div>";
  if (pin)
    out += `<div class="panel">${tag("Morning moment")}<h3>${esc(pin.wish)}</h3><p>Say it like it’s already true. Then make it manifest: if ${esc(pin.obstacle)}, then ${esc(pin.plan)}.</p>${btn("Add to today", "use:" + d.pins.indexOf(pin), "btn small")}</div>`;
  if (!cards.some((c) => c.daily))
    out += `<div class="panel">${tag("Daily question")}<h3>${question}</h3><p>Turn your answer into a bonus quest.</p>${btn("Answer " + arrow, "answer", "btn small")}</div>`;
  const next = d.opps
    .filter((o) => o.date && o.date >= day())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3);
  if (next.length)
    out += `<div class="panel">${tag("Coming up on your radar")}${next.map((o) => `<p><b>${esc(o.date)}</b> · ${esc(o.title)}${o.where ? " · " + esc(o.where) : ""}</p>`).join("")}${btn("Open Radar", "page:Radar")}</div>`;
  return out;
}
function oppList(list, saved) {
  return list.length
    ? list
        .map(
          (o) =>
            `<article class="panel opp">${tag([o.kind, o.source, o.date].filter(Boolean).join(" · "))}<h3>${esc(o.title)}</h3>${o.where || o.cost ? `<p>${esc([o.where, o.cost].filter(Boolean).join(" · "))}</p>` : ""}${o.note ? "<p><small>" + esc(o.note) + "</small></p>" : ""}<div class="row">${btn("Add to today", (saved ? "oppq:" : "foundq:") + o.id, "btn small")}${o.url ? btn("Open " + icon("arrow-up-right"), "open:" + encodeURIComponent(o.url), "link") : ""}${saved ? btn("Remove", "oppdel:" + o.id, "link") : btn("Save", "oppsave:" + o.id, "link")}</div></article>`,
        )
        .join("")
    : "";
}
function radarPage() {
  const c = ctx(),
    tab = sub.Radar;
  let out =
    tag("Radar") +
    "<h2>Every channel, one place</h2>" +
    seg("Radar", ["Opportunities", "Channels", "Tests", "Sources"]);
  if (tab === "Opportunities") {
    const live = sources.filter((s) => s.run && ready(s, keys()));
    out +=
      `<p>Real events, places, jobs and grants from ${live.length} connected source${live.length === 1 ? "" : "s"} near ${esc(c.city)}. Confirm details on the organizer’s page before you go.</p><div class="row">${btn(icon("refresh-cw") + " Refresh my sources", "refresh", "btn small")}${hasAI(keys()) ? btn(icon("search") + " Find with Gemini search", "gfind", "btn small") : ""}${btn("Snap a flyer or paste a link", "add", "btn small")}${btn("Explore live jobs", "jobs", "link")}</div>` +
      (busy ? `<p class="busy">${esc(busy)}</p>` : "") +
      (found.length ? "<h3>Just found</h3>" + oppList(found, false) : "") +
      (d.opps.length
        ? "<h3>Saved</h3>" +
          oppList(
            [...d.opps].sort((a, b) =>
              (a.date || "9").localeCompare(b.date || "9"),
            ),
            true,
          )
        : "<div class='panel'><h3>Nothing saved yet</h3><p>Refresh your sources, or snap a flyer from a café corkboard. Private Facebook groups and Instagram stories work too: paste the link or a screenshot.</p></div>");
  }
  if (tab === "Channels") {
    const lane = c.lane,
      eco = d.eco?.[c.goal] || ecosystem[lane] || ecosystem.all;
    out +=
      `<p>All ${channels.length} channels from your playbook, in 7 kinds. Pick 2–3 to test for 3 weeks, or turn any one into a quest.</p><label>Search channels<input id="chsearch" placeholder="e.g. library, festival, Discord" autocomplete="off"></label><div class="row">${btn(sub.all ? "Show my lane" : "Show every lane", "alllanes", "btn small")}</div>` +
      `<div class="panel">${tag("Your field’s hidden ecosystem")}<h3>Five backdoors into your field</h3>${eco.map(([k, v]) => `<p><b>${esc(k)}</b> · ${esc(v)}</p>`).join("")}${hasAI(keys()) ? btn("Map my field near " + esc(c.city) + " with Gemini", "eco", "btn small") : ""}</div>` +
      chTypes
        .map(([t, name, blurb], n) => {
          const list = channels.filter(
            (ch) =>
              ch.t === t && (sub.all || ch.lane === "all" || ch.lane === lane),
          );
          return `<section class="chgroup"><h3>${n + 1} · ${esc(name)}</h3><p><small>${esc(blurb)} · ${list.length} channels</small></p>${list
            .map(
              (ch) =>
                `<div class="chrow" data-name="${esc((ch.name + " " + ch.tip).toLowerCase())}"><div><b>${esc(ch.name)}</b> ${pill(sourceLabel[ch.src], ch.src)}${ch.lane !== "all" ? pill(ch.lane) : ""}<p>${esc(ch.tip)}</p></div><div class="row">${btn("Quest", "chq:" + ch.id, "btn small")}${d.tests.some((x) => x.ch === ch.id && !x.end) ? pill("Testing", "live") : btn("Test 3 weeks", "test:" + ch.id, "link")}</div></div>`,
            )
            .join("")}</section>`;
        })
        .join("");
  }
  if (tab === "Tests") {
    const act = d.tests.filter((t) => !t.end),
      old = d.tests.filter((t) => t.end);
    out +=
      `<p>Run 2–3 channels for 21 days. Put in 15–20 real attempts and judge only on real conversations, not likes or views. Keep what gets replies; cut what gives silence.</p>${btn("＋ Pick a channel to test", "sub:Radar:Channels", "btn small")}` +
      (act.length
        ? ""
        : "<div class='panel'><h3>No tests running</h3><p>Pick two channels that fit your time and comfort zone.</p></div>") +
      act
        .map((t) => {
          const ch = channels[t.ch],
            days = age(t.start),
            verdict =
              t.convos >= 2
                ? "Working. Double down."
                : t.tries >= 15 && !t.convos
                  ? "Silence after 15 tries. Cut it or change your pitch."
                  : days >= 21
                    ? "Three weeks are up. Decide: keep or swap."
                    : "Keep going. Conversations are the only score.";
          return `<article class="panel">${tag("Day " + Math.min(21, days + 1) + " of 21")}<h3>${esc(ch.name)}</h3><div class="meter"><span style="width:${Math.min(100, (t.tries / 20) * 100)}%"></span></div><p><b>${t.tries}</b> of 20 attempts · <b>${t.convos}</b> conversation${t.convos === 1 ? "" : "s"}</p><p>${verdict}</p><div class="row">${btn("＋ Attempt", "try:" + t.id, "btn small")}${btn("＋ Conversation", "convo:" + t.id, "btn small")}${btn("End test", "endtest:" + t.id, "link")}</div></article>`;
        })
        .join("") +
      (old.length
        ? "<h3>Finished</h3>" +
          old
            .map(
              (t) =>
                `<p>${esc(channels[t.ch].name)} · ${t.tries} attempts · ${t.convos} conversations · ${t.convos >= 2 ? "kept" : "cut"}</p>`,
            )
            .join("")
        : "");
  }
  if (tab === "Sources") {
    out +=
      `<p>Each source runs on this device. Keys stay in local storage and go only to that service. ${btn(icon("key-round") + " Add keys", "keys", "btn small")}</p>` +
      [...new Set(sources.map((s) => s.group))]
        .map(
          (g) =>
            `<h3>${esc(g)}</h3>` +
            sources
              .filter((s) => s.group === g)
              .map(
                (s) =>
                  `<div class="chrow"><div><b>${esc(s.name)}</b> ${pill(ready(s, keys()) ? "Ready" : /no key/.test(s.cost) ? "Needs setup" : "Needs key", ready(s, keys()) ? "live" : "")} ${pill(s.cost)}<p>${esc(s.what)}</p></div>${s.run && ready(s, keys()) ? btn("Run", "run:" + s.id, "btn small") : ""}</div>`,
              )
              .join(""),
        )
        .join("");
  }
  return out;
}
function peoplePage() {
  const tab = sub.People;
  let out =
    tag("Your circle") +
    "<h2>People</h2>" +
    seg("People", ["Circle", "Find", "Rolodex"]);
  if (tab === "Circle") {
    const f = sub.status || "All",
      list = d.people
        .map((a, i) => [a, i])
        .filter(([a]) => f === "All" || (a.status || "Met") === f);
    out +=
      `<p>Keep track of where you met, what you sent and when to follow up.</p><div class="row">${btn("＋ Add someone", "person", "btn")}${btn(icon("mail") + " Write a note", "compose", "btn small")}</div><div class="seg">${["All", ...statuses].map((s) => btn(s, "status:" + s, f === s ? "active" : "")).join("")}</div>` +
      (list.length
        ? list
            .map(
              ([a, i]) =>
                `<div class="panel"><h3>${esc(a.name)}</h3><p>${pill(a.status || "Met", (a.status || "Met").replace(/\s/g, ""))}${a.role ? " " + esc(a.role) : ""}${a.place ? " · " + esc(a.place) : ""}</p>${a.note ? "<p>" + esc(a.note) + "</p>" : ""}<small>${a.date ? "Added " + a.date : ""}${a.next ? " · Follow up " + a.next : [30, 10, 3].find((n) => age(a.date) >= n) ? " · Check in on this connection" : a.date ? " · Next review in " + (3 - age(a.date)) + " days" : ""}${a.contact ? " · " + esc(a.contact) : ""}</small><div class="row">${btn("Update notes", "person:" + i)}${btn("Write a note", "compose:" + i, "link")}${a.link ? btn("Profile " + icon("arrow-up-right"), "open:" + encodeURIComponent(a.link), "link") : ""}</div></div>`,
            )
            .join("")
        : "<p>No one here yet.</p>");
  }
  if (tab === "Find") {
    const lane = laneOf(profile().goal);
    out +=
      `<div class="panel">${tag("The credit trail")}<h3>Follow the work to the person</h3><p>1. Start from a festival lineup, a Vimeo Staff Pick or a local show. 2. Read the credits or IMDb for the DP, line producer or opener. 3. Search the name with “${lane === "film" ? "cinematographer" : "portfolio"} + ${esc((profile().city || "").split(",")[0])}”. 4. Use the contact on their portfolio, agency or public bio. Never personal addresses.</p></div>` +
      `<form id="findform" class="panel">${field("Role to find", "role", lane === "film" ? "cinematographer" : "organizer", "text")}${field("Company website, for Hunter · optional", "domain", "", "text", true)}<div class="row">${hasAI(keys()) ? btn(icon("search") + " Gemini search", "pfind:gemini", "btn small") : ""}${keys().apollo ? btn("Apollo", "pfind:apollo", "btn small") : ""}${keys().pdl ? btn("People Data Labs", "pfind:pdl", "btn small") : ""}${keys().hunter ? btn("Hunter", "pfind:hunter", "btn small") : ""}${!hasAI(keys()) && !keys().apollo && !keys().pdl && !keys().hunter ? btn(icon("key-round") + " Add a people source", "keys", "btn small") : ""}</div></form>` +
      `<div class="panel">${tag("Your warm network")}<p>People you already know are the best first door. Import them; GYST highlights the ones closest to your goal.</p><div class="row"><label class="btn small">LinkedIn Connections.csv<input type="file" accept=".csv" id="li" hidden></label><label class="btn small">Instagram following.json<input type="file" accept=".json" id="ig" hidden></label>${keys().googleClient ? btn("Google Contacts", "gcontacts", "btn small") : ""}</div></div>` +
      (busy ? `<p class="busy">${esc(busy)}</p>` : "") +
      (sub.leads?.length
        ? "<h3>Leads</h3>" +
          sub.leads
            .map(
              (l, i) =>
                `<div class="panel"><h3>${esc(l.name)}</h3><p>${esc(l.role || "")}${l.why ? " · " + esc(l.why) : ""}</p>${l.contact ? "<small>" + esc(l.contact) + "</small>" : ""}<div class="row">${btn("Save to circle", "lead:" + i, "btn small")}${l.link ? btn("Open " + icon("arrow-up-right"), "open:" + encodeURIComponent(l.link), "link") : ""}</div></div>`,
            )
            .join("")
        : "");
  }
  if (tab === "Rolodex")
    out += `<p>Your luck rolodex: name, role, link to their work, and how to reach them.</p><div class="row">${btn(icon("copy") + " Copy as CSV", "csvcopy", "btn small")}${btn("Export CSV", "csv", "btn small")}</div><div class="scroll"><table><thead><tr><th>Name</th><th>Role</th><th>Link</th><th>Contact</th><th>Status</th></tr></thead><tbody>${d.people.map((a) => `<tr><td>${esc(a.name)}</td><td>${esc(a.role || a.place || "")}</td><td>${a.link ? `<a href="${esc(a.link)}" target="_blank" rel="noopener">link</a>` : ""}</td><td>${esc(a.contact || "")}</td><td>${esc(a.status || "Met")}</td></tr>`).join("")}</tbody></table></div>`;
  return out;
}
function ledgerPage() {
  const recent = d.log.filter((l) => age(l.date) < 7),
    wins = d.log.flatMap((l) => l.wins.filter((w) => age(w.date) < 7)),
    moves = ["Ask", "Show", "Show up", "Apply", "Give", "Explore"],
    month = d.log.filter((l) => age(l.date) < 30),
    top = Math.max(
      1,
      ...moves.map((m) => month.filter((l) => l.channel === m).length),
    ),
    best = moves
      .map((m) => [
        m,
        month
          .filter((l) => l.channel === m)
          .reduce((n, l) => n + l.wins.length, 0),
      ])
      .sort((a, b) => b[1] - a[1])[0];
  return (
    tag("Last 7 days") +
    `<h2>Luck ledger</h2><p>${recent.length} seeds planted · ${wins.length} wins this week</p><div class="row">${btn("Something lucky happened", "win", "btn")}${btn("Log an action", "manual", "btn small")}</div>` +
    `<div class="panel">${tag("Weekly luck letter")}<p>This month: ${month.length} seeds, ${month.reduce((n, l) => n + l.wins.length, 0)} wins, ${d.people.filter((a) => a.date && age(a.date) < 30).length} new people.${best?.[1] ? " Your best channel so far: <b>" + esc(best[0]) + "</b>." : ""}</p>${moves.map((m) => `<div class="bar"><span>${m}</span><div class="meter"><span style="width:${(month.filter((l) => l.channel === m).length / top) * 100}%"></span></div><b>${month.filter((l) => l.channel === m).length}</b></div>`).join("")}${d.letter ? "<p>" + esc(d.letter).replaceAll("\n", "<br>") + "</p>" : ""}${hasAI(keys()) ? btn("Write my letter with Gemini", "letter", "btn small") : ""}</div>` +
    (d.log.length
      ? d.log
          .map(
            (l, i) =>
              `<article class="panel"><small>${l.date} · ${esc(l.channel)} · ${esc(l.mood)}</small><h3>${esc(l.title)}</h3><p>${esc(l.goal)}</p>${l.note ? "<p>" + esc(l.note) + "</p>" : ""}${l.photo ? '<img class="photo" alt="Proof photo" src="' + l.photo + '">' : ""}${l.wins.map((w) => "<p>🌱 " + w.date + " · " + esc(w.text) + "</p>").join("")}${btn("＋ Log a win", "win:" + i)}</article>`,
          )
          .join("")
      : "<p>Check off a quest to plant your first seed.</p>")
  );
}
function boardPage() {
  return (
    tag("Vision board") +
    "<h2>Dreams into action</h2><p>Pin a wish and plan what you’ll do when something gets in the way. A pin earns its star once the ledger shows how you made it happen.</p>" +
    btn("＋ Pin a dream", "pin", "btn") +
    d.pins
      .map((pin, i) => {
        const w = d.log.filter((l) => l.pin === i).flatMap((l) => l.wins);
        return `<div class="panel${w.length ? " starred" : ""}">${w.length ? pill("★ Manifested", "live") : ""}${pin.photo ? '<img class="photo" alt="" src="' + pin.photo + '">' : ""}<h3>${esc(pin.wish)}</h3><p>Outcome · ${esc(pin.outcome)}</p><p>If ${esc(pin.obstacle)}, then ${esc(pin.plan)}</p>${btn("Add to today", "use:" + i, "btn small")}${w.map((x) => "<p>★ " + esc(x.text) + "</p>").join("")}</div>`;
      })
      .join("")
  );
}
function coachPage() {
  const ai = hasAI(keys());
  return (
    tag("Coach") +
    "<h2>Talk it through</h2><p>Tell your coach what happened, what you’re stuck on, or where you’re travelling. It logs people, plans quests and drafts follow-ups for you.</p>" +
    (ai
      ? ""
      : `<div class="panel"><h3>Add your Gemini key to wake the coach</h3><p>Until then, log things by hand.</p><div class="row">${btn(icon("key-round") + " Add key", "keys", "btn small")}${btn("Log a person", "person", "btn small")}${btn("Log an action", "manual", "btn small")}</div></div>`) +
    `<div class="chat">${d.chat.map((m) => `<div class="msg ${m.me ? "me" : ""}">${esc(m.text).replaceAll("\n", "<br>")}${(m.links || []).map((l) => `<br><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.title)}</a>`).join("")}</div>`).join("")}${busy ? `<div class="msg busy">${esc(busy)}</div>` : ""}</div>` +
    (ai
      ? `<form id="chatform" class="panel"><label>Message<textarea name="msg" id="msg" placeholder="I just left the screening and met Dave, a DP who shoots music videos…"></textarea></label><div class="row"><button class="btn small">Send ${arrow}</button>${["I just met someone", "I’m busy this week", "I’m travelling soon", "Plan my week"].map((s) => btn(s, "say:" + s, "link")).join("")}</div></form>`
      : "")
  );
}
function app() {
  let content = {
    Today: todayPage,
    Radar: radarPage,
    People: peoplePage,
    Ledger: ledgerPage,
    Board: boardPage,
    Coach: coachPage,
  }[page]();
  return `<header>${brand}<nav>${["Today", "Radar", "People", "Ledger", "Board", "Coach"].map((n) => btn(n, "page:" + n, n === page ? "active" : "")).join("")}</nav><button aria-label="Settings" data-act="settings">${icon("settings")}</button></header><section class="wrap app">${content}</section>`;
}
let shownDay = day();
function refreshDay() {
  if (day() !== shownDay && !modal.open) {
    shownDay = day();
    render();
  }
}
document.addEventListener("visibilitychange", refreshDay);
setInterval(refreshDay, 60000);
function render() {
  main.innerHTML = location.hash === "#app" && d.profile ? app() : landing();
  icons();
  const s = document.getElementById("chsearch");
  if (s)
    s.oninput = () =>
      document
        .querySelectorAll(".chrow")
        .forEach(
          (r) => (r.hidden = !r.dataset.name.includes(s.value.toLowerCase())),
        );
  const ff = document.getElementById("findform");
  if (ff) ff.onsubmit = (e) => e.preventDefault();
  const cf = document.getElementById("chatform");
  if (cf)
    cf.onsubmit = (e) => {
      e.preventDefault();
      const t = cf.msg.value.trim();
      if (t) coach(t);
    };
  for (const [id, fn] of [
    ["li", importLinkedIn],
    ["ig", importInstagram],
  ]) {
    const el = document.getElementById(id);
    if (el) el.onchange = () => el.files[0] && fn(el.files[0]);
  }
  const chat = document.querySelector(".chat");
  if (chat) chat.lastElementChild?.scrollIntoView({ block: "nearest" });
}
function add(x) {
  x.id = uid();
  x.goal ||= profile().goal;
  deal().push(x);
  page = "Today";
  save();
  render();
}
const shrink = async (file, w = 600) => {
  if (!file?.size) return "";
  try {
    let img = await createImageBitmap(file),
      canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = Math.min(800, (w * img.height) / img.width);
    canvas.getContext("2d").drawImage(img, 0, 0, w, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.7);
  } catch {
    alert("Photo unavailable. Saving text only.");
    return "";
  }
};
function log(x) {
  show(
    "How did it go?",
    field("Action", "title", x.title) +
      select("How did it feel?", "mood", ["Good", "Okay", "Hard"]) +
      select("Met someone?", "met", ["No", "Yes"]) +
      field("What happened? · optional", "note", "", "area", true) +
      '<label>Photo proof · optional<input type="file" name="photo" accept="image/*"></label>',
    "Plant a seed",
    async (v) => {
      v.photo = await shrink(v.photo, 480);
      d.log.unshift({
        ...x,
        ...v,
        date: day(),
        goal: x.goal || profile().goal,
        wins: [],
      });
      const t = d.tests.find((t) => !t.end && t.ch === x.ch);
      if (t) t.tries++;
      save();
      render();
      if (v.met === "Yes") person(undefined, { place: x.title });
    },
  );
}
function person(i, seed = {}) {
  let a = d.people[i] || seed;
  show(
    "Your connection",
    field("Name", "name", a.name) +
      field(
        "Role · e.g. DP, producer, bandleader",
        "role",
        a.role,
        "text",
        true,
      ) +
      field("Where you met", "place", a.place) +
      field("Something to remember", "note", a.note) +
      select("Status", "status", statuses, a.status || "Met") +
      field("Link to their work · optional", "link", a.link, "url", true) +
      field(
        "Public work email or handle · optional",
        "contact",
        a.contact,
        "text",
        true,
      ) +
      field(
        "Follow up on · optional",
        "next",
        a.next || (a.name ? "" : plus(2)),
        "date",
        true,
      ) +
      field("Date met", "date", a.date || day(), "date"),
    "Save",
    (v) => {
      if (v.link && !/^https:\/\//i.test(v.link)) v.link = "";
      if (d.people[i]) d.people[i] = { ...a, ...v };
      else d.people.push(v);
      save();
      render();
    },
  );
}
const openUrl = (url) =>
  Capacitor.isNativePlatform()
    ? Browser.open({ url })
    : window.open(url, "_blank", "noopener");
function view(x, sample = false) {
  current = x;
  const swaps = d.swaps[day()] || 0,
    ch = channels[x.ch];
  show(
    x.title,
    `<p>${tag(x.channel + (ch ? " · " + ch.name : ""))}</p><p>${esc(x.why)}</p><div class="panel">${esc(x.prep)}</div><div class="row">${sample ? btn("Get my own deal", "start", "btn") : done(x) ? btn("Log a win", "win:" + d.log.indexOf(done(x)), "btn") : (x.url ? btn("Open opportunity ↗", "visit", "btn small") : "") + (["Ask", "Give"].includes(x.channel) ? btn("Draft email", "email", "btn small") : "") + btn("Google Calendar ↗", "calendar", "btn small") + (swaps < 2 && !x.daily ? btn(icon("shuffle") + " Swap card (" + (2 - swaps) + " left)", "swap", "btn small") : "") + btn("Mark done ✓", "done", "btn")}</div>`,
  );
}
function download(name, data, type = "application/json") {
  if (Capacitor.isNativePlatform())
    return Share.share({ title: name, text: data });
  let a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
async function radar() {
  show("Remote jobs", "<p>Loading jobs from Remotive…</p>");
  try {
    if (!jobs.length) {
      let res = await fetch("https://remotive.com/api/remote-jobs");
      jobs = (await res.json()).jobs
        .filter(
          (j) =>
            /^https:\/\/remotive.com\//.test(j.url) &&
            Date.parse(j.publication_date) <= Date.now(),
        )
        .sort(
          (a, b) =>
            Date.parse(b.publication_date) - Date.parse(a.publication_date),
        );
    }
    if (!modal.open || !modal.textContent.includes("Loading jobs")) return;
    show(
      "Remote jobs",
      field("Filter by role or skill", "search") +
        '<small>Via Remotive · Check eligibility and availability on the listing.</small><div id="results"></div>',
    );
    let search = modal.querySelector("input");
    search.required = false;
    search.oninput = () => {
      modal.querySelector("#results").innerHTML =
        jobs
          .map((j, i) => [j, i])
          .filter(([j]) =>
            (j.title + j.category + j.company_name)
              .toLowerCase()
              .includes(search.value.toLowerCase()),
          )
          .slice(0, 20)
          .map(
            ([j, i]) =>
              `<p>${btn(esc(j.title), "job:" + i)}<br><small>${esc(j.company_name)} · ${esc(j.publication_date.slice(0, 10))} · Remotive</small></p>`,
          )
          .join("") || "No matching jobs.";
      modal
        .querySelectorAll("#results button")
        .forEach((b) => (b.type = "button"));
    };
    search.oninput();
  } catch {
    if (modal.open && modal.textContent.includes("Loading jobs"))
      show(
        "Feed unavailable",
        "<p>Check your connection or try again later.</p>" +
          btn("Retry", "jobs"),
      );
  }
}
const ident = (o) => (o.url || "") + "|" + o.title;
function remember(items, from) {
  const have = new Set([...d.opps, ...found].map(ident));
  const fresh = items
    .filter((o) => o.title && !have.has(ident(o)))
    .map((o) => ({
      ...o,
      id: uid(),
      source: o.source || from,
      url: /^https:\/\//i.test(o.url || "") ? o.url : "",
    }));
  found = [...fresh, ...found].slice(0, 80);
  return fresh.length;
}
async function runSources(list) {
  const msgs = [];
  for (const s of list) {
    busy = "Checking " + s.name + "…";
    render();
    try {
      const n = remember(await s.run(ctx()), s.name);
      msgs.push(s.name + ": " + n + " new");
    } catch (e) {
      msgs.push(s.name + ": " + tellCors(e));
    }
  }
  busy = "";
  render();
  note("Radar refreshed", msgs.map((m) => "<p>" + esc(m) + "</p>").join(""));
}
function toQuest(o) {
  add({
    ...q(
      o.kind === "event" || o.kind === "place"
        ? 1
        : o.kind === "post" || o.kind === "video"
          ? 2
          : 1,
      o.title,
      o.note || "From your radar · " + (o.source || ""),
      [o.date, o.where, o.cost].filter(Boolean).join(" · ") +
        ". Check the details on the organizer’s page, then go and talk to two people.",
      o.kind === "job" || o.kind === "grant"
        ? "Apply"
        : o.kind === "post" || o.kind === "paper"
          ? "Ask"
          : "Show up",
      o.url,
    ),
  });
}
function addOpportunity() {
  const ai = hasAI(keys());
  show(
    "Snap a flyer or paste a link",
    `<p>Works for anything: a corkboard flyer, an Instagram story, a private Facebook group event, a Partiful invite.${ai ? " Gemini reads it for you." : ""}</p>` +
      '<label>Flyer or screenshot · optional<input type="file" name="photo" accept="image/*"></label>' +
      field("Link · optional", "url", "", "url", true) +
      (ai
        ? ""
        : field("What is it?", "title") +
          field("Date · optional", "date", "", "date", true) +
          field("Where · optional", "where", "", "text", true)),
    ai ? "Read it" : "Save to radar",
    async (v) => {
      if (v.url && !/^https:\/\//i.test(v.url))
        return alert("Use an HTTPS link.");
      if (!ai) {
        d.opps.unshift({
          id: uid(),
          kind: "event",
          title: v.title,
          url: v.url,
          date: v.date,
          where: v.where,
          source: "You",
          photo: await shrink(v.photo, 360),
        });
        save();
        page = "Radar";
        sub.Radar = "Opportunities";
        return render();
      }
      if (!v.photo?.size && !v.url) return alert("Add a photo or a link.");
      note("Reading…", "<p>Gemini is reading it.</p>");
      try {
        const { data } = await ask(
          keys(),
          `Extract the event or opportunity from this ${v.photo?.size ? "flyer image" : "page: " + v.url}. Today is ${day()}. Reply with JSON only: {"items":[{"title":"","date":"YYYY-MM-DD or empty","time":"","where":"","cost":"Free, a price, or empty","url":"https link or empty","note":"one line on who will be there"}]}. If there are several flyers, list each.`,
          { json: true, image: v.photo?.size ? v.photo : null, url: !!v.url },
        );
        const items = (data.items || [data]).map((o) => ({
          ...o,
          kind: "event",
          url: o.url || v.url || "",
          where: [o.where, o.time].filter(Boolean).join(" · "),
          source: "Snapped",
        }));
        remember(items, "Snapped");
        modal.close();
        page = "Radar";
        sub.Radar = "Opportunities";
        render();
      } catch (e) {
        note("Couldn’t read it", "<p>" + esc(e.message) + "</p>");
      }
    },
  );
}
function compose(i, scen = 0) {
  const a = d.people[+i] || {},
    p = profile();
  show(
    "Write a note",
    "<p>The 3-sentence rule: a specific hook, who you are with one link, and a tiny next step.</p>" +
      select(
        "Kind of note",
        "kind",
        scenarios.map((s) => s[0]),
        scenarios[+scen][0],
      ) +
      field("Their name", "name", a.name || "") +
      field(
        "A specific detail you loved",
        "detail",
        scen == 4 ? "my last note" : a.note || "",
        "text",
      ) +
      field(
        "Who you are · one line",
        "me",
        p.lane
          ? `a ${p.lane} director in ${p.city}`
          : `working on ${p.goal} in ${p.city}`,
        "text",
      ) +
      field("Link to your work · optional", "link", p.reel || "", "url", true) +
      field(
        "Their public work email · optional",
        "to",
        a.contact?.includes("@") ? a.contact : "",
        "email",
        true,
      ),
    "Build note " + arrow,
    (v) => {
      const s = scenarios.find((x) => x[0] === v.kind) || scenarios[0],
        fill = (t) =>
          t
            .replaceAll("{detail}", v.detail)
            .replaceAll("{me}", v.me)
            .replaceAll("{link}", v.link || "(link)");
      if (v.link) p.reel = v.link;
      review(
        i,
        v,
        [`Hey ${v.name.split(" ")[0]} — ${fill(s[1])}.`, fill(s[2]), fill(s[3])]
          .filter(Boolean)
          .join(" ") +
          "\n\n" +
          (p.name || ""),
      );
    },
  );
}
function review(i, v, body) {
  show(
    "Review your note",
    "<p>Use a public work address or someone you know. Only you can send this message. Follow up once after 5–7 days.</p>" +
      field("Message", "body", body, "area") +
      `<div class="row">${hasAI(keys()) ? btn(icon("sparkles") + " Polish with Gemini", "polish", "btn small") : ""}${btn(icon("copy") + " Copy", "copybody", "btn small")}${v.to ? btn(icon("mail") + " Open mail app", "mailbody", "btn small") : ""}</div>`,
    "Mark as sent ✓",
    (r) => {
      const idx = d.people[i]
          ? +i
          : d.people.findIndex((x) => x.name === v.name),
        a = d.people[idx] || {
          name: v.name,
          place: "Outreach",
          note: v.detail,
          date: day(),
        };
      Object.assign(a, {
        status: "Sent",
        next: plus(6),
        contact: v.to || a.contact,
        last: r.body,
      });
      if (idx < 0) d.people.push(a);
      d.log.unshift({
        id: uid(),
        title: "Wrote to " + v.name,
        channel: "Ask",
        mood: "Good",
        date: day(),
        goal: profile().goal,
        wins: [],
      });
      save();
      render();
    },
  );
  current = { ...current, draft: v };
}
async function coach(text) {
  d.chat.push({ me: true, text });
  d.chat = d.chat.slice(-40);
  busy = "Thinking…";
  save();
  render();
  const p = profile();
  try {
    const { data, sources: src } = await ask(
      keys(),
      `You are GYST, a warm, cheeky luck coach. You help the user increase their luck surface area with small, specific actions. Never generic advice. Never suggest cold outreach to a romantic interest, scraping private data, or automating messages.
User profile: ${JSON.stringify({ ...p, extra: goals() })}
Today: ${day()}. Today's quests: ${JSON.stringify(deal().map((c) => c.title))}
People (latest 15): ${JSON.stringify(d.people.slice(-15).map((a) => ({ name: a.name, role: a.role, status: a.status, next: a.next })))}
Recent actions: ${JSON.stringify(d.log.slice(0, 10).map((l) => ({ title: l.title, date: l.date, wins: l.wins.length })))}
Conversation: ${JSON.stringify(d.chat.slice(-12).map((m) => (m.me ? "User: " : "Coach: ") + m.text))}
Reply with JSON only: {"reply":"2-5 short sentences","actions":[]}. Actions you may take when the user's message calls for them:
{"type":"person","name":"","role":"","place":"","note":"","followUpDays":2}
{"type":"quest","tier":0,"title":"","why":"","prep":"exact steps or a 3-sentence script","channel":"Ask|Show|Show up|Apply|Give|Explore","url":""}
{"type":"win","text":""}
{"type":"opportunity","title":"","date":"YYYY-MM-DD","where":"","url":""}`,
      { json: true },
    );
    const receipts = [];
    for (const a of data.actions || []) {
      if (a.type === "person" && a.name) {
        d.people.push({
          name: a.name,
          role: a.role || "",
          place: a.place || "Coach",
          note: a.note || "",
          status: "Met",
          date: day(),
          next: plus(+a.followUpDays || 2),
        });
        receipts.push(
          "Added " +
            a.name +
            " to People · follow up " +
            plus(+a.followUpDays || 2),
        );
      }
      if (a.type === "quest" && a.title) {
        const x = {
          ...q(
            Math.min(2, +a.tier || 0),
            a.title,
            a.why || "",
            a.prep || "",
            a.channel || "Ask",
            /^https:\/\//.test(a.url || "") ? a.url : "",
          ),
          id: uid(),
          goal: p.goal,
        };
        deal().push(x);
        receipts.push("Added a quest: " + a.title);
      }
      if (a.type === "win" && a.text) {
        if (d.log[0]) d.log[0].wins.push({ date: day(), text: a.text });
        receipts.push("Logged a win");
      }
      if (a.type === "opportunity" && a.title) {
        d.opps.unshift({
          id: uid(),
          kind: "event",
          title: a.title,
          date: a.date || "",
          where: a.where || "",
          url: /^https:\/\//.test(a.url || "") ? a.url : "",
          source: "Coach",
        });
        receipts.push("Saved to Radar: " + a.title);
      }
    }
    d.chat.push({
      text:
        data.reply + (receipts.length ? "\n\n✓ " + receipts.join("\n✓ ") : ""),
      links: src,
    });
  } catch (e) {
    d.chat.push({ text: "I couldn’t reach Gemini: " + e.message });
  }
  busy = "";
  save();
  render();
}
async function smartDeal() {
  const p = profile(),
    lane = laneOf(p.goal);
  note("Dealing…", "<p>Gemini is picking your three cards.</p>");
  try {
    const { data } = await ask(
      keys(),
      `You are GYST's quest engine. Deal exactly 3 luck-raising quests for today: tier 0 easy win (under ${Math.round(p.time / 3)} min), tier 1 stretch, tier 2 wild card. Rules: ban generic advice ("network more"); be specific and time-limited; respect the user's budget, mobility, travel radius, social comfort and where they get stuck; split cards across their goals; never repeat recent quests; only use URLs from the opportunity list below, otherwise leave url empty; outreach must follow the 3-sentence rule and use public work contacts only; love goals are exposure-only.
Profile: ${JSON.stringify({ ...p, goals: goals() })}
Channels to draw from: ${channels
        .filter((c) => c.lane === "all" || c.lane === lane)
        .map((c) => c.name)
        .join("; ")}
Channels under a 3-week test: ${
        d.tests
          .filter((t) => !t.end)
          .map((t) => channels[t.ch].name)
          .join("; ") || "none"
      }
Saved opportunities: ${JSON.stringify(
        d.opps
          .filter((o) => !o.date || o.date >= day())
          .slice(0, 12)
          .map((o) => ({
            title: o.title,
            date: o.date,
            where: o.where,
            url: o.url,
          })),
      )}
People to follow up: ${JSON.stringify(dueFollowUps().map(([a]) => a.name))}
Recent quests: ${JSON.stringify(d.log.slice(0, 12).map((l) => l.title))}
Reply with JSON only: {"cards":[{"tier":0,"goal":"","title":"","why":"one line on why it raises luck","prep":"exact steps or script","channel":"Ask|Show|Show up|Apply|Give|Explore","url":"","min":10}]}`,
      { json: true },
    );
    const keep = deal().filter(done),
      fresh = (data.cards || [])
        .slice(0, 3)
        .map((c) => ({
          ...q(
            Math.min(2, +c.tier || 0),
            c.title,
            c.why,
            c.prep,
            c.channel || "Ask",
            /^https:\/\//.test(c.url || "") ? c.url : "",
          ),
          goal: c.goal || p.goal,
          min: +c.min || 10,
          id: uid(),
        }));
    if (!fresh.length) throw new Error("No cards came back.");
    d.plans[day()] = [
      ...keep,
      ...fresh.filter((f) => !keep.some((k) => k.i === f.i)),
    ].sort((a, b) => a.i - b.i);
    save();
    modal.close();
    render();
  } catch (e) {
    note("Couldn’t deal", "<p>" + esc(e.message) + "</p>");
  }
}
async function findWithGemini() {
  const p = profile(),
    c = ctx();
  busy = "Searching the web for real events near " + c.city + "…";
  render();
  try {
    const { data, sources: src } = await ask(
      keys(),
      `Find up to 10 real, upcoming events or opportunities between ${day()} and ${plus(45)} within ${c.radius} miles of ${c.city}${p.travel ? " or in " + p.travel : ""} that would raise the luck of someone whose goal is "${c.goal}"${p.lane ? " (lane: " + p.lane + ")" : ""}. Look across libraries, university public calendars, festivals, meetups, workshops, industry mixers, open calls, city film or arts offices and venues. ${/Free/.test(p.budget || "") ? "Prefer free events." : ""} ${/transit|Walk/.test(p.mobility || "") ? "They don’t drive: prefer places reachable on foot or by transit." : ""} Only include items you found on a real page, with that page's https URL. Reply with JSON only: {"items":[{"title":"","date":"YYYY-MM-DD","where":"","cost":"","url":"","note":"why it fits"}]}`,
      { json: true, search: true },
    );
    const n = remember(
      (data.items || []).map((o) => ({
        ...o,
        kind: "event",
        source: "Gemini search",
      })),
      "Gemini search",
    );
    busy = "";
    render();
    note(
      "Found " + n + " new",
      "<p>Check each one on its own page before you go.</p>" +
        src
          .slice(0, 8)
          .map(
            (s) =>
              `<p><small><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a></small></p>`,
          )
          .join(""),
    );
  } catch (e) {
    busy = "";
    render();
    note("Search failed", "<p>" + esc(e.message) + "</p>");
  }
}
async function findPeople(how) {
  const f = document.getElementById("findform"),
    role = f?.role.value.trim() || "organizer",
    domain = f?.domain.value.trim(),
    c = ctx();
  busy = "Looking for people…";
  render();
  try {
    let leads = [];
    if (how === "gemini") {
      const { data } = await ask(
        keys(),
        `Use the credit-trail method to find up to 8 real people working as "${role}" near ${c.city} who would help someone whose goal is "${c.goal}". Prefer people who did something public recently: a festival lineup, credits on a local short, a Vimeo Staff Pick, a crowdfunding campaign, a local show. Give only public professional contact routes: a portfolio contact page, an agency, a public booking email, or a public professional profile. Never home addresses, personal phone numbers or private accounts. Reply with JSON only: {"people":[{"name":"","role":"","why":"what they did recently","link":"https url","contact":"public work route or empty"}]}`,
        { json: true, search: true },
      );
      leads = data.people || [];
    }
    if (how === "apollo") leads = await apolloSearch(keys(), role, c.city);
    if (how === "pdl") leads = await pdlSearch(keys(), role, c.city);
    if (how === "hunter") {
      if (!domain)
        throw new Error("Add a company website for Hunter, like studio.com.");
      leads = await hunterDomain(
        keys(),
        domain.replace(/^https?:\/\//, "").split("/")[0],
      );
    }
    sub.leads = leads.map((l) => ({
      ...l,
      link: /^https:\/\//.test(l.link || "") ? l.link : "",
    }));
    if (!sub.leads.length)
      note("No one found", "<p>Try another role or source.</p>");
  } catch (e) {
    note("Search failed", "<p>" + esc(tellCors(e)) + "</p>");
  }
  busy = "";
  render();
}
const goalWords = () =>
  (
    profile().goal +
    " " +
    (profile().lane || "") +
    " " +
    (profile().targets || "")
  )
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length > 3);
function rank(list) {
  const w = goalWords();
  return list
    .map((l) => ({
      ...l,
      hits: w.filter((x) =>
        (l.role + " " + (l.why || "")).toLowerCase().includes(x),
      ).length,
    }))
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 40)
    .map((l) => ({
      ...l,
      why:
        (l.hits ? "Close to your goal · " : "") +
        (l.why || "Already in your network"),
    }));
}
async function importLinkedIn(file) {
  const rows = (await file.text()).split(/\r?\n/),
    start = rows.findIndex((r) => /^First Name,/.test(r));
  if (start < 0)
    return alert("That doesn’t look like LinkedIn’s Connections.csv.");
  const head = rows[start].split(","),
    col = (n) => head.indexOf(n),
    split = (r) =>
      r
        .match(/("([^"]|"")*"|[^,]*)(,|$)/g)
        .map((c) =>
          c.replace(/,$/, "").replace(/^"|"$/g, "").replaceAll('""', '"'),
        );
  const list = rows
    .slice(start + 1)
    .filter(Boolean)
    .map(split)
    .map((r) => ({
      name: (r[col("First Name")] + " " + r[col("Last Name")]).trim(),
      role: [r[col("Position")], r[col("Company")]].filter(Boolean).join(" · "),
      link: r[col("URL")] || "",
      contact: r[col("Email Address")] || "",
      why: "LinkedIn connection since " + (r[col("Connected On")] || "?"),
    }));
  sub.leads = rank(list);
  render();
}
async function importInstagram(file) {
  try {
    const j = JSON.parse(await file.text()),
      arr = j.relationships_following || j.relationships_followers || j;
    sub.leads = (Array.isArray(arr) ? arr : [])
      .flatMap((x) => x.string_list_data || [])
      .map((s) => ({
        name: "@" + s.value,
        role: "Instagram",
        link: /^https:/.test(s.href || "")
          ? s.href
          : "https://www.instagram.com/" + s.value,
        why: "You follow them",
      }))
      .slice(0, 60);
    render();
  } catch {
    alert("That doesn’t look like Instagram’s following.json.");
  }
}
function keysDialog() {
  show(
    "Connect your sources",
    "<p>Keys are saved only on this device and sent only to their own service. Leave anything blank to skip it. Exports never include keys.</p>" +
      sources
        .filter((s) => s.keys)
        .map(
          (s) =>
            `<div class="panel"><b>${esc(s.name)}</b> ${pill(s.cost)}<p><small>${esc(s.what)}</small></p>${s.keys.map(([k, l, dflt]) => (k === "feeds" ? field(l, k, keys()[k] || "", "area", true) : field(l, k, keys()[k] || dflt || "", "text", true))).join("")}${s.signup ? `<a class="link" href="${s.signup}" target="_blank" rel="noopener">Get a key ${icon("arrow-up-right")}</a>` : ""}</div>`,
        )
        .join(""),
    "Save keys",
    (v) => {
      d.keys = Object.fromEntries(
        Object.entries(v)
          .filter(([, x]) => String(x).trim())
          .map(([k, x]) => [k, String(x).trim()]),
      );
      save();
      render();
    },
  );
  modal.querySelectorAll("input").forEach((i) => (i.autocomplete = "off"));
}
function csv() {
  return [
    ["Name", "Role", "Link", "Contact", "Status", "Where met", "Follow up"],
    ...d.people.map((a) => [
      a.name,
      a.role,
      a.link,
      a.contact,
      a.status || "Met",
      a.place,
      a.next,
    ]),
  ]
    .map((r) =>
      r.map((c) => '"' + String(c ?? "").replaceAll('"', '""') + '"').join(","),
    )
    .join("\n");
}
document.onclick = async (e) => {
  let action = e.target.closest("[data-act]")?.dataset.act;
  if (!action) return;
  e.preventDefault();
  const keepOpen = ["polish", "copybody", "mailbody"].includes(action);
  if (!keepOpen) modal.close();
  let [k, i, j] = action.split(":"),
    p = profile(),
    x = current;
  switch (k) {
    case "start":
      if (!d.profile) return setup();
      location.hash = "app";
      scrollTo(0, 0);
      break;
    case "page":
      page = i;
      render();
      scrollTo(0, 0);
      break;
    case "sub":
      sub[i] = j;
      page = i;
      render();
      break;
    case "status":
      sub.status = i;
      render();
      break;
    case "alllanes":
      sub.all = !sub.all;
      render();
      break;
    case "sample":
      view(samples[i], true);
      break;
    case "quest":
      view(deal()[i]);
      break;
    case "done":
      log(x);
      break;
    case "manual":
      log({ id: uid(), channel: "Personal" });
      break;
    case "visit":
      openUrl(x.url);
      break;
    case "open":
      openUrl(decodeURIComponent(i));
      break;
    case "swap": {
      const cards = deal(),
        at = cards.indexOf(x),
        used = new Set(cards.map((c) => c.title)),
        next = pool(goals().find((g) => g.goal === x.goal) || goals()[0])
          .filter((y) => y.i === x.i && !used.has(y.title))
          .sort((a, b) => score(b) - score(a))[0];
      if (at < 0 || !next) return;
      cards[at] = { ...next, id: uid(), min: x.min };
      d.swaps[day()] = (d.swaps[day()] || 0) + 1;
      save();
      render();
      view(cards[at]);
      break;
    }
    case "calendar": {
      const format = (t) =>
        new Date(t).toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
      let t = Date.now() + 3600000;
      openUrl(
        "https://calendar.google.com/calendar/render?" +
          new URLSearchParams({
            action: "TEMPLATE",
            text: x.title,
            details: x.prep + " " + (x.url || ""),
            dates: format(t) + "/" + format(t + (x.min || 15) * 60000),
          }),
      );
      break;
    }
    case "email":
      show(
        "Review your note",
        "<p>Use a public work address or someone you know. Only you can send this message.</p>" +
          field("To", "to", "", "email") +
          field(
            "Message",
            "body",
            "Hi,\n\n" + x.prep + "\n\nThanks,\n" + p.name,
            "area",
          ),
        "Open mail app",
        (v) => mail(v.to, x.title, v.body),
      );
      break;
    case "compose":
      compose(i, j || 0);
      break;
    case "polish": {
      const ta = modal.querySelector("textarea");
      ta.value = "Polishing…";
      try {
        const { text } = await ask(
          keys(),
          `Rewrite this outreach note so it follows the 3-sentence rule (specific hook, who I am with one link, tiny next step). Keep it under 70 words, warm, no flattery clichés, same facts. Return only the note.\n\n${current.draft ? JSON.stringify(current.draft) : ""}\n\nDraft:\n${ta.defaultValue}`,
        );
        ta.value = text.trim();
      } catch (er) {
        ta.value = ta.defaultValue;
        alert(er.message);
      }
      break;
    }
    case "copybody":
      navigator.clipboard
        ?.writeText(modal.querySelector("textarea").value)
        .then(
          () => (e.target.closest("button").textContent = "Copied ✓"),
          () => alert("Select the text and copy it."),
        );
      break;
    case "mailbody":
      mail(
        current.draft.to,
        "Hello from " + (p.name || "GYST"),
        modal.querySelector("textarea").value,
        true,
      );
      break;
    case "snooze":
      d.people[i].next = plus(14);
      save();
      render();
      break;
    case "answer":
      show(
        "Daily question",
        field("Your answer", "answer"),
        "Create quest",
        (v) => answer(v.answer),
      );
      break;
    case "win":
      if (!d.log.length) return log({ id: uid(), channel: "Personal" });
      show(
        "What came back?",
        select(
          "What led to it?",
          "seed",
          d.log.map((l, n) => n + 1 + " · " + l.title + " · " + l.date),
          i === undefined
            ? null
            : +i + 1 + " · " + d.log[i].title + " · " + d.log[i].date,
        ) + field("Your win", "text"),
        "Save win",
        (v) => {
          const l = d.log[parseInt(v.seed) - 1];
          l.wins.push({ date: day(), text: v.text });
          const t = d.tests.find((t) => !t.end && t.ch === l.ch);
          if (t) t.convos++;
          save();
          page = "Ledger";
          render();
        },
      );
      break;
    case "person":
      person(i);
      break;
    case "pin":
      show(
        "Pin a dream",
        field("Wish", "wish") +
          field("Best outcome", "outcome") +
          field("If this obstacle comes up…", "obstacle") +
          field("Then I will…", "plan") +
          '<label>Optional photo<input type="file" name="photo" accept="image/*"></label>',
        "Pin it",
        async (v) => {
          v.photo = await shrink(v.photo);
          d.pins.push(v);
          save();
          render();
        },
      );
      break;
    case "use": {
      let a = d.pins[i];
      add({ ...q(1, a.wish, a.outcome, a.plan, "Explore"), pin: +i });
      break;
    }
    case "jobs":
      radar();
      break;
    case "job": {
      let a = jobs[i];
      add(
        q(
          1,
          a.title + " · " + a.company_name,
          "Remotive · Posted " + a.publication_date.slice(0, 10),
          "Check location requirements and tailor a work sample to the role. Apply through Remotive.",
          "Apply",
          a.url,
        ),
      );
      break;
    }
    case "add":
      addOpportunity();
      break;
    case "smart":
      smartDeal();
      break;
    case "refresh": {
      const list = sources.filter((s) => s.run && ready(s, keys()));
      runSources(list);
      break;
    }
    case "run":
      runSources([byId[i]]);
      break;
    case "gfind":
      findWithGemini();
      break;
    case "foundq":
    case "oppq": {
      const o = [...found, ...d.opps].find((o) => o.id === i);
      if (o) toQuest(o);
      break;
    }
    case "oppsave": {
      const o = found.find((o) => o.id === i);
      found = found.filter((o) => o.id !== i);
      if (o) d.opps.unshift(o);
      save();
      render();
      break;
    }
    case "oppdel":
      d.opps = d.opps.filter((o) => o.id !== i);
      save();
      render();
      break;
    case "chq":
      add(fromChannel(channels[i], goals()[0]));
      break;
    case "test":
      if (d.tests.filter((t) => !t.end).length >= 3)
        return alert("Three tests at once is plenty. End one first.");
      d.tests.push({ id: uid(), ch: +i, start: day(), tries: 0, convos: 0 });
      sub.Radar = "Tests";
      save();
      render();
      break;
    case "try":
    case "convo": {
      const t = d.tests.find((t) => t.id === i);
      t[k === "try" ? "tries" : "convos"]++;
      save();
      render();
      break;
    }
    case "endtest":
      d.tests.find((t) => t.id === i).end = day();
      save();
      render();
      break;
    case "eco": {
      const c = ctx();
      note(
        "Mapping…",
        "<p>Gemini is finding your field’s backdoors near " +
          esc(c.city) +
          ".</p>",
      );
      try {
        const { data } = await ask(
          keys(),
          `For someone whose goal is "${c.goal}" near ${c.city}, name real examples for each of these five backdoors: Supply and gear houses; The gatekeeper’s assistant (roles to approach); Public work-in-progress feeds; Niche trade directories; Adjacent hangouts. Reply with JSON only: {"rows":[["Supply and gear houses","examples"],...]}`,
          { json: true, search: true },
        );
        d.eco = { ...(d.eco || {}), [c.goal]: data.rows.slice(0, 5) };
        save();
        modal.close();
        render();
      } catch (er) {
        note("Couldn’t map it", "<p>" + esc(er.message) + "</p>");
      }
      break;
    }
    case "pfind":
      findPeople(i);
      break;
    case "lead": {
      const l = sub.leads[i];
      d.people.push({
        name: l.name,
        role: l.role || "",
        link: l.link || "",
        contact: l.contact || "",
        note: l.why || "",
        place: "Found in GYST",
        status: "To contact",
        date: day(),
      });
      sub.leads = sub.leads.filter((_, n) => n !== +i);
      save();
      render();
      break;
    }
    case "gcontacts":
      busy = "Opening Google…";
      render();
      try {
        sub.leads = rank(await googleContacts(keys()));
      } catch (er) {
        alert(er.message);
      }
      busy = "";
      render();
      break;
    case "csv":
      download("GYST rolodex.csv", csv(), "text/csv");
      break;
    case "csvcopy":
      navigator.clipboard?.writeText(csv()).then(
        () => alert("Copied."),
        () => download("GYST rolodex.csv", csv(), "text/csv"),
      );
      break;
    case "letter":
      note("Writing…", "<p>Gemini is writing your letter.</p>");
      try {
        const month = d.log.filter((l) => age(l.date) < 30);
        const { text } = await ask(
          keys(),
          `Write a warm, cheeky weekly luck letter (under 120 words) to ${p.name || "the user"}, whose goal is "${p.goal}". Celebrate attempts, not just results. Name one channel to double down on and one to try next week. Data: ${JSON.stringify(month.map((l) => ({ title: l.title, channel: l.channel, wins: l.wins.length, mood: l.mood })))}`,
        );
        d.letter = text.trim();
        save();
        modal.close();
        render();
      } catch (er) {
        note("Couldn’t write it", "<p>" + esc(er.message) + "</p>");
      }
      break;
    case "say":
      document.getElementById("msg").value =
        i === "Plan my week"
          ? "Plan my week: which quests and events should I do, given my time?"
          : i + ": ";
      document.getElementById("msg").focus();
      break;
    case "keys":
      keysDialog();
      break;
    case "goal2":
      show(
        "Add another goal",
        "<p>GYST splits your daily cards across your goals.</p>" +
          select("Life sector", "sector", [
            "Career",
            "Creativity",
            "Friends",
            "Health",
            "Money",
            "Home",
            "Love",
          ]) +
          field("Goal", "goal") +
          field("Stepping stones, one per line", "targets", "", "area"),
        "Add goal",
        (v) => {
          p.extra = [...(p.extra || []), v].slice(0, 2);
          delete d.plans[day()];
          save();
          render();
        },
      );
      break;
    case "dropgoal":
      p.extra.splice(+i, 1);
      delete d.plans[day()];
      save();
      render();
      break;
    case "settings":
      show(
        "Settings",
        "<p>" +
          esc(p.name) +
          " · " +
          esc(p.city) +
          "</p><p>Goals: " +
          goals()
            .map(
              (g, n) =>
                esc(g.goal) +
                (n ? " " + btn("remove", "dropgoal:" + (n - 1), "link") : ""),
            )
            .join(" · ") +
          '</p><p>Saved on this device only. No sale or advertising use. Editing your goal replaces today’s cards. Your ledger stays intact.</p><div class="row">' +
          btn("Edit goal and answers", "edit", "btn small") +
          (goals().length < 3
            ? btn("＋ Add a goal", "goal2", "btn small")
            : "") +
          btn(icon("key-round") + " Connect sources", "keys", "btn small") +
          btn("Export data", "export") +
          btn("Delete all data", "delete") +
          "</div>",
      );
      break;
    case "edit":
      setup();
      break;
    case "export":
      download("GYST.json", JSON.stringify({ ...d, keys: undefined }, null, 2));
      break;
    case "delete":
      if (confirm("Permanently delete all GYST data on this device?")) {
        localStorage.removeItem("gyst");
        d = empty();
        location.hash = "home";
      }
      break;
  }
};
function mail(to, subject, body, keep) {
  let addr = String(to || "")
    .trim()
    .toLowerCase();
  if (!addr) return alert("Add their public work email first.");
  if (
    d.sent.some((a) => a.addr === addr) ||
    d.sent.filter((a) => a.date === day()).length >= 3
  )
    return alert("Limit reached. One draft per address and three per day.");
  d.sent.push({ addr, date: day() });
  save();
  if (!keep) modal.close();
  location.href =
    "mailto:" +
    encodeURIComponent(addr) +
    "?subject=" +
    encodeURIComponent(subject) +
    "&body=" +
    encodeURIComponent(body);
}
async function answer(text) {
  const p = profile();
  d.notebook.unshift({ date: day(), text });
  if (/film|cinema/i.test(p.goal) && keys().tmdb) {
    try {
      const f = await tmdbFilm(keys(), text),
        who =
          f.crew.find((c) => c.job === "Director of Photography") || f.crew[0];
      return add({
        ...q(
          2,
          who ? `Tell ${who.name} why ${f.film} landed` : "Explore " + text,
          `You loved it. The ${who?.job || "crew"} rarely hears why.`,
          (who
            ? `Find ${who.name}’s public portfolio or agency (${who.url}). Send 3 sentences: the exact shot or moment you loved, who you are with one link, no ask. `
            : "") + (f.next.length ? `Watch next: ${f.next.join(", ")}.` : ""),
          "Ask",
          who?.url || "",
        ),
        daily: true,
      });
    } catch {}
  }
  if (hasAI(keys()))
    try {
      note(
        "Making your quest…",
        "<p>Turning your answer into a bonus quest.</p>",
      );
      const { data } = await ask(
        keys(),
        `The user's goal is "${p.goal}" in ${p.city}. Today's daily question was answered: "${text}". Turn the answer into ONE specific, luck-raising bonus quest (for a film: who made the part they loved and a 3-sentence appreciation note via a public work contact; for a book or podcast: write to the author or host; otherwise the closest real person or room). Reply with JSON only: {"title":"","why":"","prep":"","channel":"Ask|Show|Show up|Apply|Give|Explore"}`,
        { json: true },
      );
      modal.close();
      return add({
        ...q(2, data.title, data.why, data.prep, data.channel || "Ask"),
        daily: true,
      });
    } catch {}
  add({
    ...q(
      0,
      "Explore " + text,
      "Turn curiosity into one step toward " + p.goal,
      `Find out who worked on “${text}”. Write down one technique to try and schedule a practice session.`,
      "Explore",
    ),
    daily: true,
  });
}
onhashchange = () => {
  modal.close();
  render();
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
  if (["#home", "#app"].includes(location.hash)) scrollTo(0, 0);
};
if (Capacitor.isNativePlatform() && d.profile) location.hash = "app";
render();
