import "@fontsource-variable/dm-sans";
import "@fontsource-variable/fraunces/wght-italic.css";
import "../style.css";
import { artwork, tiltCards } from "../art.js";
import { plan, domain } from "../intelligence.js";
import { instructions } from "../quests.js";
import {
  createIcons,
  RotateCw,
  Play,
  Pause,
  Plus,
  Sparkles,
  Clock3,
  X,
  Copy,
} from "lucide";
const icons = () =>
  createIcons({
    icons: { RotateCw, Play, Pause, Plus, Sparkles, Clock3, X, Copy },
  });
const icon = (n) => '<i data-lucide="' + n + '"></i>';
const btn = (label, action, cls = "") =>
  `<button type="button" class="${cls}" data-act="${action}">${label}</button>`;
const brand =
  '<a href="#home" class="brand" aria-label="GYST home"><img src="/logo.svg" alt=""><span>GYST</span></a>';
const main = document.querySelector("main"),
  modal = document.querySelector("dialog");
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
  return `<div class="story-copy"><h3>${title}</h3><p>${why}</p>${url ? `<a class="source" target="_blank" rel="noopener" href="${url}">${label} </a>` : ""}</div><div class="example c${step}">${tag("Example · " + examples[example % 3][0])}<h3>${examples[example % 3][step + 2]}</h3>${btn(step === 2 ? "Try a quest " : "Next step ", step === 2 ? "demo" : "step:" + (step + 1), "textLink")}</div>`;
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
  return `<div class="intro" id="home"><header>${brand}<nav><a href="#how">How it works</a><a href="#quests">Sample quests</a><a href="#faq">FAQ</a></nav>${btn("Try a quest", "start", "btn small")}</header>
 <div class="hero"><div class="introText"><div class="eyebrow">${icon("sparkles")} Get Your Shit Together</div><h1>Make your<br>own <em>luck.</em></h1>
 <p>GYST is your personal luck maximizer. Get three small quests a day to meet new people, find opportunities, and follow through.</p>
 <div class="row">${btn("Get my quests", "start", "btn")}<a class="textLink" href="#quests">See examples</a></div></div>
 <div class="bloom"><canvas tabindex="0" role="img" aria-label="Iridescent flower. Drag or press the arrow keys to rotate."></canvas>
 <div class="flower-tools"><button class="spin" title="Spin the flower" aria-label="Spin the flower">${icon("rotate-cw")}</button><button class="pause" title="Pause motion" aria-label="Pause motion">${icon("pause")}</button></div></div></div></div>
 <section class="wrap" id="how"><div class="center">${tag("The psychology of luck")}<h2>What can you <em>influence?</em></h2><p class="lede">Chance, timing, and access all play a part. You can’t guarantee a break, but you can create more chances to notice one and act on it.</p></div>
 <div class="lesson"><div class="steps">${["Connect", "Act", "Reflect"].map((name, i) => `<button data-act="step:${i}" aria-pressed="${step === i}"><small>0${i + 1}</small>${name}</button>`).join("")}</div><div id="story" aria-live="polite">${story()}</div></div></section>
 <section id="quests" class="wrap center">${tag("Try a sample deal")}<h2>Pick an ambition. <em>See your quests.</em></h2><div class="switcher">${exampleButtons()}</div><div id="sampleCards" aria-live="polite">${tiles(sampleDeals[example])}</div>${btn("Try your own ambition", "fromSample", "btn")}</section>
 <section class="wrap" id="faq"><h2>Good questions</h2>${[
   [
     "What does GYST stand for?",
     "Get Your Shit Together. Tell Clover your ambitions, pick a focus and set a daily time budget. GYST gives you an easy win, a stretch, and a wild card. Pick whichever fits your day.",
   ],
   [
     "Does GYST really make me luckier?",
     "Nobody can promise an outcome. GYST helps you take more of the actions that can lead to one. You can see which efforts led to conversations, introductions, or offers in your ledger. A quiet week is never a personal failure.",
   ],
   [
     "Can I try GYST now?",
     "Yes. Try the quest generator here for free. The full app, including the personal ledger and network, is in private beta.",
   ],
   [
     "Does GYST send messages for me?",
     "No. You review each draft and send it yourself from your mail app.",
   ],
   [
     "Where does my data live?",
     "This demo creates quests in your browser. It doesn’t save your ambition or send it to GYST. Some quests include links to other sites. Opening a search link shares its search terms with that site.",
   ],
   [
     "Can I use GYST on my phone?",
     "Yes. Try this page in your phone’s browser. You can copy a quest to your notes to keep it for later.",
   ],
 ]
   .map(
     ([q, a]) =>
       `<details><summary>${q}${icon("plus")}</summary><p>${a}</p></details>`,
   )
   .join(
     "",
   )}</section><footer>${brand}<a href="#home">Back to top</a></footer>`;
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
function tiles(cards) {
  return (
    '<div class="grid">' +
    cards
      .map(
        (
          x,
        ) => `<button class="tile c${x.i}" style="--order:${x.i}" data-act="sample:${x.i}">
 <span class="meta"><b>${types[x.i]}</b><span>${icon("clock-3")} ${x.min || minutes[x.i]} min</span></span>
 ${artwork(x.i)}<span class="cardTitle">${esc(x.title)}<small class="cardRoute">${esc(x.when || x.where)}</small></span>
 <strong>View quest</strong></button>`,
      )
      .join("") +
    "</div>"
  );
}
let active = 0,
  custom;
function dialog(content) {
  modal.innerHTML =
    '<button class="close" aria-label="Close" data-act="close">' +
    icon("x") +
    "</button>" +
    content;
  icons();
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function start() {
  modal.className = "";
  dialog(`<h3 id="dialog-title">What’s your ambition?</h3>
 <p>Tell Clover what you’d like to do. Try a few words, like “write a novel” or “find a job in design”.</p>
 <form><label>My ambition<input required maxlength="120" name="goal" placeholder="Direct a film" value="${esc(custom)}"></label>
 <button class="btn">Deal my quests</button></form><p style="font-size:14px">This preview stays in your browser. Copy any quest you want to keep.</p>`);
  const form = modal.querySelector("form");
  form.goal.focus();
  form.onsubmit = (e) => {
    e.preventDefault();
    const goal = form.goal.value.trim();
    if (!goal) {
      form.goal.focus();
      return;
    }
    custom = goal;
    sampleDeals[3] = plan(
      {
        goal,
        focus: domain(goal).options[0],
        time: 30,
        comfort: 2,
        stage: 0,
        travel: "online",
      },
      empty(),
      day(),
    );
    modal.close();
    const switcher = document.querySelector(".switcher");
    if (!switcher.querySelector('[data-act="example:3"]'))
      switcher.insertAdjacentHTML("beforeend", btn("My quests", "example:3"));
    choose(3);
    document.querySelector("#quests").scrollIntoView();
  };
}
function choose(i) {
  example = i;
  document
    .querySelectorAll(".switcher button")
    .forEach((b, n) => b.setAttribute("aria-pressed", n === i));
  document.querySelector("#sampleCards").innerHTML =
    (i === 3
      ? '<p style="overflow-wrap:anywhere">' + esc(custom) + "</p>"
      : "") + tiles(sampleDeals[i]);
  if (i !== 3) document.querySelector("#story").innerHTML = story();
  icons();
  tiltCards(main);
}
function view(i) {
  active = (i + 3) % 3;
  const x = sampleDeals[example][active];
  const links = [
    [x.url, x.label || "Open source"],
    [x.official, x.officialLabel || "Organizer"],
    [x.reference, x.referenceLabel || "Reference"],
  ]
    .filter(([url]) => /^https:\/\//i.test(url))
    .map(
      ([url, title]) =>
        `<a class="textLink" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)}</a>`,
    )
    .join("");
  modal.className = "preview";
  dialog(`<div class="cover c${active}">${artwork(active)}<span>${types[active]} · ${x.min || minutes[active]} min</span></div>
 <h3 id="dialog-title" tabindex="-1">${esc(x.title)}</h3>
 <small class="sampleNote">${example === 3 ? "Your preview · Review before acting" : "Sample deal · Personal connections are examples"}</small>
 <div class="questInfo">${[
   ["Who", x.who],
   ["Role", x.role],
   ["Where", x.where],
   ["When", x.when],
 ]
   .filter(([, v]) => v)
   .map(([k, v]) => "<div><b>" + k + "</b><span>" + esc(v) + "</span></div>")
   .join("")}</div>
 <div class="row questLinks">${links}</div>
 <div class="stepHead">${tag("Your steps")}</div><div class="questSteps">${x.steps.map((step, n) => `<label><input type="checkbox" ${x.checks?.[n] ? "checked" : ""}><span>${esc(step)}</span></label>`).join("")}</div>
 <div class="prep">${tag("Ready to use")}<p>${esc(x.prep)}</p></div>
 <p>${esc(x.why)}</p>
 ${btn("Copy quest", "copy", "btn doIt")}
 <div class="move">${btn("Previous", "previous")}<small>${active + 1} of 3</small>${btn("Next", "next")}</div>`);
  modal.querySelector("h3").focus({ preventScroll: true });
  modal.querySelectorAll("input").forEach(
    (box, n) =>
      (box.onchange = () => {
        (x.checks ??= [])[n] = box.checked;
      }),
  );
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const [action, value] = b.dataset.act.split(":");
  switch (action) {
    case "close":
      modal.close();
      break;
    case "start":
    case "fromSample":
      start();
      break;
    case "demo":
      location.hash = "quests";
      break;
    case "example":
      choose(+value);
      break;
    case "sample":
      view(+value);
      break;
    case "step":
      step = +value;
      document
        .querySelectorAll(".steps button")
        .forEach((t, n) => t.setAttribute("aria-pressed", n === step));
      document.querySelector("#story").innerHTML = story();
      icons();
      break;
    case "next":
      view(active + 1);
      break;
    case "previous":
      view(active - 1);
      break;
    case "copy": {
      const x = sampleDeals[example][active],
        text = x.title + "\n" + instructions(x);
      try {
        await navigator.clipboard.writeText(text);
        b.textContent = "Quest copied";
      } catch {
        const field = document.createElement("textarea");
        field.value = text;
        field.readOnly = true;
        field.setAttribute("aria-label", "Quest text");
        b.replaceWith(field);
        field.select();
      }
      break;
    }
  }
});
modal.onkeydown = (e) => {
  if (
    modal.classList.contains("preview") &&
    ["ArrowLeft", "ArrowRight"].includes(e.key)
  ) {
    e.preventDefault();
    view(active + (e.key === "ArrowLeft" ? -1 : 1));
  }
};
main.innerHTML = landing();
icons();
tiltCards(main);
import("../bloom.js").then(({ bloom }) =>
  bloom(document.querySelector(".bloom")),
);
const n = ["easy", "stretch", "wild"].indexOf(
  new URL(location.href).searchParams.get("quest"),
);
if (n !== -1) view(n);
