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
 <div class="hero"><div class="introText"><div class="eyebrow">${icon("sparkles")} Get Your Sht Together</div><h1>Make your<br>own <em>luck.</em></h1>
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
     "Get Your Sht Together. Tell Clover your ambitions, pick a focus and set a daily time budget. GYST gives you an easy win, a stretch, and a wild card. Pick whichever fits your day.",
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
     "Your personal plan and ledger are stored on this device. Export or delete them in Settings. Voice input may use your browser’s speech service. If enabled, AI advice shares only the fields listed before you opt in. Joining the optional directory stores a skill pair and profile link on the server for up to 30 days. Leave before clearing browser storage to remove it early. The server checks Remotive for jobs periodically.",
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
const sampleDeals = [
  samples,
  [
    q(
      0,
      "Reach out to a former coworker",
      "A recent hire knows what the interview was really like.",
      "I’m exploring a move into your field. What’s one thing your team looks for in new hires?",
      "Ask",
    ),
    q(
      1,
      "Compare two job openings",
      "Repeated requirements can point you toward a useful skill.",
      "Highlight one skill in both job descriptions. Find a project where you’ve used it and update one résumé bullet.",
      "Apply",
    ),
    q(
      2,
      "Show your work in public",
      "A short example gives people something specific to respond to.",
      "Share one problem you solved and one decision you’d make differently. Ask how others would approach it.",
      "Show",
    ),
  ],
  [
    q(
      0,
      "Find a nearby book club",
      "Seeing the same group regularly gives conversations time to grow.",
      "Check the library calendar and save the next meeting. Pick one question about the book.",
      "Explore",
    ),
    q(
      1,
      "Invite a neighbor for a walk",
      "A short walk gives you time to talk without a big commitment.",
      "I’m taking a walk around the neighborhood this weekend. Want to join me for a coffee on the way?",
      "Ask",
    ),
    q(
      2,
      "Try a class outside your routine",
      "A new room can introduce you to people you rarely cross paths with.",
      "Choose a beginner class you can get to easily and sign up. When you arrive, ask someone what brought them there.",
      "Show up",
    ),
  ],
];

const profile = () => d.profile || {},
  age = (t) => Math.floor((Date.parse(day()) - Date.parse(t)) / 86400000);
function deal() {
  if (d.plans[day()]) return d.plans[day()];
  const p = profile();
  const field = domain(p.goal);
  const cards = plan(
    { ...p, stage: p.stage ?? 1, focus: p.focus || field.options[0] },
    d,
    day(),
  ).map((x) => ({ ...x, id: uid() }));
  d.plans[day()] = cards;
  save();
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
 ${artwork(x.i)}<span class="cardTitle">${esc(x.title)}</span>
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
    let v = Object.fromEntries(new FormData(e.target));
    if (Object.values(v).some((t) => typeof t === "string" && !t.trim()))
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
    ["stage", "focus", "comfort", "city", "time"].every(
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
    question = /film|cinema/i.test(p.goal)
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
  if (page === "Ledger")
    content =
      tag("Last 7 days") +
      `<h2>Luck ledger</h2><p>${recent.length} seeds planted · ${wins.length} wins this week</p><div class="row">${btn("Something lucky happened", "win", "btn")}${btn("Log an action", "manual", "btn small")}</div>` +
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
  if (section && page === "Today" && domain(profile().goal).key === "work")
    suggestJob(section);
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
      field("Something to remember", "note", a.note) +
      field("Date met", "date", a.date || day(), "date"),
    "Save",
    (v) => {
      if (v.via === "self") delete v.via;
      if (a.name) d.people[i] = v;
      else d.people.push(v);
      feedback(a.name ? "Connection updated" : "Added to your network");
      save();
      render();
    },
  );
}
const openUrl = (url) =>
  Capacitor.isNativePlatform()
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
  const canWrite = ["Give", "Ask"].includes(x.channel);
  show(
    x.title,
    `<div class="cover c${x.i}">${artwork(x.i)}<span>${types[x.i]} · ${x.min || minutes[x.i]} min</span></div>
<p>${esc(x.why)}</p><section class="prep"><div class="row">${tag(canWrite ? "Your draft" : "Your next step")}${btn(icon("copy") + " Copy", "copy", "copy")}</div><p>${esc(x.prep)}</p></section>
<div class="row actions">${sample ? btn("Get my own deal", "fromSample", "btn") : saved ? btn("Log a win", "win:" + d.log.indexOf(saved), "btn") : (x.url ? btn("Open opportunity " + icon("arrow-up-right"), "visit", "btn small") : "") + (canWrite ? btn("Draft email", "email", "btn small") : "") + btn("Google Calendar " + icon("arrow-up-right"), "calendar", "btn small") + btn("Mark done ✓", "done", "btn")}</div>
<div class="move">${btn(icon("chevron-left") + " Previous", "turn:-1")}<small>${index + 1} of ${list.length}</small>${btn("Next " + arrow, "turn:1")}</div>`,
  );
  modal.classList.add("preview");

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
async function suggestJob(section) {
  const jobs = await service("/api/jobs").catch(() => []);
  if (!section.isConnected || !Array.isArray(jobs)) return;
  const words = profile()
    .goal.toLowerCase()
    .split(/[^a-z]+/)
    .filter(
      (w) =>
        w.length > 2 &&
        ![
          "new",
          "job",
          "get",
          "find",
          "work",
          "the",
          "want",
          "career",
          "for",
          "and",
        ].includes(w),
    );
  const item = jobs.find((j) =>
    words.some((w) => j.title.toLowerCase().includes(w)),
  );
  if (!item) return;
  const box = document.createElement("section");
  box.className = "panel";
  box.innerHTML =
    "<small>Remotive · " +
    esc(item.publication_date.slice(0, 10)) +
    "</small><h3>" +
    esc(item.title) +
    " · " +
    esc(item.company_name) +
    "</h3><p>Check eligibility and availability before applying.</p><button>Open listing ↗</button>";
  box.querySelector("button").onclick = () => openUrl(item.url);
  section.querySelector(".grid").after(box);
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
  if (!["copy", "visit", "calendar"].includes(action)) {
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
    case "copy": {
      const button = modal.querySelector(".copy");
      try {
        await navigator.clipboard.writeText(x.prep);
        button.textContent = "Copied ✓";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(modal.querySelector(".prep p"));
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
    case "done":
      log(x);
      break;
    case "manual":
      log({ id: uid(), channel: "Personal" });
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
            "Hi,\n\n" + x.prep + "\n\nThanks,\n" + (p.name || "[Your name]"),
            "area",
          ),
        "Open mail app",
        (v) => {
          if (v.body.includes("[Your name]")) {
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
    case "answer":
      show(
        "Daily question",
        "<p>" +
          esc(main.querySelector(".prompt h3").textContent) +
          "</p>" +
          field("Your answer", "answer"),
        "Create quest",
        (v) =>
          add({
            ...q(
              0,
              "Explore " + v.answer,
              "Turn curiosity into one step toward " + p.goal,
              `Find out who worked on “${v.answer}”. Write down one technique to try and schedule a practice session.`,
              "Explore",
            ),
            daily: true,
          }),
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
      add({ ...q(1, a.wish, a.outcome, a.plan, "Vision"), pin: +i });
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
      show(
        "Save an opportunity",
        field("Opportunity", "title") +
          field("Link", "url", "", "url") +
          field("Next step", "prep"),
        "Add to today",
        (v) => {
          if (!/^https:\/\//i.test(v.url)) return alert("Use an HTTPS link.");
          add(q(1, v.title, p.goal, v.prep, "Apply", v.url));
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
if (launchURL.searchParams.get("onboarding") === "1") {
  launchURL.searchParams.delete("onboarding");
  launchURL.hash = "onboarding";
  history.replaceState(null, "", launchURL);
}
if (Capacitor.isNativePlatform() && d.profile && !location.hash)
  location.hash = "app";
render();
