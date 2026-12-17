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
    "A useful reply might arrive weeks later. Your luck ledger links the result to the action you took. GYST uses the wins and check-ins you record to prioritize similar quests. A pattern is a clue, not proof of cause.",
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
     "Your personal plan and ledger are stored on this device. Export or delete them in Settings. Voice input may use your browser’s speech service. If enabled, AI advice shares only the fields listed before you opt in. Joining the optional directory stores a skill pair and profile link on the server for up to 30 days. Leave before clearing browser storage to remove it early. The server checks Remotive and the University of Michigan events feed periodically.",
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
  feedKey;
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
let startGoal = "";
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
    ["stage", "focus", "comfort", "city", "time", "travel"].every(
      (k) => String(match.p[k]) === String(p[k]),
    );
  if (same && match.cards) d.plans[day()] = match.cards;
  else delete d.plans[day()];
  save();
  page = "Today";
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
      tiles(cards) +
      '<section id="radar"></section>' +
      (!cards.some((c) => c.daily)
        ? `<div class="panel prompt">${tag("Daily question")}<h3>${question}</h3><p>Turn your answer into a bonus quest.</p>${btn("Answer " + arrow, "answer", "btn small")}</div>`
        : "") +
      btn("Explore live jobs " + arrow, "jobs", "btn small") +
      " " +
      btn("Add an opportunity", "add", "btn small");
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
              " days since you met " +
              esc(a.name) +
              ". Review your notes and any replies.</p>",
          )
          .join("") +
        btn("Review people", "page:People") +
        "</div>";
  }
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
      (d.log.length
        ? d.log
            .map(
              (l, i) =>
                `<article class="panel"><small>${l.date} · ${esc(l.channel)} · ${esc(l.mood)}</small><h3>${esc(l.title)}</h3><p>${esc(l.goal)}</p>${l.seed && d.log.some((s) => s.id === l.seed) ? `<p>Started with “${esc(d.log.find((s) => s.id === l.seed).title)}”</p>` : ""}${l.wins.map((w) => "<p>✦ " + w.date + " · " + esc(w.text) + "</p>").join("")}${btn("＋ Log a win", "win:" + i)}</article>`,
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
  if (page === "Board")
    content =
      tag("Vision board") +
      "<h2>Dreams into action</h2><p>Pin a wish and plan what you’ll do when something gets in the way.</p>" +
      btn("＋ Pin a dream", "pin", "btn") +
      (!d.pins.length
        ? emptyPage(
            2,
            "From a wish to a plan",
            "Try “Finish a short film.” If you get stuck choosing a scene, commit to sketching the first three shots.",
            "Try this example",
            "filmPin",
          )
        : "") +
      d.pins
        .map(
          (pin, i) =>
            `<div class="panel">${pin.photo ? '<img class="photo" alt="" src="' + pin.photo + '">' : ""}<h3>${esc(pin.wish)}</h3><p>Outcome · ${esc(pin.outcome)}</p><p>If ${esc(pin.obstacle)}, then ${esc(pin.plan)}</p>${btn("Add to today", "use:" + i, "btn small")}${d.log
              .filter((l) => l.pin === i)
              .flatMap((l) => l.wins)
              .map((w) => "<p>★ " + esc(w.text) + "</p>")
              .join("")}</div>`,
        )
        .join("");
  if (page === "People")
    content =
      tag("People") +
      "<h2>Your network</h2><p>Follow the lines from left to right to see who introduced you.</p>" +
      btn("＋ Add someone", "person", "btn") +
      btn("Meet a collaborator", "connect", "btn small") +
      network(d.people, esc) +
      d.people
        .map(
          (a, i) =>
            `<div class="panel"><h3>${esc(a.name)}</h3><p>${esc(a.place)} · ${esc(a.note)}</p><small>Met ${a.date} · ${[30, 10, 3].find((n) => age(a.date) >= n) ? "Check in on this connection" : "Next review in " + (3 - age(a.date)) + " days"}</small><p>${btn("Update notes", "person:" + i)}</p></div>`,
        )
        .join("");
  return `<header class="top">${brand}<nav>${["Today", "Ledger", "Board", "People"].map((n, i) => `<button data-act="page:${n}" ${n === page ? 'aria-current="page"' : ""}>${icon(["calendar-days", "book-open", "layout-grid", "users"][i])}${n}</button>`).join("")}</nav><button aria-label="Settings" data-act="settings">${icon("settings")}</button></header><section class="wrap app">${content}</section>`;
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
    section.dataset.page = page;
    if (oldPage !== page) {
      section.classList.add("arrive");
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }
  if (section && page === "Today") loadRadar(section);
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
      if (v.met === "Yes") person();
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
function person(i) {
  let a = d.people[i] || {};
  show(
    "Your connection",
    field("Name", "name", a.name) +
      field("Where you met", "place", a.place) +
      sourcePicker(d.people, i, esc) +
      field("Role, skill or something to remember", "note", a.note) +
      `<label>Work email · optional<input type="email" name="email" value="${esc(a.email)}"></label>
      <label>Public profile · optional<input type="url" name="link" pattern="https://.+" placeholder="https://" value="${esc(a.link)}"></label>` +
      field("Date met", "date", a.date || day(), "date"),
    "Save",
    (v) => {
      if (v.via === "self") delete v.via;
      if (a.seed) v.seed = a.seed;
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
  const canWrite = ["Give", "Ask", "Follow through"].includes(x.channel);
  if (!sample && !x.opened) {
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
    ["Where", x.where],
    ["When", x.when],
    ["Email", x.email],
    ["Place", x.address !== x.where ? x.address : null],
  ]
    .filter(([, v]) => v)
    .map(([k, v]) => `<div><b>${k}</b><span>${esc(v)}</span></div>`)
    .join("")}</div>
 <div class="row questLinks">${x.source ? "<small>" + esc(x.source) + "</small>" : ""}${x.official ? btn("Organizer " + icon("arrow-up-right"), "official") : ""}${x.reference ? btn(esc(x.referenceLabel) + " " + icon("arrow-up-right"), "reference") : ""}${x.address ? btn("Directions " + icon("arrow-up-right"), "map") : ""}</div>
 ${!saved && (!sample || primary === "visit") ? action(primary) : ""}
 ${x.steps?.length ? `<div class="stepHead">${tag("Your steps")}<small aria-live="polite"></small></div><div class="questSteps">${x.steps.map((step, n) => `<label><input type="checkbox" data-step="${n}" ${x.checked?.includes(n) ? "checked" : ""} ${saved ? "disabled" : ""}><span>${esc(step)}</span></label>`).join("")}</div>` : ""}`;

  show(
    x.title,
    `<div class="cover c${x.i}">${artwork(x.i)}<span>${types[x.i]} · ${x.min || minutes[x.i]} min</span></div>
${detail}
<section class="prep"><div class="row">${tag(canWrite ? "Your draft" : x.channel === "Show up" ? "What to ask" : "Ready to use")}${btn(icon("copy") + " Copy", "copy", "copy")}</div><p>${esc(x.prep)}</p></section>
<p><b>Why you</b> · ${esc(x.why)}</p>
<div class="row actions">${sample ? btn("Get my own deal", "fromSample", primary === "visit" ? "btn" : "btn doIt") : saved ? btn("Log a win", "win:" + d.log.indexOf(saved), "btn") : (x.email && primary !== "email" ? action("email") : "") + (x.url && primary !== "visit" ? action("visit") : "") + (primary !== "calendar" ? action("calendar") : "") + btn("Copy plan", "copyPlan", "btn small") + (x.personal && !x.contact ? btn("Add a contact", "person", "btn small") : "") + (index < 3 && !x.checked?.length && !x.openedMail && d.lightDay !== day() ? btn("Swap quest", "swap", "btn small") : "") + btn("Mark done ✓", "done", "btn")}</div>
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
      if (!sample) save();
    };

  modal.querySelector("h3").before(modal.querySelector(".cover"));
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
async function loadRadar(section) {
  const p = profile(),
    key = domain(p.goal).key;
  if (
    d.lightDay === day() ||
    !(key === "work" || (/^ann arbor\b/i.test(p.city) && p.travel !== "online"))
  )
    return;
  const stamp = JSON.stringify([p.goal, p.city, day(), p.travel]);
  if (stamp !== feedKey) {
    const [list, roles] = await Promise.all([
      /^ann arbor\b/i.test(p.city)
        ? service("/api/events").catch(() => [])
        : [],
      key === "work" ? service("/api/jobs").catch(() => []) : [],
    ]);
    if (!section.isConnected || day() !== shownDay) return;
    feedKey = stamp;
    upcoming = opportunities(
      key,
      p,
      d,
      day(),
      Array.isArray(list) ? list : [],
      Array.isArray(roles) ? roles : [],
    );
  }
  const cards = deal(),
    stretch = cards[1],
    best = upcoming.find(
      (item) =>
        !cards.some((card) => card.url === item.url) &&
        !d.skips?.some((s) => s.url === item.url && s.date === day()),
    );
  if (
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
  const rest = upcoming.filter(
    (x) =>
      !d.skips?.some((s) => s.url === x.url && s.date === day()) &&
      !cards.some((y) => y.url === x.url) &&
      !d.log.some((y) => y.url === x.url),
  );
  if (rest.length)
    section.querySelector("#radar").innerHTML =
      '<div class="panel">' +
      tag("Opportunity radar") +
      rest
        .slice(0, 3)
        .map(
          (a) =>
            `<article><small>${esc(a.source)} · ${esc(a.when)}</small><h3>${esc(a.title)}</h3><p>${esc(a.where)} · ${esc(a.who)}</p>${btn("Add to today", "extra:" + upcoming.indexOf(a), "btn small")}</article>`,
        )
        .join("") +
      "</div>";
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
      openFromCard(e.target.closest(".tile"), deal()[i], false);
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
        feedKey === JSON.stringify([p.goal, p.city, today, p.travel]) &&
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
    case "person":
      person(i);
      break;
    case "filmPin":
    case "pin": {
      const film = k === "filmPin";
      show(
        "Pin a dream",
        field("Wish", "wish", film ? "Finish a short film" : "") +
          field(
            "Best outcome",
            "outcome",
            film ? "Screen my film with friends" : "",
          ) +
          field(
            "If this obstacle comes up…",
            "obstacle",
            film ? "I get stuck choosing a scene" : "",
          ) +
          field(
            "Then I will…",
            "plan",
            film ? "Sketch the first three shots" : "",
          ) +
          '<label>Optional photo<input type="file" name="photo" accept="image/*"></label>',
        "Pin it",
        async (v) => {
          let file = v.photo;
          v.photo = "";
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
          d.pins.push(v);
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
      });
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
      show(
        "Save an opportunity",
        field("Opportunity", "title") +
          field("Link", "url", "", "url") +
          field("Next step", "prep"),
        "Add to today",
        (v) => {
          if (!/^https:\/\//i.test(v.url)) return alert("Use an HTTPS link.");
          add({
            ...q(1, v.title, p.goal, v.prep, "Apply", v.url),
            where: new URL(v.url).hostname,
            steps: [
              "Check the organizer’s date, eligibility and location.",
              v.prep,
              "Save the confirmation with a reminder.",
            ],
          });
        },
      );
      break;
    case "settings":
      show(
        "Settings",
        "<p>" +
          esc([p.name, p.city].filter(Boolean).join(" · ") || p.goal) +
          '</p><p>Plans and logs stay on this device. The optional matching directory stores your skills and profile link separately. Change your focus without losing your ledger.</p><div class="row">' +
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
