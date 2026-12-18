import { listenForShares, shareForm } from "./inbox.js";
import {
  travelFields,
  wireTravel,
  radius,
  origin,
  travelKey,
  matches,
} from "./events.js";
import "./features.css";
import {
  opportunities,
  jobQuest,
  maps,
  routeLine,
  instructions,
} from "./quests.js";
import { advisor } from "./advisor";
import { onboard, dictation, companion } from "./onboarding";
import { plan, domain } from "./intelligence";
import { community, service, leaveCommunity } from "./community";
import { network, sourcePicker, samplePerson } from "./network";
const uid = () =>
  crypto.randomUUID?.() || crypto.getRandomValues(new Uint32Array(4)).join("-");
import "@fontsource-variable/dm-sans";

import "@fontsource-variable/fraunces/wght-italic.css";
import "./style.css";
import { artwork, reduced, tiltCards, celebrate } from "./art";
import {
  createIcons,
  ArrowRight,
  ArrowUpRight,
  ArrowDown,
  Copy,
  RotateCw,
  Pause,
  Play,
  Users,
  LayoutGrid,
  BookOpen,
  CalendarDays,
  Ticket,
  MapPin,
  Globe,
  Inbox,
  SlidersHorizontal,
  Link2,
  ChevronLeft,
  Sparkles,
  Clock3,
  X,
  Settings,
  Check,
  Plus,
} from "lucide";
import { Capacitor } from "@capacitor/core";
import { Share } from "@capacitor/share";
import { Browser } from "@capacitor/browser";
const main = document.querySelector("main"),
  modal = document.querySelector("dialog");
modal.addEventListener("cancel", () => stopSpeech?.());
const icons = () =>
  createIcons({
    icons: {
      ArrowRight,
      ArrowUpRight,
      ArrowDown,
      Copy,
      RotateCw,
      Pause,
      Play,
      Users,
      LayoutGrid,
      BookOpen,
      CalendarDays,
      Ticket,
      MapPin,
      Globe,
      Inbox,
      SlidersHorizontal,
      Link2,
      ChevronLeft,
      Sparkles,
      Clock3,
      X,
      Settings,

      Check,
      Plus,
    },
  });
const icon = (n) => '<i data-lucide="' + n + '"></i>',
  arrow = icon("arrow-right");
const btn = (label, action, cls = "") =>
  `<button class="${cls}" data-act="${action}">${label}</button>`;
const brand =
  '<a href="#home" class="brand" aria-label="GYST home"><img src="/logo.svg?v=2" alt=""><span>GYST</span></a>';
const tag = (s) => '<div class="tag">' + s + "</div>";
const types = ["Easy win", "Stretch", "Wild card"],
  minutes = [5, 15, 10];
const examples = [
  [
    "Direct a film",
    "Meet collaborators",
    "One person from your old class now edits documentaries.",
    "If it’s Tuesday at lunch, I’ll send a two-line note about my short film.",
    "A classmate introduces you to a sound designer. Record the introduction next to the note that started it.",
  ],
  [
    "Find a new job",
    "Explore a role",
    "A former coworker moved into a field you’re curious about.",
    "After my morning coffee, I’ll ask what their team looks for in a new hire.",
    "They point you to an opening. Record the lead so you can see which conversations helped.",
  ],
  [
    "Make friends",
    "Find a community",
    "The local library hosts a monthly book club.",
    "When the next meeting ends, I’ll ask someone what they’re reading next.",
    "You swap recommendations and make plans to meet again. Log the conversation and the book club that led to it.",
  ],
];
let example = 0,
  step = 0;
const science = [
  [
    "Expand your circle",
    "People outside your usual circle often hear different news. In a large LinkedIn study, moderately weak ties helped people find jobs. GYST prompts you to reconnect or try a new group.",
    "Weak ties and job mobility · Science",
    "https://doi.org/10.1126/science.abl4476",
  ],
  [
    "Make it easy to act",
    "It’s easy to let a good intention slip. An if–then plan links a cue to a specific action, which can make follow-through more likely. GYST gives you a draft, a next step, or a calendar reminder.",
    "If–then planning · American Psychologist",
    "https://doi.org/10.1037/0003-066X.54.7.493",
  ],
  [
    "Notice what helps",
    "When you’re focused on finishing a task, you can miss an unexpected lead. Try a week of looking for one surprising detail a day. Your ledger separates what happened by chance from what you did next, including wins that came later.",
    "Keith Sawyer · The Science of Luck",
    "https://keithsawyer.substack.com/p/the-science-of-luck",
  ],
];
function story() {
  const [title, why, label, url] = science[step];
  return `<div class="story-copy"><h3>${title}</h3><p>${why}</p>${url ? `<a class="source" target="_blank" rel="noopener" href="${url}">${label} ${icon("arrow-up-right")}</a>` : ""}</div><div class="example c${step}">${tag("Example · " + examples[example][0])}<h3>${examples[example][step + 2]}</h3>${btn(step === 2 ? "Try a quest " + arrow : "Next step " + arrow, step === 2 ? "demo" : "step:" + (step + 1), "textLink")}</div>`;
}
function exampleButtons() {
  return examples
    .map(
      ([name], i) =>
        `<button data-act="example:${i}" aria-pressed="${example === i}">${name}</button>`,
    )
    .join("");
}
function landing() {
  return `<div class="intro" id="home"><header>${brand}<nav><a href="#how">How it works</a><a href="#quests">Try a quest</a><a href="#faq">FAQ</a></nav>${btn("Open app " + icon("arrow-up-right"), "start", "btn small")}</header>
 <div class="hero"><div class="introText"><div class="eyebrow">${icon("sparkles")} Get Your Shit Together</div><h1>Make your<br>own <em>luck.</em></h1>
 <p>GYST is your personal luck maximizer. Get three small quests a day to meet new people, find opportunities, and follow through.</p>
 <div class="row">${btn((d.profile ? "My daily deal" : "Get started") + " " + arrow, "start", "btn")}${d.profile ? btn("Replay onboarding", "edit", "textLink") : '<a class="textLink" href="#quests">Try a quest ' + icon("arrow-down") + "</a>"}</div></div>
 <div class="bloom"><canvas tabindex="0" role="img" aria-label="Iridescent flower. Drag or press the arrow keys to rotate."></canvas>
 <div class="flower-tools"><button class="spin" title="Spin the flower" aria-label="Spin the flower">${icon("rotate-cw")}</button><button class="pause" title="Pause motion" aria-label="Pause motion">${icon("pause")}</button></div></div></div></div>
 <section class="wrap" id="how"><div class="center">${tag("The psychology of luck")}<h2>What can you <em>influence?</em></h2><p class="lede">Chance, timing, and access all play a part. You can’t guarantee a break, but you can create more chances to notice one and act on it.</p></div>
 <div class="lesson"><div class="steps">${["Connect", "Act", "Reflect"].map((name, i) => `<button data-act="step:${i}" aria-pressed="${step === i}"><small>0${i + 1}</small>${name}</button>`).join("")}</div><div id="story" aria-live="polite">${story()}</div></div></section>
 <section id="quests" class="wrap center">${tag("Try a sample deal")}<h2>Pick an ambition. <em>See your quests.</em></h2><div class="switcher">${exampleButtons()}</div><div id="sampleCards">${tiles(sampleDeals[example], true)}</div>${btn("Deal my cards " + arrow, "fromSample", "btn")}</section>
 <section class="wrap" id="faq"><h2>Good questions</h2>${[
   [
     "What does GYST stand for?",
     "Get Your Shit Together. Tell Clover your ambitions, pick a focus and set a daily time budget. GYST gives you an easy win, a stretch, and a wild card. Pick whichever fits your day.",
   ],
   [
     "Does GYST really make me luckier?",
     "Nobody can promise an outcome. GYST helps you take more of the actions that can lead to one. You can see which efforts led to conversations, introductions, or offers in your ledger. A quiet week is never a personal failure.",
   ],
   ["Is GYST free?", "Yes. You can start without an account."],
   [
     "Does GYST send messages for me?",
     "No. You review each draft and send it yourself from your mail app.",
   ],
   [
     "Where does my data live?",
     "Your personal plan and ledger are stored on this device. Export or delete them in Settings. Voice input may use your browser’s speech service. If enabled, AI advice shares only the fields listed before you opt in. Joining the optional directory stores a skill pair and profile link on the server for up to 30 days. Leave before clearing browser storage to remove it early. The server checks Remotive and five public university calendars. GYST filters listings on your device. Your saved location stays here.",
   ],
   [
     "Can I use GYST on my phone?",
     "Yes. Open GYST in your phone’s browser or add it to your Home Screen from Safari. Data stays separate on each device.",
   ],
 ]
   .map(
     ([q, a]) =>
       `<details><summary>${q}${icon("plus")}</summary><p>${a}</p></details>`,
   )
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
const empty = () => ({ log: [], people: [], pins: [], plans: {}, sent: [] });
let d = JSON.parse(localStorage.gyst || "null") || empty(),
  page = "Today",
  current,
  jobs = [];
const save = () => {
  try {
    localStorage.gyst = JSON.stringify(d);
    return true;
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
const sampleDeals = examples.map(([goal], i) => {
  const demo = empty();
  if (!i)
    demo.people.push({
      name: "Maya",
      note: "Documentary film editor",
      place: "Film class · example contact",
    });
  return plan(
    {
      goal,
      focus: domain(goal).options[0],
      city: "Ann Arbor",
      stage: 0,
      time: 30,
      comfort: 2,
      name: "Alex",
    },
    demo,
    day(),
  );
});
let upcoming = [],
  feedKey,
  allEvents = [],
  format = "all",
  limit = 12;
const stampFor = (p) =>
  JSON.stringify([p.goal, p.focus, day(), ...travelKey(p)]);
const modeLabel = (x) =>
  x.mode === "virtual"
    ? "Virtual"
    : x.mode === "local"
      ? "In person · " + (x.miles < 0.1 ? "<0.1" : x.miles.toFixed(1)) + " mi"
      : "Remote job";
const formatText = (p) =>
  p.travel === "online"
    ? "Virtual only"
    : origin(p)
      ? radius(p) +
        " mi from " +
        (p.origin ? "your saved location" : p.city) +
        " + virtual"
      : "Set location · " + radius(p) + " mi + virtual";
function scope(p) {
  return `<div class="scope">${btn(icon("map-pin") + esc(formatText(p)) + icon("sliders-horizontal"), "travel", "setting")}</div>`;
}
function eventPage(p) {
  return `<div class="eventHeading"><div>${tag("Opportunity radar")}<h2>Events</h2><button class="goal" data-act="edit">${esc(p.goal)} ${icon("arrow-up-right")}</button></div>${scope(p)}</div>
<div class="eventFilter" role="group" aria-label="Event format">${[
    ["all", "All events"],
    ["local", "In person"],
    ["virtual", "Virtual"],
  ]
    .map(
      ([v, t]) =>
        `<button aria-pressed="${format === v}" data-act="filter:${v}">${t}</button>`,
    )
    .join("")}</div>
<section id="radar" aria-live="polite">Finding events…</section>
<div class="row">${btn("Save an event", "import:event", "btn small")}${btn("Refresh listings", "refresh", "textLink")}</div>`;
}
function travel() {
  const p = profile();
  let point = p.origin;
  show(
    "Event preferences",
    `<label>City<input name="city" value="${esc(p.city)}" maxlength="80" placeholder="Ann Arbor"></label>` +
      travelFields(p) +
      '<button type="button" class="textLink gps">Use my location</button><p class="geoStatus" role="status"></p><small>Distances are approximate straight-line miles. Your saved location stays on this device. Check your route before leaving.</small>',
    "Save preferences",
    (v) => {
      const cards = deal();
      Object.assign(p, {
        city: v.city.trim(),
        miles: Number(v.miles) || radius(p),
        travel: v.travel,
        origin: v.travel === "online" ? undefined : point,
      });
      const choices = plan(p, d, day());
      cards.slice(0, 3).forEach((x, i) => {
        if (
          !done(x) &&
          !x.checked?.length &&
          !x.openedMail &&
          (x.event ||
            x.channel === "Show up" ||
            (x.channel === "Give" && (x.address || x.source === "AAFF")))
        )
          cards[i] = { ...choices[i], id: uid() };
      });
      format = "all";
      feedKey = undefined;
      save();
      render();
    },
  );
  const f = modal.querySelector("form"),
    status = f.querySelector(".geoStatus"),
    gps = f.querySelector(".gps");
  wireTravel(f);
  function report() {
    status.textContent =
      f.elements.travel.value === "online"
        ? "Only virtual sessions will be suggested."
        : point
          ? "Using your approximate saved location. Edit your city to clear it."
          : origin({ city: f.elements.city.value })
            ? "Using the city center. Virtual sessions are always included."
            : "Use your location for precise local filtering. Without a known starting point, you’ll see virtual events.";
  }
  f.elements.city.oninput = () => {
    point = undefined;
    report();
  };
  f.elements.travel.addEventListener("change", report);
  report();
  gps.onclick = () => {
    if (!navigator.geolocation) {
      status.textContent = "Location is unavailable. Enter a city instead.";
      return;
    }
    gps.disabled = true;
    status.textContent = "Finding your location…";
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        point = [coords.latitude, coords.longitude].map((n) =>
          Number(n.toFixed(3)),
        );
        gps.disabled = false;
        f.elements.travel.value = "local";
        f.elements.travel.dispatchEvent(new Event("change"));
      },
      () => {
        gps.disabled = false;
        status.textContent =
          "Location unavailable. Enter your city or choose virtual only.";
      },
      { timeout: 10000, maximumAge: 60000 },
    );
  };
}

const profile = () => d.profile || {},
  age = (t) => Math.floor((Date.parse(day()) - Date.parse(t)) / 86400000);
function deal() {
  const p = profile(),
    today = day();
  let cards = d.plans[today];
  if (!cards || cards.slice(0, 3).some((x) => !x.version && !done(x))) {
    const next = plan(p, d, today).map((x, i) =>
      cards?.[i] && done(cards[i])
        ? cards[i]
        : { ...x, id: cards?.[i]?.id || uid() },
    );
    cards = d.plans[today] = next.concat(cards?.slice(3) || []);
    save();
  }
  return cards;
}
const done = (x) => d.log.find((l) => l.id === x.id);
function tiles(cards, sample = false) {
  return (
    '<div class="grid">' +
    cards
      .map((x, j) => {
        const complete = !sample && done(x);
        return `<button data-act="${sample ? "sample" : "quest"}:${j}" class="tile c${x.i}${complete ? " complete" : ""}" style="--order:${Math.min(j, 4)}">
 <span class="meta"><b>${types[x.i]}</b><span>${complete ? icon("check") + " Done" : icon("clock-3") + " " + (x.min || minutes[x.i]) + " min"}</span></span>
 ${artwork(x.i)}<span class="cardTitle">${esc(x.title)}${x.where ? `<small class="cardRoute">${esc(x.contact ? x.where : x.when || x.where)}</small>` : ""}</span>
 <strong>${complete ? "Log a win" : "View quest"} ${icon("arrow-up-right")}</strong></button>`;
      })
      .join("") +
    "</div>"
  );
}
const field = (l, k, v = "", type = "text") =>
  `<label>${l}${type === "area" ? `<textarea required name="${k}">${esc(v)}</textarea>` : `<input required name="${k}" type="${type}" value="${esc(v)}">`}</label>`;
const select = (l, k, opts, v) =>
  `<label>${l}<select name="${k}">${opts.map((o) => `<option ${o == v ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></label>`;
function show(title, content, label, fn) {
  stopSpeech?.();
  stopSpeech = null;
  modal.className = "";
  modal.onkeydown = null;
  modal.innerHTML =
    btn(icon("x"), "close", "close") +
    '<h3 id="dialog-title">' +
    esc(title) +
    "</h3><form>" +
    content +
    (label ? '<button class="btn">' + label + "</button>" : "") +
    "</form>";
  modal.querySelectorAll("[data-act]").forEach((b) => (b.type = "button"));
  modal.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    if (!fn) return;
    let v = Object.fromEntries(new FormData(e.target));
    if (
      Object.entries(v).some(
        ([k, t]) =>
          typeof t === "string" &&
          !t.trim() &&
          e.target.elements.namedItem(k)?.required,
      )
    )
      return alert("Please fill in each field.");
    modal.close();
    fn(v);
  };
  modal.querySelector(".close").setAttribute("aria-label", "Close");
  modal.showModal();
  modal.scrollTop = 0;
  icons();
}
const notice = document.querySelector("#notice");
let timer;
function feedback(text, undo) {
  clearTimeout(timer);
  notice.replaceChildren(document.createTextNode(text));
  if (undo) {
    const button = document.createElement("button");
    button.textContent = "Undo";
    button.onclick = () => {
      undo();
      notice.replaceChildren();
    };
    notice.append(button);
  }
  timer = setTimeout(() => notice.replaceChildren(), undo ? 8500 : 3200);
}
function choices(label, name, items, value) {
  return `<fieldset><legend>${label}</legend><div class="choices">${items.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}" ${String(v) === String(value) ? "checked" : ""}><span>${l}</span></label>`).join("")}</div></fieldset>`;
}
let startGoal = "",
  pendingEvents = false;
function setup(seed = "") {
  startGoal = seed;
  if (location.hash === "#onboarding") render();
  else location.hash = "onboarding";
}
function finish(p) {
  const previous = profile();
  const memo = (d.savedGoals ??= []);
  const key = previous.goal;
  if (key) {
    const record = {
      goal: key,
      p: previous,
      date: day(),
      cards: d.plans[day()],
    };
    d.savedGoals = [record, ...memo.filter((x) => x.goal !== key)].filter((x) =>
      p.goals.includes(x.goal),
    );
  }
  const match = d.savedGoals.find((x) => x.goal === p.goal);
  d.profile = p;
  const same =
    match &&
    match.date === day() &&
    ["stage", "focus", "comfort", "city", "time", "travel", "miles"].every(
      (k) => String(match.p[k]) === String(p[k]),
    );
  if (same && match.cards) d.plans[day()] = match.cards;
  else if (match?.date === day() && match.cards) {
    const cards = match.cards;
    d.plans[day()] = plan(p, d, day())
      .map((x, i) =>
        done(cards[i]) || cards[i].checked?.length || cards[i].openedMail
          ? cards[i]
          : { ...x, id: uid() },
      )
      .concat(cards.slice(3));
  } else delete d.plans[day()];
  save();
  format = "all";
  page = pendingEvents ? "Events" : "Today";
  pendingEvents = false;
  startGoal = "";
  location.replace("#app");
}
function tomorrow() {
  const t = new Date(day() + "T12:00:00Z");
  t.setUTCDate(t.getUTCDate() + 1);
  return t.toISOString().slice(0, 10);
}
function briefing(p, cards) {
  const complete = cards.filter(done).length;
  const short = d.lightDay === tomorrow();
  const next = cards.find((x) => !done(x));
  const msg = short
    ? "Tomorrow is set to six minutes. You can change that here."
    : d.lightDay === day()
      ? "Today is a lighter day. One small step is enough."
      : next
        ? (complete ? "Nice start. " : "") +
          (p.focus ? "Your priority is “" + p.focus + "”. " : "") +
          "Try “" +
          next.title +
          "” first. It takes " +
          next.min +
          " min."
        : "What came back? Tell me about a reply, an introduction, or something unexpected.";
  return `<div class="briefing">${companion}<div><b>Clover ${p.name ? "for " + esc(p.name) : ""}</b><p>${esc(msg)}</p></div><div class="briefActions">${btn("Ask Clover", "advisor", "btn small")}${btn(short ? "Change pace" : "Check in " + arrow, short ? "restore" : "checkin", "textLink")}</div></div>`;
}
let stopSpeech;
function checkin(prefill = "") {
  show(
    "What happened today?",
    `<p>Tell me about a conversation, a win, or a rough day. You’ll choose what to keep.</p><div class="say"><textarea name="note" aria-label="Today’s update" required maxlength="640" placeholder="I met Sam at a screening. I promised to send a script."></textarea><button class="speak" type="button" aria-label="Dictate update">Talk</button></div><small class="voiceHint">Review before saving. Your check-in stays on this device.</small>`,
    "Review with Clover",
    ({ note }) => {
      const personName = note.match(
        /(?:met|spoke (?:with|to)|talked to|introduced to)\s+([A-Z][a-z'-]+)/i,
      )?.[1];
      const hard =
        /rejected|exhaust|bad day|rough|stress|overwhelmed|hard day|tired|terrible|sad|burnt out|burned out|struggling/i.test(
          note,
        );
      const action = note.match(
        /(?:need to|promised to|should|have to|will|remember to)\s+([^.!?]+)/i,
      )?.[1];
      const next = personName
        ? "Follow up with " + personName
        : action || "Review today’s note";
      show(
        hard ? "Let’s take the pressure off." : "Here’s what I heard.",
        field("Save as an action in your ledger", "title", note, "area") +
          (personName
            ? field("New connection", "who", personName) +
              choices(
                "Add this person to your network?",
                "keep",
                [
                  ["no", "No"],
                  ["yes", "Yes"],
                ],
                "no",
              )
            : "") +
          field("Possible follow-up", "next", next) +
          choices(
            "Add this quest to today?",
            "follow",
            [
              ["no", "No"],
              ["yes", "Yes"],
            ],
            "no",
          ) +
          choices(
            hard
              ? "Make tomorrow lighter, just for one day?"
              : "Tomorrow’s pace",
            "pace",
            [
              ["normal", "Keep my plan"],
              ["light", "6 minutes"],
            ],
            d.lightDay === tomorrow() ? "light" : "normal",
          ),
        "Save check-in",
        (v) => {
          const seed = uid();
          d.log.unshift({
            id: seed,
            title: v.title,
            date: day(),
            goal: profile().goal,
            channel: "Check-in",
            mood: "Reflection",
            wins: [],
          });
          if (v.keep === "yes")
            d.people.push({
              name: v.who,
              place: "Check-in",
              note: v.title,
              date: day(),
              seed,
            });
          if (v.follow === "yes")
            deal().push({
              id: uid(),
              seed,
              i: 0,
              title: v.next,
              where: "Your check-in · " + day(),
              who:
                v.keep === "yes" && profile().sector !== "Love"
                  ? v.who
                  : undefined,
              steps: [
                "Review the promise you saved. " + v.title,
                v.next,
                "Save the outcome in your ledger.",
              ],
              why: "From your check-in today.",
              channel:
                v.keep === "yes" && profile().sector !== "Love"
                  ? "Ask"
                  : "Plan",
              prep:
                v.keep === "yes" && profile().sector !== "Love"
                  ? "Hi " +
                    v.who +
                    ", it was good meeting you. " +
                    (action
                      ? "I wanted to follow through on my promise to " +
                        action +
                        "."
                      : "Would you like to continue our conversation?")
                  : v.next,
              min: 5,
            });
          if (v.pace === "light") d.lightDay = tomorrow();
          else if (d.lightDay === tomorrow()) delete d.lightDay;
          save();
          render();
          feedback("Check-in saved");
        },
      );
    },
  );
  modal.querySelector("textarea").value = prefill;
  stopSpeech = dictation(modal);
}
function today(cards, p) {
  const n = cards.filter(done).length;
  return `<div class="dealHeading"><div>${tag(new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }))}<h2>${n === cards.length ? "All done for today" : "Your daily deal"}</h2><button class="goal" data-act="edit" aria-label="Edit ambition">${esc(p.goal)} ${icon("arrow-up-right")}</button></div>
 <div class="progress">${n} of ${cards.length} complete<div class="track">${cards.map((x) => `<i class="${done(x) ? "filled" : ""}"></i>`).join("")}</div></div></div>`;
}
function emptyPage(type, title, why, label, action) {
  return `<div class="empty c${type}"><div><h3>${title}</h3><p>${why}</p>${btn(label + " " + arrow, action, "textLink")}</div></div>`;
}
function pinOrder() {
  return d.pins
    .map((a, i) => i)
    .filter(
      (i) =>
        !d.pins[i].archived &&
        (!d.pins[i].goal || d.pins[i].goal === profile().goal),
    )
    .sort((i, j) => (d.pins[i].order ?? i) - (d.pins[j].order ?? j));
}
function reorder(i, j) {
  const order = pinOrder(),
    at = order.indexOf(i),
    to = order.indexOf(j);
  if (at < 0 || to < 0) return;
  order.splice(at, 1);
  order.splice(to, 0, i);
  order.forEach((index, rank) => (d.pins[index].order = rank));
  save();
  render();
}
function morning() {
  const order = pinOrder();
  if (!order.length) return "";
  const i = order[Math.floor(Date.parse(day()) / 86400000) % order.length],
    a = d.pins[i];
  const index = deal().findIndex((c) => c.pin === i);
  return `<div class="moment">${tag("30-second focus")}<h3>${esc(a.line || a.wish)}</h3><p>If ${esc(a.obstacle)}, then ${esc(a.plan)}.</p>${index < 0 ? btn("Make this a quest", "use:" + i, "textLink") : btn("View quest", "quest:" + index, "textLink")}${btn("View board", "page:Board", "textLink")}</div>`;
}
function starter(p) {
  const sector = domain(p.goal).key;
  const examples = {
    film: [
      "Finish a short film",
      "Screen my film with friends",
      "I get stuck choosing a scene",
      "Sketch the first three shots",
    ],
    creative: [
      "Show my work in progress",
      "Get feedback on one detail",
      "I keep polishing",
      "Send a rough draft to one trusted peer",
    ],
    work: [
      "Get an interview",
      "Explain my strongest work clearly",
      "I freeze when asked about results",
      "Record a one-minute story about a project I finished",
    ],
    friends: [
      "Find my regular crowd",
      "Know two people by name",
      "I feel awkward going alone",
      "Ask the host which activity welcomes newcomers",
    ],
    love: [
      "Find a group I like",
      "Go back for a second session",
      "I feel nervous",
      "Ask the host how the first session works",
    ],
    money: [
      "Make room in my budget",
      "Know my weekly spending limit",
      "I avoid looking at the totals",
      "Start with the last three purchases",
    ],
    venture: [
      "Test my idea",
      "Understand one customer’s problem",
      "I start building too early",
      "Ask one potential customer how they handle it now",
    ],
    health: [
      "Make time to practice",
      "Keep one appointment with myself",
      "My morning fills up",
      "Reserve ten minutes after lunch",
    ],
  };
  return (
    examples[sector] || [
      p.goal,
      "Try one small experiment",
      "I don’t know where to start",
      "Spend ten minutes on " + (p.focus || "one beginner exercise"),
    ]
  );
}
function board() {
  const order = pinOrder(),
    example = starter(profile());
  return (
    `<div class="eventHeading"><div>${tag("Vision board")}<h2>Dreams into action</h2><p>${esc(profile().goal)}</p></div><div class="row">${btn("＋ Pin a dream", "pin", "btn")}${btn("Save a link", "import:pin", "btn small")}</div></div>` +
    (order.length
      ? "<p>Tap a pin to see its plan. Drag or use the arrows to rearrange.</p>"
      : "") +
    `<div class="canvasBoard">${
      order.length
        ? order
            .map((i, n) => {
              const a = d.pins[i],
                logs = d.log.filter((l) => l.pin === i),
                wins = logs.flatMap((l) => l.wins),
                index = deal().findIndex((c) => c.pin === i);
              return `<article class="visionPin" draggable="true" data-pin="${i}">
 <button class="pinFace c${i % 3}" data-act="flip:${i}" aria-expanded="false"><span>${a.photo ? '<img alt="" src="' + esc(a.photo) + '">' : ""}<strong>${esc(a.wish)}</strong>${a.line ? "<p>" + esc(a.line) + "</p>" : ""}</span><span hidden><b>Best outcome</b><p>${esc(a.outcome)}</p><b>If ${esc(a.obstacle)}…</b><p>Then ${esc(a.plan)}.</p></span></button>
 <div class="pinFoot"><small>${logs.length} action${logs.length === 1 ? "" : "s"} · ${wins.length} win${wins.length === 1 ? "" : "s"}</small> ${wins.length ? '<small class="stamp">✦ Manifested</small>' : ""}
 ${wins.map((w) => "<p>✦ " + esc(w.text) + "</p>").join("")}
 <div class="row">${index < 0 ? btn("Add to today", "use:" + i, "textLink") : btn("View quest", "quest:" + index, "textLink")}${a.url ? btn("Source " + icon("arrow-up-right"), "pinLink:" + i) : ""}${btn("Edit", "editPin:" + i)}${n ? '<button aria-label="Move earlier" data-act="earlier:' + i + '">←</button>' : ""}${n < order.length - 1 ? '<button aria-label="Move later" data-act="later:' + i + '">→</button>' : ""}</div></div></article>`;
            })
            .join("")
        : `<article class="visionPin"><div class="pinFace c2">${tag("Imagine")}<strong>What would a great day look like?</strong></div><div class="pinFoot">${btn("Start with a photo", "pin", "textLink")}</div></article><article class="visionPin"><div class="pinFace c0">${tag("Example")}<strong>${esc(example[0])}</strong><small>If ${esc(example[2])}… ${esc(example[3])}.</small></div><div class="pinFoot">${btn("Try this example", "filmPin", "textLink")}</div></article><article class="visionPin"><div class="pinFace c1">${tag("Collect")}<strong>Keep the spark.</strong><small>Pin an article, event or portfolio and decide how you’ll use it.</small></div><div class="pinFoot">${btn("Pin a link", "import:pin", "textLink")}</div></article>`
    }</div>`
  );
}
function experiments() {
  const x = d.experiments?.[profile().goal];
  const actions = x ? d.log.filter((l) => l.experiment === x.id) : [],
    count = actions.length,
    ended = x && age(x.date) >= 7;
  const status = ended
    ? "You tried this " +
      count +
      " time" +
      (count === 1 ? "" : "s") +
      " and logged " +
      actions.flatMap((a) => a.wins).length +
      " wins. What would you keep doing, even on a quiet week?"
    : x
      ? count +
        " action" +
        (count === 1 ? "" : "s") +
        " logged · " +
        Math.max(0, 7 - age(x.date)) +
        " days left"
      : "Try a small habit for a week. Track what you did, even when nothing comes back.";
  return `<div class="panel">${tag("Luck experiment")}<h3>${x ? esc(x.name) : "What did you almost miss?"}</h3><p>${status}</p><div class="row">${x && age(x.date) < 7 ? btn("Today’s experiment", "tryHabit", "btn small") : ""}${ended ? btn("Review ledger", "page:Ledger", "btn small") : ""}${btn(x ? "Choose another" : "Choose an experiment", "habit", "textLink")}${btn("Log a surprise", "notice", "textLink")}</div></div>`;
}
const habits = [
  "Notice a possibility",
  "Share something unfinished",
  "Help a peer",
  "Take a long shot",
];
function tryHabit() {
  const p = profile(),
    x = d.experiments[p.goal],
    cards = deal(),
    existing = cards.find((c) => c.experiment === x.id);
  if (existing) return view(existing);
  const idea = cards.find((c) => c.i === 2),
    peer = cards.find((c) => c.contact);
  const nudge = [
    "Look for an invitation or poster you normally walk straight past.",
    "Read one conversation in a group you rarely visit. What is someone struggling with?",
    "Look at the credits of something you enjoyed. Which role is new to you?",
    "Find a question a friend asked that you couldn’t answer at the time.",
    "Open your calendar. What conversation left you curious this week?",
    "Read the program for a nearby or online event. Look for a topic outside your usual interests.",
    "Review your notes from this week. Which surprise would you like to follow up on?",
  ][age(x.date) % 7];
  const habit = [
    {
      where: "On your next break",
      prep:
        "I nearly missed ___. One way it connects to " + p.goal + " is ___.",
      steps: [
        nudge,
        "Write one unexpected link to your ambition. Use Log a surprise to save it.",
      ],
    },
    {
      where: "Your workspace · latest draft",
      prep:
        "I’m trying to " +
        p.goal +
        ". Here’s the part I’m figuring out. What would you try next?",
      steps: [
        "Pick one detail you can safely share. Crop private details and use your own work.",
        "Show the draft to one trusted peer or post it in a group that welcomes feedback.",
      ],
    },
    {
      where: peer?.where || "Your existing group chat",
      who: peer?.contact,
      url: peer?.url,
      label: peer?.label,
      prep: "I have ten minutes to spare. Is there anything I could review or help you test?",
      steps: [
        "Think of a peer who recently shared a project. Read their latest update.",
        "Offer a small, concrete contribution. Ask before introducing anyone and expect nothing in return.",
      ],
    },
    {
      where: idea?.where || "Your saved opportunities",
      url: idea?.url,
      label: idea?.label,
      prep: "What would I try if I were less worried about a no?",
      steps: [
        "Review today’s wild card. Write one reason you’re holding back.",
        "Check real requirements. If you qualify, prepare one small piece of the application or proposal.",
      ],
    },
  ][habits.indexOf(x.name)];
  add({
    ...habit,
    experiment: x.id,
    min: 5,
    i: 2,
    channel: ["Explore", "Show", "Give", "Apply"][habits.indexOf(x.name)],
    title: x.name,
    why:
      "Day " +
      (age(x.date) + 1) +
      " of your seven-day experiment for “" +
      p.goal +
      "”.",
    formOnly: true,
  });
}
function reflection() {
  const items = d.log.filter((l) => l.surprise && l.goal === profile().goal);
  const attempts = d.log.filter(
    (l) => l.goal === profile().goal && l.experiment,
  );
  return `<section class="panel">${tag("Chance and choice")}<h3>What you made of it</h3><p>${attempts.length} experiment actions · ${attempts.reduce((n, l) => n + l.wins.length, 0)} linked wins</p>${btn("Log a surprise", "notice", "textLink")} ${items
    .slice(0, 3)
    .map(
      (l) =>
        `<div class="practices"><section><div><b>What happened</b><p>${esc(l.surprise)}</p></div></section><section><div><b>What I did</b><p>${esc(l.title)}</p></div></section></div>`,
    )
    .join("")}</section>`;
}

function app() {
  let p = profile(),
    cards = deal(),
    recent = d.log.filter((l) => age(l.date) < 7),
    wins = d.log.flatMap((l) => l.wins.filter((w) => age(w.date) < 7)),
    question =
      domain(p.goal).key === "film"
        ? "What film did you last see in a theater?"
        : [
            "What inspired you today?",
            "Which skill would you love to learn?",
            "What project made you curious?",
          ][(Date.parse(day()) / 86400000) % 3];
  let content = "";
  if (page === "Today")
    content =
      today(cards, p) +
      briefing(p, cards) +
      morning() +
      tiles(cards) +
      '<section id="radar"></section>' +
      (!cards.some((c) => c.daily)
        ? `<div class="panel prompt">${tag("Daily question")}<h3>${question}</h3><p>Turn your answer into a bonus quest.</p>${btn("Answer " + arrow, "answer", "btn small")}</div>`
        : "") +
      (domain(p.goal).key === "work"
        ? btn("Explore live jobs " + arrow, "jobs", "btn small")
        : "") +
      " " +
      btn("Add an opportunity", "add", "btn small") +
      experiments();
  if (page === "Today") {
    const due = d.people.filter((a) => [3, 10, 30].includes(age(a.date)));
    if (due.length)
      content +=
        '<div class="panel">' +
        tag("Connection reminder") +
        due
          .map(
            (a) =>
              "<p>It’s been " +
              age(a.date) +
              " days since you " +
              (a.shared ? "saved " : "met ") +
              esc(a.name) +
              ". Review your notes and any replies.</p>",
          )
          .join("") +
        btn("Review people", "page:People") +
        "</div>";
  }
  if (page === "Events") content = eventPage(p);
  if (page === "Ledger") {
    const yieldByChannel = {};
    for (const l of d.log)
      if (l.wins.length)
        yieldByChannel[l.channel] =
          (yieldByChannel[l.channel] || 0) + l.wins.length;
    const best = Object.entries(yieldByChannel).sort((a, b) => b[1] - a[1])[0];
    content =
      tag("Last 7 days") +
      `<h2>Luck ledger</h2><p>${recent.length} seeds planted · ${wins.length} wins this week</p>${best ? `<p>Most wins to date · ${esc(best[0])} (${best[1]})</p>` : ""}<div class="row">${btn("Something lucky happened", "win", "btn")}${btn("Log an action", "manual", "btn small")}</div>` +
      reflection() +
      (d.log.length
        ? d.log
            .map(
              (l, i) =>
                `<article class="panel" id="seed-${esc(l.id)}"><small>${l.date} · ${esc(l.channel)} · ${esc(l.mood)}</small><h3>${esc(l.title)}</h3><p>${esc(l.goal)}</p>${l.url ? btn("Original link", "logLink:" + i, "textLink") : ""}${l.pin !== undefined && d.pins[l.pin] ? btn(esc(d.pins[l.pin].wish), "seePin:" + l.pin, "textLink") : ""}${d.people.map((a, j) => (a.seed === l.id ? btn("Met " + esc(a.name), "person:" + j, "textLink") : "")).join("")}${l.seed && d.log.some((s) => s.id === l.seed) ? `<p>Started with “${esc(d.log.find((s) => s.id === l.seed).title)}”</p>` : ""}${l.wins.map((w) => "<p>✦ " + w.date + " · " + esc(w.text) + "</p>").join("")}${btn("＋ Log a win", "win:" + i)}</article>`,
            )
            .join("")
        : emptyPage(
            0,
            "Your first seed",
            "Complete a quest to start your ledger. When a reply or an opportunity arrives, link it to the action that helped.",
            "Choose a quest",
            "page:Today",
          ));
  }
  if (page === "Board") content = board();
  if (page === "People")
    content =
      tag("People") +
      "<h2>Your network</h2><p>Follow the lines from left to right to see who introduced you.</p>" +
      btn("＋ Add someone", "person", "btn") +
      btn("Save profile", "import:person", "btn small") +
      btn("Meet a collaborator", "connect", "btn small") +
      network(d.people, esc) +
      d.people
        .map(
          (a, i) =>
            `<div class="panel"><h3>${esc(a.name)}</h3><p>${esc(a.place)} · ${esc(a.note)}</p>${a.seed && d.log.find((l) => l.id === a.seed) ? btn("From " + esc(d.log.find((l) => l.id === a.seed).title), "sourceAction:" + a.seed, "textLink") : ""}<small>${a.shared ? "Saved" : "Met"} ${a.date} · ${[30, 10, 3].find((n) => age(a.date) >= n) ? "Check in on this connection" : "Next review in " + (3 - age(a.date)) + " days"}</small><p>${(a.link ? btn("Open profile", "profile:" + i) + " · " : "") + btn("Update notes", "person:" + i)}</p></div>`,
        )
        .join("");
  return `<header class="top">${brand}<nav>${["Today", "Events", "Ledger", "Board", "People"].map((n, i) => `<button data-act="page:${n}" ${n === page ? 'aria-current="page"' : ""}>${icon(["calendar-days", "ticket", "book-open", "layout-grid", "users"][i])}${n}</button>`).join("")}</nav>${btn(icon("inbox") + "<span>Inbox" + (d.inbox?.length ? " · " + d.inbox.length : "") + "</span>", "inbox", "inboxBtn")}<button aria-label="Settings" data-act="settings">${icon("settings")}</button></header><section class="wrap app">${content}</section>`;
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
let cleanup;
function render() {
  const oldPage = main.querySelector(".app")?.dataset.page;
  cleanup?.();
  cleanup = null;
  if (location.hash === "#onboarding") {
    notice.replaceChildren();
    cleanup = onboard(main, {
      existing: d.profile,
      seed: startGoal,
      data: d,
      date: day(),
      finish,
      cancel: () => {
        startGoal = "";
        location.replace(d.profile ? "#app" : "#home");
      },
    });
    return;
  }

  main.innerHTML = location.hash === "#app" && d.profile ? app() : landing();
  icons();
  tiltCards(main);
  const section = main.querySelector(".app");
  if (section) {
    if (page === "Board")
      for (const pin of main.querySelectorAll("[data-pin]")) {
        pin.ondragstart = (e) =>
          e.dataTransfer.setData("application/x-gyst-pin", pin.dataset.pin);
        pin.ondragover = (e) => e.preventDefault();
        pin.ondrop = (e) => {
          e.preventDefault();
          const id = e.dataTransfer.getData("application/x-gyst-pin");
          if (id !== "") reorder(+id, +pin.dataset.pin);
        };
      }
    section.dataset.page = page;
    if (oldPage !== page) {
      section.classList.add("arrive");
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }
  if (section && ["Events", "Today"].includes(page)) loadRadar(section);
  if (section && !oldPage && d.inbox?.length && !modal.open) inbox();
  const el = main.querySelector(".bloom");
  if (el)
    import("./bloom").then(({ bloom }) => {
      if (el.isConnected) cleanup = bloom(el);
    });
}
function add(x) {
  x.id = uid();
  deal().push(x);
  page = "Today";
  save();
  render();
  const added = main.querySelector(".grid .tile:last-child");
  added?.focus({ preventScroll: true });
  added?.scrollIntoView({
    block: "center",
    behavior: reduced.matches ? "instant" : "smooth",
  });
  feedback("Quest added to today");
}
function log(x) {
  show(
    "How did it go?",
    field("Action", "title", x.title) +
      choices(
        "How did it feel?",
        "mood",
        [
          ["Good", "Good"],
          ["Okay", "Okay"],
          ["Hard", "Hard"],
        ],
        "Good",
      ) +
      choices(
        "Met someone?",
        "met",
        [
          ["No", "No"],
          ["Yes", "Yes"],
        ],
        "No",
      ),
    "Plant a seed",
    (v) => {
      d.log.unshift({
        ...x,
        ...v,
        date: day(),
        goal: profile().goal,
        wins: [],
      });
      save();
      render();
      if (v.met === "Yes") person(undefined, x);
      else {
        const card = main.querySelectorAll(".tile")[deal().indexOf(x)];
        card?.focus({ preventScroll: true });
        celebrate(card);
        feedback("Saved to your ledger", () => {
          if (done(x)?.wins.length) return;
          d.log = d.log.filter((l) => l.id !== x.id);
          save();
          render();
        });
      }
    },
  );
}
function person(i, seed) {
  let a = d.people[i] || {
    place: seed?.original || seed?.where,
    seed: seed?.id,
  };
  show(
    "Your connection",
    field("Name", "name", a.name) +
      field("Where you met", "place", a.place) +
      sourcePicker(d.people, i, esc) +
      field("Role, skill or something to remember", "note", a.note) +
      `<label>Work email · optional<input type="email" name="email" value="${esc(a.email)}"></label>
      <label>Public profile · optional<input type="url" name="link" pattern="https://.+" placeholder="https://" value="${esc(a.link)}"></label>` +
      field(
        a.shared ? "Date saved" : "Date met",
        "date",
        a.date || day(),
        "date",
      ),
    "Save",
    (v) => {
      if (v.via === "self") delete v.via;
      if (a.shared) v.shared = true;
      if (a.seed) v.seed = a.seed;
      if (a.goal) v.goal = a.goal;
      if (a.name) d.people[i] = v;
      else d.people.push(v);
      const fresh = plan(profile(), d, day());
      const list = deal();
      fresh.forEach((x, j) => {
        const prev = list[j];
        if (
          !done(prev) &&
          !prev.checked?.length &&
          !prev.openedMail &&
          (prev.personal || prev.contact) &&
          (x.contact || prev.contact)
        )
          list[j] = { ...x, id: prev.id };
      });
      feedback(a.name ? "Connection updated" : "Added to your network");
      save();
      render();
    },
  );
}
const openUrl = (url) =>
  !/^https:\/\//i.test(url)
    ? undefined
    : Capacitor.isNativePlatform()
      ? Browser.open({ url })
      : window.open(url, "_blank", "noopener");
function openFromCard(card, x, sample) {
  const rect = card.getBoundingClientRect();
  view(x, sample);
  if (reduced.matches) return;
  const target = modal.getBoundingClientRect();
  const dx = rect.left + rect.width / 2 - (target.left + target.width / 2);
  const dy = rect.top + rect.height / 2 - (target.top + target.height / 2);
  modal.animate(
    [
      {
        opacity: 0.35,
        transform: `translate(${dx * 0.45}px,${dy * 0.45}px) scale(.74)`,
      },
      { opacity: 1, transform: "none" },
    ],
    { duration: 400, easing: "cubic-bezier(.16,.92,.26,1)" },
  );
}
function view(x, sample = false) {
  current = x;
  const list = sample ? sampleDeals[example] : deal();
  const saved = !sample && done(x);
  const index = list.indexOf(x);
  const browsing = index < 0;
  const canWrite = ["Give", "Ask", "Follow through"].includes(x.channel);
  if (!sample && !browsing && !x.opened) {
    x.opened = true;
    save();
  }
  const primary = x.official
    ? "visit"
    : x.email
      ? "email"
      : x.url
        ? "visit"
        : canWrite && !x.formOnly
          ? "email"
          : "calendar";
  const labels = {
    email: "Review email",
    visit: esc(x.label || "Open opportunity"),
    calendar: x.dates ? "Save calendar hold" : "Schedule time",
  };
  const action = (k) =>
    btn(
      labels[k] + (k === "email" ? "" : " " + icon("arrow-up-right")),
      k,
      k === primary ? "btn doIt" : "btn small",
    );
  const detail = `${sample ? '<small class="sampleNote">Sample deal · Personal connections are examples.</small>' : ""}<div class="questInfo">${[
    ["Who", x.who],
    ["Role", x.role],
    ["Format", x.event ? modeLabel(x) : null],
    ["Where", x.where],
    ["When", x.when],
    ["Email", x.email],
    ["Source", x.url ? new URL(x.url).hostname : null],
    ["Place", x.address !== x.where ? x.address : null],
  ]
    .filter(([, v]) => v)
    .map(([k, v]) => `<div><b>${k}</b><span>${esc(v)}</span></div>`)
    .join("")}</div>
 <div class="row questLinks">${x.source ? "<small>" + esc(x.source) + "</small>" : ""}${x.official ? btn(esc(x.officialLabel || "Organizer") + " " + icon("arrow-up-right"), "official") : ""}${x.reference ? btn(esc(x.referenceLabel) + " " + icon("arrow-up-right"), "reference") : ""}${x.address ? btn("Directions " + icon("arrow-up-right"), "map") : ""}</div>
 ${!saved && (!sample || primary === "visit") ? action(primary) : ""}
 ${x.steps?.length ? `<div class="stepHead">${tag("Your steps")}<small aria-live="polite"></small></div><div class="questSteps">${x.steps.map((step, n) => `<label><input type="checkbox" data-step="${n}" ${x.checked?.includes(n) ? "checked" : ""} ${saved ? "disabled" : ""}><span>${esc(step)}</span></label>`).join("")}</div>` : ""}`;

  show(
    x.title,
    `<div class="cover c${x.i}">${artwork(x.i)}<span>${types[x.i]} · ${x.min || minutes[x.i]} min</span></div>
${detail}
<section class="prep"><div class="row">${tag(canWrite ? "Your draft" : x.channel === "Show up" ? "What to ask" : "Ready to use")}${btn(icon("copy") + " Copy", "copy", "copy")}</div><p>${esc(x.prep)}</p></section>
<p><b>Why you</b> · ${esc(x.why)}</p>
${!sample && !browsing && !saved && x.channel !== "Vision" && pinOrder().length ? btn(x.pin === undefined ? "Link to your board" : "Linked to " + esc(d.pins[x.pin]?.wish), "linkPin", "textLink") : ""}
<div class="row actions">${browsing ? action("calendar") + btn("Add to today", "take", "btn") : sample ? btn("Get my own deal", "fromSample", primary === "visit" ? "btn" : "btn doIt") : saved ? btn("Log a win", "win:" + d.log.indexOf(saved), "btn") : (x.email && primary !== "email" ? action("email") : "") + (x.url && primary !== "visit" ? action("visit") : "") + (primary !== "calendar" ? action("calendar") : "") + btn("Copy plan", "copyPlan", "btn small") + (x.personal && !x.contact ? btn("Add a contact", "person", "btn small") : "") + (index < 3 && !x.checked?.length && !x.openedMail && d.lightDay !== day() ? btn("Swap quest", "swap", "btn small") : "") + btn("Mark done ✓", "done", "btn")}</div>
<div class="move">${btn(icon("chevron-left") + " Previous", "turn:-1")}<small>${index + 1} of ${list.length}</small>${btn("Next " + arrow, "turn:1")}</div>`,
  );
  modal.classList.add("preview");
  const boxes = [...modal.querySelectorAll("[data-step]")];
  const update = () => {
    if (boxes.length)
      modal.querySelector(".stepHead small").textContent =
        boxes.filter((b) => b.checked).length + " / " + boxes.length;
  };
  update();
  for (const b of boxes)
    b.onchange = () => {
      x.checked = boxes
        .filter((b) => b.checked)
        .map((b) => Number(b.dataset.step));
      update();
      if (!sample && !browsing) save();
    };

  modal.querySelector("h3").before(modal.querySelector(".cover"));
  if (browsing) {
    modal.querySelector(".move").remove();
    const local = deal().findIndex((a) => a.url === x.url);
    if (local >= 0) {
      const b = modal.querySelector('[data-act="take"]');
      b.dataset.act = "quest:" + local;
      b.textContent = "View quest";
    }
    return;
  }
  let swipe;
  const cover = modal.querySelector(".cover");
  cover.onpointerdown = (e) => {
    cover.setPointerCapture(e.pointerId);
    swipe = e.clientX;
  };
  cover.onpointermove = (e) => {
    if (swipe !== undefined && !reduced.matches)
      cover.querySelector(".sculpture").style.translate =
        (e.clientX - swipe) * 0.45 + "px 0";
  };
  cover.onlostpointercapture = () => {
    swipe = undefined;
    cover.querySelector(".sculpture").style.translate = "";
  };
  cover.onpointerup = (e) => {
    const dx = e.clientX - swipe;
    if (Math.abs(dx) > 50)
      modal
        .querySelector(
          dx < 0 ? ".move button:last-child" : ".move button:first-child",
        )
        .click();
  };
  modal.onkeydown = (e) => {
    if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
      e.preventDefault();
      modal
        .querySelector(
          e.key === "ArrowRight"
            ? ".move button:last-child"
            : ".move button:first-child",
        )
        .click();
    }
  };
}
function download(name, data) {
  if (Capacitor.isNativePlatform())
    return Share.share({ title: name, text: data });
  let a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
let rawEvents = [],
  rawJobs = [],
  fetchTime = 0;
async function loadRadar(section) {
  const p = profile(),
    key = domain(p.goal).key,
    stamp = stampFor(p);
  if (stamp !== feedKey || Date.now() - fetchTime > 1800000) {
    if (stamp !== feedKey) {
      allEvents = [];
      upcoming = [];
    }
    const [list, roles] = await Promise.all([
      service("/api/events").catch(() => []),
      key === "work" ? service("/api/jobs").catch(() => []) : [],
    ]);
    if (
      !section.isConnected ||
      day() !== shownDay ||
      stamp !== stampFor(profile())
    )
      return;
    rawEvents = Array.isArray(list) ? list : [];
    rawJobs = Array.isArray(roles) ? roles : [];
    feedKey = stamp;
    fetchTime = rawEvents.length ? Date.now() : 0;
  }
  const pool = [...(d.events || []), ...rawEvents];
  allEvents = matches(key, p, d, day(), pool);
  upcoming = opportunities(key, p, d, day(), pool, rawJobs).filter(
    (x) => !d.skips?.some((s) => s.url === x.url && s.date === day()),
  );
  const cards = deal(),
    stretch = cards[1],
    best = upcoming[0];
  if (
    page === "Today" &&
    d.lightDay !== day() &&
    !modal.open &&
    best &&
    !done(stretch) &&
    !stretch.checked?.length &&
    !stretch.opened &&
    !stretch.source &&
    !stretch.swapped &&
    (stretch.matchJob ||
      (best.rank >= 5 && ["Show up", "Explore"].includes(stretch.channel)))
  ) {
    cards[1] = { ...best, id: stretch.id, min: stretch.min, version: 2 };
    save();
    render();
    return;
  }
  paintRadar(section);
}
function paintRadar(section) {
  const full = page === "Events",
    p = profile(),
    cards = deal();
  let items = full
    ? allEvents.filter((x) => format === "all" || x.mode === format)
    : upcoming;
  const header = full
    ? ""
    : `<div class="eventHeading"><div>${tag("Opportunity radar")}<h3>${esc(p.goal)}</h3></div>${btn("See all events " + arrow, "page:Events", "textLink")}</div>${scope(p)}`;
  const tip =
    p.travel === "online" && format === "local"
      ? "Your preferences are set to virtual only."
      : !origin(p) && p.travel !== "online"
        ? "Set your city or use your location for in-person matches."
        : "Try a wider distance, another format or a different focus.";

  const search = btn(
    "Search event listings " + icon("arrow-up-right"),
    "discover",
    "textLink",
  );
  const title = rawEvents.length
    ? "No matching " +
      (format === "virtual"
        ? "virtual "
        : format === "local"
          ? "in-person "
          : "") +
      "events yet"
    : "Live events unavailable";
  const body = items.length
    ? `<div class="lineup">${items
        .slice(0, full ? limit : 3)
        .map((e, j) => {
          const idx = (full ? allEvents : upcoming).indexOf(e),
            n = cards.findIndex((c) => c.url === e.url),
            idxKey = (full ? "event" : "lead") + ":" + idx;
          const month = e.day
            ? new Date(e.day + "T12:00:00").toLocaleString("en-US", {
                month: "short",
              })
            : "";
          return `<article class="listing"><div class="dateBlock c${e.mode === "virtual" ? 2 : e.event ? 0 : 1}">${month ? `<b>${month}</b><strong>${e.day.slice(8)}</strong>` : icon("link-2")}</div><div class="listingBody"><small>${esc(modeLabel(e))} · ${esc(e.source)}</small><h3>${esc(e.original || e.title)}</h3><p>${esc(e.when)}${e.address ? " · " + esc(e.address) : ""}</p><p>${esc(e.who)}</p><div class="row">${btn("Details " + icon("arrow-up-right"), idxKey, "textLink")}${n >= 0 ? btn("View quest", "quest:" + n, "btn small") : btn("Add to today", full ? "saveEvent:" + idx : "extra:" + idx, "btn small")}</div></div></article>`;
        })
        .join("")}</div>`
    : `<div class="eventEmpty"><b>${title}</b><p>${tip}</p>${btn("Event preferences", "travel", "textLink")} ${search}</div>`;
  section.querySelector("#radar").innerHTML =
    header +
    body +
    (full && items.length > limit
      ? btn("Show more events", "more", "textLink")
      : "");
  icons();
}
async function radar() {
  show("Remote jobs", "<p>Loading jobs from Remotive…</p>");
  try {
    if (!jobs.length) {
      const cache = await service("/api/jobs").catch(() => []);
      let res = cache?.length
        ? { json: () => ({ jobs: cache }) }
        : await fetch("https://remotive.com/api/remote-jobs");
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
function receive(text, id = uid()) {
  if (!text?.trim()) return false;
  const queue = (d.inbox ??= []);
  if (!queue.some((o) => o.id === id))
    queue.push({ id, text: text.slice(0, 4000) });
  if (!save()) return false;
  const access = main.querySelector(".inboxBtn");
  if (access) access.lastElementChild.textContent = "Inbox · " + queue.length;
  if (!modal.open && access) inbox();
  return true;
}
function inbox() {
  show(
    "Inbox",
    "<p>Share links or text to GYST from another app, or paste a link here. Choose where each item belongs.</p>" +
      btn("Paste a link", "import", "btn small") +
      (d.inbox || [])
        .map(
          (o, i) =>
            `<div class="queued"><p>${esc(o.text)}</p><div class="row">${btn("Review", "review:" + i, "btn small")}${btn("Discard", "discard:" + i)}</div></div>`,
        )
        .join(""),
  );
}
function importItem(kind, entry) {
  const p = profile();
  shareForm({
    show,
    esc,
    p,
    kind,
    text: entry?.text,
    saveItem: (v) => {
      const u = v.url ? new URL(v.url) : null;
      if (entry) d.inbox = d.inbox.filter((a) => a.id !== entry.id);
      if (v.kind === "person") {
        const existing = d.people.find((a) => a.link === u.href);
        if (!existing)
          d.people.push({
            shared: true,
            name: v.title,
            place: v.place,
            note: v.note,
            link: u.href,
            date: day(),
            goal: p.goal,
          });
        const first = deal()[0],
          fresh = plan(p, d, day())[0];
        if (
          !done(first) &&
          !first.checked?.length &&
          !first.openedMail &&
          first.personal &&
          fresh.contact
        )
          Object.assign(first, fresh);
        page = "People";
      } else if (v.kind === "event") {
        const start = Date.parse(v.start),
          stamp = (t) =>
            new Date(t).toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
        d.events = [
          {
            shared: true,
            goal: p.goal,
            source: "Saved by you",
            url: u.href,
            title: v.title,
            who: v.who,
            day: v.start.slice(0, 10),
            dates: stamp(start) + "/" + stamp(start + Number(v.length) * 60000),
            start,
            where: v.where || "Virtual",
            mode: v.mode,
            miles: Number(v.miles),
            distanceFrom: JSON.stringify([p.city, p.origin]),
          },
          ...(d.events || []).filter(
            (a) => a.url !== u.href || a.goal !== p.goal,
          ),
        ];
        format = "all";
        page = "Events";
      } else if (v.kind === "pin") {
        d.pins.push({
          goal: p.goal,
          wish: v.title,
          url: u?.href,
          plan: v.plan,
          outcome: v.outcome,
          obstacle: v.obstacle,
          date: day(),
        });
        page = "Board";
      } else {
        const existing = deal().find((a) => a.url === u.href);
        if (existing) {
          save();
          view(existing);
          return;
        }
        return add({
          ...q(
            1,
            v.title,
            "Saved for “" + p.goal + "”.",
            v.prep,
            "Apply",
            u.href,
          ),
          who: v.who || u.hostname,
          where: u.hostname,
          source: "Shared link",
          label: "Open opportunity",
          steps: [
            "Check the opportunity on " +
              u.hostname +
              ". Confirm the organizer, deadline and eligibility.",
            v.prep,
            "Keep a copy of your response and log what happens next.",
          ],
        });
      }
      save();
      render();
      feedback(
        v.kind === "event" &&
          v.mode === "local" &&
          (p.travel === "online" || +v.miles > radius(p))
          ? "Saved outside your current travel limit. Adjust preferences to see it."
          : "Saved to " + page,
      );
    },
  });
}

document.onclick = async (e) => {
  let action = e.target.closest("[data-act]")?.dataset.act;
  if (!action) return;
  e.preventDefault();
  if (
    ![
      "copy",
      "visit",
      "calendar",
      "official",
      "reference",
      "map",
      "copyPlan",
    ].includes(action)
  ) {
    stopSpeech?.();
    modal.close();
  }
  let [k, i] = action.split(":"),
    p = profile(),
    x = current;
  switch (k) {
    case "advisor":
      advisor({ data: d, cards: deal(), show, esc, btn, checkin, add, view });
      break;
    case "checkin":
      checkin();
      break;
    case "restore":
      delete d.lightDay;
      save();
      render();
      feedback("Usual pace restored");
      break;
    case "connect":
      community({
        show,
        btn,
        esc,
        feedback,
        person: d.profile,
        savePerson: (a) => {
          d.people.push({ ...a, date: day() });
          save();
          render();
        },
      });
      break;
    case "step":
      step = Number(i);
      document
        .querySelectorAll(".steps button")
        .forEach((b, n) => b.setAttribute("aria-pressed", n === step));
      document.querySelector("#story").innerHTML = story();
      icons();
      if (!e.target.closest(".steps"))
        document
          .querySelector(".steps [aria-pressed=true]")
          .focus({ preventScroll: true });
      break;
    case "demo":
      location.hash = "quests";
      break;
    case "example":
      example = Number(i);
      document
        .querySelectorAll(".switcher button")
        .forEach((b, n) => b.setAttribute("aria-pressed", n === example));
      document.querySelector("#sampleCards").innerHTML = tiles(
        sampleDeals[example],
        true,
      );
      document.querySelector("#story").innerHTML = story();
      icons();
      tiltCards(main);
      break;
    case "turn": {
      const sample = sampleDeals[example].includes(x),
        list = sample ? sampleDeals[example] : deal();
      view(
        list[(list.indexOf(x) + Number(i) + list.length) % list.length],
        sample,
      );
      modal.classList.add("paging");
      if (!reduced.matches) {
        for (const block of modal.querySelectorAll(".cover,h3,.prep,form>p")) {
          block.animate(
            [
              { opacity: 0.35, translate: Number(i) * 36 + "px 0" },
              { opacity: 1, translate: "0 0" },
            ],
            { duration: 320, easing: "cubic-bezier(.18,.85,.24,1)" },
          );
        }
      }
      modal
        .querySelector(
          i === "1" ? ".move button:last-child" : ".move button:first-child",
        )
        .focus({ preventScroll: true });
      break;
    }
    case "copyPlan":
    case "copy": {
      const button = e.target.closest("button");
      try {
        await navigator.clipboard.writeText(
          k === "copyPlan" ? instructions(x) : x.prep,
        );
        button.textContent = "Copied ✓";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(
          modal.querySelector(k === "copyPlan" ? "form" : ".prep p"),
        );
        getSelection().removeAllRanges();
        getSelection().addRange(range);
        button.textContent = "Text selected";
      }
      break;
    }

    case "fromSample":
      if (!d.profile) return setup(examples[example][0]);
      location.hash = "app";
      break;
    case "start":
      if (!d.profile) return setup();
      location.hash = "app";
      scrollTo(0, 0);
      break;
    case "page":
      if (page !== i) {
        page = i;
        render();
        main
          .querySelector("[aria-current=page]")
          .focus({ preventScroll: true });
      } else window.scrollTo(0, 0);
      break;
    case "sample":
      openFromCard(e.target.closest(".tile"), sampleDeals[example][i], true);
      break;
    case "quest":
      if (e.target.closest(".tile"))
        openFromCard(e.target.closest(".tile"), deal()[i], false);
      else view(deal()[i]);
      break;
    case "swap": {
      const cards = deal(),
        slot = cards.indexOf(x);
      if (slot < 0 || slot > 2 || done(x)) break;
      const today = day();
      const skips = (d.skips || []).filter(
        (s) => Date.parse(today) - Date.parse(s.date) < 7 * 86400000,
      );
      skips.push({
        date: today,
        goal: p.goal,
        base: x.base || x.title,
        url: x.url,
      });
      const next = plan(p, { ...d, skips }, today)[slot];
      const extra =
        slot === 1 &&
        feedKey === stampFor(p) &&
        upcoming.find(
          (item) =>
            !skips.some((s) => s.url === item.url) &&
            !cards.some((c) => c.url === item.url) &&
            !d.log.some((l) => l.url === item.url),
        );
      const alternative = extra || next;
      if (
        alternative.title === x.title ||
        skips.some(
          (s) =>
            s.date === today &&
            s.goal === p.goal &&
            s.base === (alternative.base || alternative.title),
        )
      ) {
        feedback(
          "No other match for this card today. You can add your own opportunity.",
        );
        break;
      }
      d.skips = skips;
      cards[slot] = {
        ...alternative,
        min: x.min,
        id: uid(),
        version: 2,
        swapped: true,
      };
      save();
      render();
      view(cards[slot]);
      break;
    }
    case "sourceAction": {
      page = "Ledger";
      render();
      document.getElementById("seed-" + i)?.scrollIntoView({ block: "center" });
      break;
    }
    case "seePin": {
      const a = d.pins[i];
      if (pinOrder().includes(+i)) {
        page = "Board";
        render();
        main
          .querySelector('[data-pin="' + i + '"]')
          ?.scrollIntoView({ block: "center" });
      } else
        show(
          a.wish,
          "<p>" +
            esc(a.goal) +
            "</p><p>" +
            esc(a.outcome) +
            "</p><b>If " +
            esc(a.obstacle) +
            "…</b><p>" +
            esc(a.plan) +
            "</p>",
        );
      break;
    }
    case "linkPin": {
      show(
        "Link to your board",
        '<label>Choose a dream<select name="pin"><option value="">No pin</option>' +
          pinOrder()
            .map(
              (n) =>
                '<option value="' +
                n +
                '" ' +
                (x.pin === n ? "selected" : "") +
                ">" +
                esc(d.pins[n].wish) +
                "</option>",
            )
            .join("") +
          "</select></label><p>When you finish this quest, its wins will appear on this pin.</p>",
        "Save link",
        (v) => {
          if (v.pin === "") delete x.pin;
          else x.pin = Number(v.pin);
          save();
          render();
          view(x);
        },
      );
      break;
    }
    case "done":
      log(x);
      break;
    case "manual":
      log({ id: uid(), channel: "Personal" });
      break;
    case "official":
      openUrl(x.official);
      break;
    case "reference":
      openUrl(x.reference);
      break;
    case "map":
      openUrl(maps(x.address));
      break;
    case "visit":
      openUrl(x.url);
      break;
    case "calendar": {
      const format = (t) =>
        new Date(t).toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
      let t = Date.now() + 3600000;
      openUrl(
        "https://calendar.google.com/calendar/render?" +
          new URLSearchParams({
            action: "TEMPLATE",
            text: x.title,
            details: instructions(x),
            ...(x.address ? { location: x.address } : {}),
            ...(x.zone ? { ctz: x.zone } : {}),
            dates:
              x.dates || format(t) + "/" + format(t + (x.min || 15) * 60000),
          }),
      );
      break;
    }
    case "email":
      show(
        "Review your note",
        "<p>Use a public work address or someone you know. Only you can send this message.</p>" +
          field("To", "to", x.email || "", "email") +
          field(
            "Message",
            "body",
            (/^Hi[ ,]/.test(x.prep) ? x.prep : "Hi,\n\n" + x.prep) +
              "\n\nThanks,\n" +
              (p.name || "[Your name]"),
            "area",
          ),
        "Open mail app",
        (v) => {
          if (/\[your name\]/i.test(v.body)) {
            alert("Add your name to the draft before sending.");
            return;
          }
          let addr = v.to.trim().toLowerCase();
          if (
            d.sent.some((a) => a.addr === addr) ||
            d.sent.filter((a) => a.date === day()).length >= 3
          )
            return alert(
              "Limit reached. One draft per address and three per day.",
            );
          d.sent.push({ addr, date: day() });
          x.openedMail = true;
          save();
          location.href =
            "mailto:" +
            encodeURIComponent(addr) +
            "?subject=" +
            encodeURIComponent(x.title) +
            "&body=" +
            encodeURIComponent(v.body);
        },
      );
      break;
    case "answer": {
      const film = domain(p.goal).key === "film";
      const question = main.querySelector(".prompt h3").textContent;
      show(
        "Daily question",
        "<p>" +
          esc(question) +
          "</p>" +
          field(film ? "Film title" : "Your answer", "answer") +
          (film
            ? select("What stayed with you?", "craft", [
                "Cinematography",
                "Editing",
                "Sound",
                "Writing",
                "Performance",
                "I’d change something",
              ]) +
              '<label>One moment · optional<input name="moment" placeholder="The cut from the beach to the boat"></label><details><summary>Know who made it? Add the credit</summary><label>Credited name<input name="credit"></label><label>Official work contact page<input name="public" type="url" pattern="https://.+" placeholder="https://"></label></details>'
            : ""),
        "Create quest",
        (v) => {
          const base = {
            i: 0,
            min: 5,
            daily: true,
            answer: v.answer,
            question,
            title: "Explore " + v.answer,
            channel: "Explore",
            why: "From your answer about “" + p.goal + "”.",
          };
          if (!film)
            return add({
              ...base,
              where: "Notes · " + p.focus,
              steps: [
                "Name one detail about “" +
                  v.answer +
                  "” that caught your attention.",
                "Try a two-minute version of that detail in your next step for “" +
                  p.focus +
                  "”.",
                "Write a sentence about what changed and save the result.",
              ],
              prep:
                "I tried ___ after noticing " +
                v.answer +
                ". Next time I’ll change ___.",
            });
          const craft = v.craft,
            detail = v.moment.trim();
          if (craft.startsWith("I’d"))
            return add({
              ...base,
              where: "Director’s notebook · " + v.answer,
              steps: [
                "Describe the moment you would change.",
                "Sketch a replacement shot with a different framing or rhythm.",
                "Compare the two endings and write which emotion changed.",
              ],
              prep:
                "I’d change " +
                (detail || "the scene") +
                " by ___. I want the viewer to feel ___.",
            });
          const moves = {
            Cinematography: [
              "director of photography",
              "Film one object from both sides of a window. Compare the shadows.",
            ],
            Editing: [
              "editor",
              "Cut a reaction one beat earlier. Play both edits without sound.",
            ],
            Sound: [
              "sound designer",
              "Record ten seconds of room tone. Play it under a silent shot.",
            ],
            Writing: [
              "writer",
              "Rewrite a line as an action and read the scene again.",
            ],
            Performance: [
              "actor",
              "Film two takes with opposite intentions using the same line.",
            ],
          };
          const [role, exercise] = moves[craft];
          const known = /^(the )?neighbors[’']? window$/i.test(v.answer.trim());
          const credit =
            v.credit.trim() ||
            (known
              ? {
                  Cinematography: "Wolfgang Held",
                  Writing: "Marshall Curry",
                  Editing: "Marshall Curry",
                  Performance: "Maria Dizzia",
                }[craft] || ""
              : "");
          const contact =
            v.public ||
            (known && credit === "Marshall Curry"
              ? "https://marshallcurry.com/contact"
              : "");
          const ready = credit && contact && detail;
          add({
            ...base,
            craft,
            who: credit || "Credited " + role,
            where: ready
              ? "Public work contact · " + new URL(contact).hostname
              : "End credits · " + v.answer,
            channel: ready ? "Ask" : "Explore",
            formOnly: true,
            reference:
              "https://www.theneighborswindow.com/" + (known ? "castcrew" : ""),
            referenceLabel: known
              ? "Verify credits"
              : "Next short · The Neighbors’ Window",
            url: ready
              ? contact
              : known
                ? "https://www.theneighborswindow.com/castcrew"
                : "https://www.imdb.com/find/?s=tt&q=" +
                  encodeURIComponent(v.answer),
            label: ready ? "Open contact page" : "Check credits",
            steps: ready
              ? [
                  "Check the " +
                    role +
                    " credit in the film and confirm the work page belongs to them.",
                  "Review the note below. Sign with your real name and use the official channel only once.",
                ]
              : [
                  "Check the " +
                    role +
                    " credit for “" +
                    v.answer +
                    "”. Save the name with the moment you noticed.",
                  exercise,
                  "Compare your version with " +
                    (known
                      ? "the short’s opening"
                      : "the opening of The Neighbors’ Window") +
                    ". Save one difference.",
                ],
            prep: ready
              ? "Hi " +
                credit +
                ",\nI noticed " +
                detail +
                " in " +
                v.answer +
                ".\nWhat guided that choice in the " +
                craft.toLowerCase() +
                "?\nThanks, " +
                (p.name || "[your name]")
              : craft +
                " study · " +
                v.answer +
                " / " +
                (detail || "scene and timestamp") +
                " / choice / effect / my version",
          });
        },
      );
      break;
    }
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
          d.log[parseInt(v.seed) - 1].wins.push({ date: day(), text: v.text });
          save();
          page = "Ledger";
          render();
          feedback("Win linked to your action");
        },
      );
      break;
    case "samplePerson":
      samplePerson(i, show);
      break;
    case "profile":
      openUrl(d.people[i].link);
      break;
    case "person":
      person(i);
      break;
    case "notice":
      show(
        "What surprised you?",
        field("What happened outside your control?", "surprise") +
          field("How did you respond?", "title") +
          '<label>One next step · optional<input name="next"></label>',
        "Save to ledger",
        (v) => {
          const seed = uid();
          d.log.unshift({
            ...v,
            id: seed,
            date: day(),
            goal: p.goal,
            channel: "Notice",
            mood: "Reflection",
            wins: [],
          });
          if (v.next)
            return add({
              seed,
              title: v.next,
              where: "Your reflection · " + day(),
              prep: v.next,
              channel: "Explore",
              i: 0,
              why: v.surprise,
              steps: [
                "Revisit what happened. " + v.surprise,
                v.next,
                "Save what follows with the original action.",
              ],
            });
          page = "Ledger";
          save();
          render();
          feedback("Reflection saved");
        },
      );
      break;
    case "habit":
      show(
        "Try a seven-day experiment",
        select("Choose a practice", "habit", habits, habits[0]) +
          "<p>One optional action per day. Your ledger keeps past attempts.</p>",
        "Start experiment",
        (v) => {
          d.experiments = {
            ...d.experiments,
            [p.goal]: { id: uid(), date: day(), name: v.habit },
          };
          save();
          tryHabit();
        },
      );
      break;
    case "tryHabit":
      tryHabit();
      break;
    case "earlier":
    case "later": {
      const order = pinOrder();
      reorder(+i, order[order.indexOf(+i) + (k === "later" ? 1 : -1)]);
      break;
    }
    case "flip": {
      const face = e.target.closest("button");
      for (const item of face.children) item.hidden = !item.hidden;
      face.classList.toggle("flipped");
      face.setAttribute("aria-expanded", face.classList.contains("flipped"));
      break;
    }
    case "pinLink":
      openUrl(d.pins[i].url);
      break;
    case "editPin":
    case "filmPin":
    case "pin": {
      const defaults = k === "filmPin" ? starter(p) : [],
        prev = k === "editPin" ? d.pins[i] : {};
      show(
        "Pin a dream",
        field("Wish", "wish", prev.wish || defaults[0]) +
          field("Best outcome", "outcome", prev.outcome || defaults[1]) +
          field(
            "If this obstacle comes up…",
            "obstacle",
            prev.obstacle || defaults[2],
          ) +
          field("Then I will…", "plan", prev.plan || defaults[3]) +
          `<label>Present-tense line · optional<input name="line" value="${esc(prev.line)}" placeholder="What does it feel like to be there?"></label><label>Inspiration link · optional<input type="url" pattern="https://.+" name="url" value="${esc(prev.url)}"></label>` +
          '<label>Optional photo<input type="file" name="photo" accept="image/*"></label>',
        "Pin it",
        async (v) => {
          let file = v.photo;
          v.photo = prev.photo || "";
          if (file.size)
            try {
              let img = await createImageBitmap(file),
                canvas = document.createElement("canvas");
              canvas.width = 600;
              canvas.height = Math.min(800, (600 * img.height) / img.width);
              canvas.getContext("2d").drawImage(img, 0, 0, 600, canvas.height);
              v.photo = canvas.toDataURL("image/jpeg", 0.75);
            } catch {
              alert("Photo unavailable. Saving text only.");
            }
          if (k === "editPin") Object.assign(prev, v);
          else d.pins.push({ ...v, goal: p.goal, date: day() });
          save();
          render();
        },
      );
      break;
    }
    case "use": {
      let a = d.pins[i];
      add({
        ...q(1, a.wish, a.outcome, a.plan, "Vision"),
        where: "Vision board · " + a.wish,
        steps: [
          "Picture the outcome. " + a.outcome,
          "Watch for this obstacle. " + a.obstacle,
          "If it happens, " + a.plan,
        ],
        pin: +i,
        url: a.url,
        label: "Open inspiration",
      });
      break;
    }
    case "inbox":
      inbox();
      break;
    case "import":
      importItem(i);
      break;
    case "review":
      importItem(null, d.inbox[i]);
      break;
    case "discard":
      d.inbox.splice(+i, 1);
      save();
      render();
      inbox();
      break;
    case "travel":
      travel();
      break;
    case "filter":
      format = i;
      limit = 12;
      document
        .querySelectorAll(".eventFilter button")
        .forEach((b) =>
          b.setAttribute("aria-pressed", b.dataset.act === action),
        );
      paintRadar(main);
      break;
    case "more":
      limit += 12;
      paintRadar(main);
      break;
    case "refresh":
      feedKey = undefined;
      render();
      break;
    case "event":
      view(allEvents[i]);
      break;
    case "lead":
      view(upcoming[i]);
      break;
    case "saveEvent":
      add({ ...allEvents[i] });
      break;
    case "take":
      add({ ...x });
      break;
    case "discover": {
      const kind =
        format === "virtual" || p.travel === "online"
          ? "online virtual"
          : format === "local"
            ? p.city || "near me"
            : (p.city || "") + " OR online";
      const subject =
        domain(p.goal).key === "film" ? "filmmaking screenings" : p.goal;
      openUrl(
        "https://www.google.com/search?q=" +
          encodeURIComponent(subject + " " + kind + " workshops events"),
      );
      break;
    }
    case "extra":
      add({ ...upcoming[i] });
      break;
    case "jobs":
      radar();
      break;
    case "job": {
      add(jobQuest(jobs[i]));
      break;
    }
    case "add":
      importItem("opportunity");
      break;
    case "logLink":
      openUrl(d.log[i].url);
      break;
    case "settings":
      show(
        "Settings",
        "<p>" +
          esc([p.name, p.city].filter(Boolean).join(" · ") || p.goal) +
          '</p><p>Plans and logs stay on this device. The optional matching directory stores your skills and profile link separately. Change your focus without losing your ledger.</p><div class="row">' +
          btn("Event preferences", "travel", "btn small") +
          btn("Replay onboarding", "edit", "btn small") +
          btn("Check in", "checkin") +
          btn("Export data", "export") +
          btn("Delete all data", "delete") +
          "</div>",
      );
      break;
    case "edit":
      setup();
      break;
    case "export":
      download("GYST.json", JSON.stringify(d, null, 2));
      break;
    case "delete":
      if (confirm("Permanently delete all GYST data on this device?")) {
        if (!(await leaveCommunity())) {
          feedback("Couldn’t remove community profile. Please retry online.");
          return;
        }
        feedKey = undefined;
        upcoming = [];
        sessionStorage.removeItem("cloverSpeech");
        localStorage.removeItem("gyst");
        d = empty();
        location.hash = "home";
      }
      break;
  }
};
onhashchange = () => {
  stopSpeech?.();
  modal.close();
  if (
    ["#app", "#onboarding"].includes(location.hash) ||
    !main.querySelector(".intro")
  )
    render();
  if (location.hash !== "#app") notice.replaceChildren();
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
  if (["#home", "#app"].includes(location.hash)) scrollTo(0, 0);
};
const launchURL = new URL(location.href);
if (launchURL.hash.startsWith("#receive=")) {
  const payload = launchURL.hash.slice(9);
  launchURL.hash = d.profile ? "app" : "onboarding";
  history.replaceState(null, "", launchURL);
  try {
    receive(decodeURIComponent(payload));
  } catch {}
}
if (launchURL.searchParams.get("events") === "1") {
  launchURL.searchParams.delete("events");
  page = "Events";
  pendingEvents = !d.profile;
  launchURL.hash = d.profile ? "app" : "onboarding";
  history.replaceState(null, "", launchURL);
}
const sampleOrder = launchURL.searchParams.get("quest");
if (["easy", "stretch", "wild"].includes(sampleOrder)) {
  launchURL.searchParams.delete("quest");
  launchURL.hash = "quests";
  history.replaceState(null, "", launchURL);
} else if (launchURL.searchParams.get("onboarding") === "1") {
  launchURL.searchParams.delete("onboarding");
  launchURL.hash = "onboarding";
  history.replaceState(null, "", launchURL);
}
if (Capacitor.isNativePlatform() && d.profile && !location.hash)
  location.hash = "app";
render();

if (
  location.hash === "#quests" &&
  sampleOrder &&
  ["easy", "stretch", "wild"].includes(sampleOrder)
) {
  document.getElementById("quests")?.scrollIntoView({ behavior: "instant" });
  view(sampleDeals[0][["easy", "stretch", "wild"].indexOf(sampleOrder)], true);
}

listenForShares(receive);
