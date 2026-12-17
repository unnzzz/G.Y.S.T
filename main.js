import { network, sourcePicker, samplePerson } from "./network";
const uid = () =>
  crypto.randomUUID?.() || crypto.getRandomValues(new Uint32Array(4)).join("-");
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/wght-italic.css";
import "./style.css";
import { pics, tiltCards } from "./art";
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
  return `<div class="intro" id="home"><header>${brand}<nav><a href="#how">How it works</a><a href="#quests">Quests</a><a href="#faq">FAQ</a></nav>${btn("Open app " + icon("arrow-up-right"), "start", "btn small")}</header>
<div class="hero"><div>${tag("Your daily luck engine")}<h1>Make your<br>own <em>luck.<svg viewBox="0 0 230 20"><path d="M4 16Q84 -4 225 9Q114 4 45 17" fill="none" stroke="#f46554" stroke-width="5" stroke-linecap="round"/></svg></em></h1>
<p>GYST deals you three personal quests a day to meet more people, find opportunities, and get closer to your goals.</p><div class="row">${btn("Get started " + arrow, "start", "btn")}<a class="link" href="#how">${icon("circle-play")} How it works</a></div></div><div class="bloom"><canvas tabindex="0" role="img" aria-label="Iridescent clover. Drag or press the arrow keys to rotate."></canvas><button type="button" aria-label="Spin the clover">↻ &nbsp;Spin</button></div></div></div>
<section class="wrap center" id="how">${tag("How it works")}<h2>Small moves. Bigger chances.</h2><div class="grid">${["Set a goal", "Play your cards", "See what grows"].map((s, i) => `<div><div class="step">0${i + 1}</div><h3>${s}</h3><p>${["Tell GYST what you want to do and how much time you have each day.", "Choose an easy win, a stretch, or a wild card. Open a draft or put time on your calendar.", "Record what happened in your luck ledger. Your wins help shape future deals."][i]}</p></div>`).join("")}</div>
<div id="quests">${tag("Try a sample deal")}<h2>Want to direct a film?</h2>${tiles(samples, true)}</div>${btn("Deal my cards " + arrow, "start", "btn")}</section>
<section class="wrap center" id="faq"><h2>Good questions</h2>${[
    ["Is GYST free?", "Yes. You can start without an account."],
    [
      "Does GYST send messages for me?",
      "You review every draft and send it yourself from your mail app.",
    ],
    [
      "Where does my data live?",
      "Your profile, plans and ledger stay on this device in local storage. Export or delete them in Settings. Clearing browser data removes them. We never sell data or use it for ads. Only opening live jobs requests listings from Remotive.",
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
const profile = () => d.profile || {},
  age = (t) => Math.floor((Date.parse(day()) - Date.parse(t)) / 86400000);
function deal() {
  if (d.plans[day()]) return d.plans[day()];
  const { goal: g, city, time, comfort, sector, targets } = profile(),
    name = d.people.at(-1)?.name || "an old friend",
    target =
      targets.split("\n").filter(Boolean)[
        Math.abs(Date.parse(day()) / 86400000) %
          targets.split("\n").filter(Boolean).length
      ] || g;
  let pool = [
    q(
      0,
      "Ask " + name + " for a lead",
      "A familiar face can introduce you to a new circle.",
      `I’m working on this goal — ${g}. Do you know anyone with experience who might be open to a quick chat?`,
      "Ask",
    ),
    q(
      0,
      "Share one small milestone",
      "A visible update lets people know where to help.",
      `Write two lines about your progress toward “${g}”. End with one thing you need for “${target}”. Share with your circle.`,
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
      `I’m working toward “${g}”. I have some time this week to help with a similar project. Would a second pair of eyes help?`,
      "Give",
    ),
    q(
      2,
      "Try a different room",
      "An unfamiliar setting can uncover unexpected ideas.",
      `Visit a library in ${city}. Ask about one free class outside your field and note one idea for “${g}”.`,
      "Explore",
    ),
    q(
      2,
      "Pitch a tiny collaboration",
      "A small experiment is easier to say yes to.",
      `I have a project idea around “${target}”. Would you be open to a 15-minute brainstorm this week?`,
      "Ask",
    ),
  ];
  if (/film|direct|cinema/i.test(g)) pool.unshift(...samples);
  if (sector === "Love")
    pool = types.map((_, i) =>
      q(
        i,
        [
          "Find a local club",
          "Try a group class",
          "Join an unfamiliar activity",
        ][i],
        "Shared interests make conversation easier.",
        `Choose a public group activity in ${city} and check its schedule.`,
        "Explore",
        "https://www.meetup.com/",
      ),
    );
  const score = (x) =>
    d.log.reduce(
      (n, l) =>
        n +
        (l.channel === x.channel
          ? l.wins.length * 3 +
            (l.mood === "Good" ? 0.3 : l.mood === "Hard" ? -0.3 : 0)
          : 0) -
        (l.title === x.title && age(l.date) < 4 ? 4 : 0),
      0,
    ) + (x.channel === "Ask" ? +comfort - 2 : 0);
  if (sector !== "Love") {
    pool.push(
      q(
        0,
        "Find a model for your next step",
        "A concrete example can make your target easier to reach.",
        "Look up one person who has achieved “" +
          g +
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
          g +
          "”. Verify eligibility and note the closing date on the official site.",
        "Apply",
        "https://www.google.com/search?q=" +
          encodeURIComponent(g + " open call " + city),
      ),
    );
  }
  let cards = types.map(
    (_, i) =>
      pool.filter((x) => x.i === i).sort((a, b) => score(b) - score(a))[0],
  );
  cards.forEach((x, i) => {
    x.id = uid();
    x.min = Math.max(1, Math.round((minutes[i] * time) / 30));
  });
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
          `<div class="tag">${types[x.i]} · ${x.min || minutes[x.i]} min</div>${pics[x.i]}<h3>${esc(x.title)}</h3><strong>${!sample && done(x) ? "✓ In ledger" : "View quest " + arrow}</strong>`,
          (sample ? "sample:" : "quest:") + j,
          "tile " + (!sample && done(x) ? "mint" : "c" + x.i),
        ),
      )
      .join("") +
    "</div>"
  );
}
const field = (l, k, v = "", type = "text") =>
  `<label>${l}${type === "area" ? `<textarea required name="${k}">${esc(v)}</textarea>` : `<input required name="${k}" type="${type}" value="${esc(v)}">`}</label>`;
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
    let v = Object.fromEntries(new FormData(e.target));
    if (Object.values(v).some((t) => typeof t === "string" && !t.trim()))
      return alert("Please fill in each field.");
    modal.close();
    fn(v);
  };
  modal.showModal();
  modal.scrollTop = 0;
  icons();
}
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
    (v) => {
      const targets = /film|cinema/i.test(v.goal)
        ? "Build a film crew\nFind film festivals\nMeet a producer\nFinish a short film"
        : "Find a local community\nPractice a core skill\nComplete a small project\nLearn from an expert";
      show(
        "Pick your targets",
        field(
          "Edit your stepping stones, one per line",
          "targets",
          p.goal === v.goal ? p.targets : targets,
          "area",
        ),
        "Deal my cards",
        (t) => {
          d.profile = { ...v, ...t };
          delete d.plans[day()];
          page = "Today";
          save();
          location.hash = "app";
          render();
          scrollTo(0, 0);
        },
      );
    },
  );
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
      tag(
        new Date().toLocaleDateString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
        }),
      ) +
      "<h2>Your daily deal</h2>" +
      esc(p.goal) +
      " · " +
      cards.filter(done).length +
      "/" +
      cards.length +
      " complete" +
      tiles(cards) +
      (!cards.some((c) => c.daily)
        ? `<div class="panel prompt"><div class="aura" aria-hidden="true"></div>${tag("Daily question")}<h3>${question}</h3><p>Turn your answer into a bonus quest.</p>${btn("Answer " + arrow, "answer", "btn small")}</div>`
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
                `<article class="panel"><small>${l.date} · ${esc(l.channel)} · ${esc(l.mood)}</small><h3>${esc(l.title)}</h3><p>${esc(l.goal)}</p>${l.wins.map((w) => "<p>🌱 " + w.date + " · " + esc(w.text) + "</p>").join("")}${btn("＋ Log a win", "win:" + i)}</article>`,
            )
            .join("")
        : "<p>Check off a quest to plant your first seed.</p>");
  if (page === "Board")
    content =
      tag("Vision board") +
      "<h2>Dreams into action</h2><p>Pin a wish and plan what you’ll do when something gets in the way.</p>" +
      btn("＋ Pin a dream", "pin", "btn") +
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
      network(d.people, esc) +
      d.people
        .map(
          (a, i) =>
            `<div class="panel"><h3>${esc(a.name)}</h3><p>${esc(a.place)} · ${esc(a.note)}</p><small>Met ${a.date} · ${[30, 10, 3].find((n) => age(a.date) >= n) ? "Check in on this connection" : "Next review in " + (3 - age(a.date)) + " days"}</small><p>${btn("Update notes", "person:" + i)}</p></div>`,
        )
        .join("");
  return `<header>${brand}<nav>${["Today", "Ledger", "Board", "People"].map((n) => btn(n, "page:" + n, n === page ? "active" : "")).join("")}</nav><button aria-label="Settings" data-act="settings">${icon("settings")}</button></header><section class="wrap app">${content}</section>`;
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
  cleanup?.();

  main.innerHTML = location.hash === "#app" && d.profile ? app() : landing();
  icons();
  tiltCards(main);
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
}
function log(x) {
  show(
    "How did it go?",
    field("Action", "title", x.title) +
      select("How did it feel?", "mood", ["Good", "Okay", "Hard"]) +
      select("Met someone?", "met", ["No", "Yes"]),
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
  show(
    x.title,
    `<p>${tag(x.channel)}</p><p>${esc(x.why)}</p><div class="panel">${esc(x.prep)}</div><div class="row">${sample ? btn("Get my own deal", "start", "btn") : done(x) ? btn("Log a win", "win:" + d.log.indexOf(done(x)), "btn") : (x.url ? btn("Open opportunity ↗", "visit", "btn small") : "") + (["Ask", "Give"].includes(x.channel) ? btn("Draft email", "email", "btn small") : "") + btn("Google Calendar ↗", "calendar", "btn small") + btn("Mark done ✓", "done", "btn")}</div>`,
  );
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
document.onclick = async (e) => {
  let action = e.target.closest("[data-act]")?.dataset.act;
  if (!action) return;
  e.preventDefault();
  modal.close();
  let [k, i] = action.split(":"),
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
        (v) => {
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
        },
      );
      break;
    case "samplePerson":
      samplePerson(i, show);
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
          esc(p.name) +
          " · " +
          esc(p.city) +
          '</p><p>Saved on this device only. No sale or advertising use. Editing your goal replaces today’s cards. Your ledger stays intact.</p><div class="row">' +
          btn("Edit goal", "edit", "btn small") +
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
        localStorage.removeItem("gyst");
        d = empty();
        location.hash = "home";
      }
      break;
  }
};
onhashchange = () => {
  modal.close();
  render();
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
  if (["#home", "#app"].includes(location.hash)) scrollTo(0, 0);
};
if (Capacitor.isNativePlatform() && d.profile) location.hash = "app";
render();
