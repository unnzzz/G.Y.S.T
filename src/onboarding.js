// Onboarding: 7 quick answers, ~60 seconds, every tap gives Clover more signal.
// Name → life sectors → main goal → stage → (luck map payoff) → boldness + time → city → first deal.
import { get, set, today, addXP } from "./store.js";
import {
  SECTORS,
  GOAL_IDEAS,
  STAGES,
  BOLD_PREVIEW,
  detect,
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
  buzz,
  confetti,
  $,
  $$,
  reduced,
  countUp,
  openLink,
} from "./ui.js";
import { loadOpportunities, scheduleReminders } from "./data.js";
import { networkRows, wireNetworks } from "./networks.js";

const STEPS = [
  "hello",
  "name",
  "sectors",
  "goal",
  "stage",
  "network",
  "map",
  "bold",
  "city",
  "deal",
];
let i = 0;
let d; // draft profile
let xp = 0;
let root;
let onDone;
let oppsPromise = null;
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
    link: p.link || "",
    city: p.city || guessCity(),
    targets: get().targets,
  };
  i = get().onboarded ? 1 : 0;
  xp = 0;
  render(1);
}

function say(text, mood = "talk") {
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
    <div class="obXP" aria-label="XP earned">⚡<b>${xp}</b></div>
  </header>
  <div class="obSay"><div class="obClover">${cloverSVG("happy", 58)}</div><p class="bubble" aria-live="polite"></p></div>`
  }
  <div class="obBody">${body}</div>
  <footer class="obFoot">
    ${skip ? `<button class="textBtn skip">Skip for now</button>` : ""}
    <button class="btn primary next" ${disabled ? "disabled" : ""}>${cta} ${icon("arrow")}</button>
  </footer>
</div>`;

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

// ---------- views ----------
const VIEWS = {
  hello: () => `
  <div class="ob hello">
    <div class="helloArt"><div class="helloGlow"></div><div class="helloClover">${cloverSVG("happy", 190)}</div></div>
    <p class="eyebrow">${icon("spark")} Get your shit together</p>
    <h1>Make your own <em>luck.</em></h1>
    <p class="lede">I'm Clover. Each morning I deal you 3 small quests that put you in more rooms, in front of more people, with the prep already done.</p>
    <div class="helloMeta"><span>⏱ 60 seconds</span><span>👆 7 taps</span><span>🔒 Stays on your device</span></div>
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

  sectors: () =>
    frame(
      `
    <h2>Where do you want <em>more luck?</em></h2>
    <p class="sub">Pick up to 3. Your first pick leads.</p>
    <div class="stickers">${SECTORS.map((s, k) => `<button class="sticker c-${s.color} ${d.sectors.includes(s.id) ? "on" : ""}" data-id="${s.id}" style="--r:${[-3, 2, -1, 3, -2, 1, -3][k]}deg" aria-pressed="${d.sectors.includes(s.id)}"><span class="em">${s.emoji}</span><span>${s.label}</span><i class="rank">${d.sectors.indexOf(s.id) + 1 || ""}</i></button>`).join("")}</div>`,
      { disabled: !d.sectors.length },
    ),

  goal: () => {
    const lead = d.sectors[0] || "career";
    const ideas = [
      ...new Set(d.sectors.flatMap((s) => GOAL_IDEAS[s] || [])),
    ].slice(0, 6);
    return frame(
      `
    <h2>What's the <em>main quest?</em></h2>
    <p class="sub">One goal in ${esc(sector(lead).label.toLowerCase())}. Say it how you'd tell a friend.</p>
    <label class="field area"><textarea id="goal" rows="2" maxlength="120" placeholder="I want to…">${esc(d.goal)}</textarea></label>
    <div class="detect" aria-live="polite"></div>
    <div class="chips">${ideas.map((g) => `<button class="chip" data-g="${esc(g)}">${icon("plus")} ${esc(g)}</button>`).join("")}</div>`,
      { disabled: d.goal.length < 4 },
    );
  },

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

  bold: () =>
    frame(`
    <h2>How <em>bold</em> should I go?</h2>
    <div class="boldBox">
      <div class="preview c-${["butter", "sky", "peach", "lilac"][d.boldness]}"><span class="pe">${BOLD_PREVIEW[d.boldness].emoji}</span><div><small>A ${BOLD_PREVIEW[d.boldness].label.toLowerCase()} quest</small><b>${BOLD_PREVIEW[d.boldness].line}</b></div></div>
      <input type="range" id="bold" min="0" max="3" step="1" value="${d.boldness}" aria-label="Boldness">
      <div class="boldLabels">${BOLD_PREVIEW.map((b, k) => `<span class="${k === d.boldness ? "on" : ""}">${b.label}</span>`).join("")}</div>
    </div>
    <h3 class="mini">Time per day</h3>
    <div class="seg">${[5, 15, 30, 60].map((m) => `<button class="${d.minutes === m ? "on" : ""}" data-m="${m}">${m < 60 ? m + " min" : "1 hr+"}</button>`).join("")}</div>`),

  city: () =>
    frame(
      `
    <h2>Where should I <em>look?</em></h2>
    <p class="sub">For events, meetups and open calls near you.</p>
    <label class="field big withIcon">${icon("pin")}<input id="city" autocomplete="address-level2" placeholder="City" value="${esc(d.city)}" enterkeyhint="next"></label>
    <h3 class="mini">Getting around</h3>
    <div class="seg two">${[
      ["walk", "🚶 On foot"],
      ["transit", "🚇 Transit"],
      ["car", "🚗 Car"],
      ["remote", "💻 Online"],
    ]
      .map(
        ([v, l]) =>
          `<button class="${d.travel === v ? "on" : ""}" data-t="${v}">${l}</button>`,
      )
      .join("")}</div>`,
      { disabled: !d.city, skip: true },
    ),

  deal: () => `
  <div class="ob dealStep">
    <div class="obSay"><div class="obClover">${cloverSVG("wow", 58)}</div><p class="bubble" aria-live="polite"></p></div>
    <h2 class="dealH">Your first <em>deal</em></h2>
    <div class="table" aria-live="polite"><div class="deck">${[0, 1, 2].map(() => `<i></i>`).join("")}</div></div>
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
  name: (w) => {
    say("Hi! I'm Clover, your luck sidekick. 🍀");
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
          say("Three's the max. Focus is a superpower. 😌", "wink");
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
    say("Big or small, it all works. I'll break it down.");
    const ta = $("#goal", w),
      det = $(".detect", w);
    const labels = {
      film: "🎬 Film · festivals, crews, mentors",
      music: "🎵 Music · gigs, collaborators, curators",
      writing: "✍️ Writing · editors, residencies, readers",
      design: "🎨 Design · studios, showcases, critique",
      founder: "🚀 Founder · customers, co-founders, angels",
      tech: "💻 Tech · warm intros, meetups, projects",
      job: "💼 Career · intros, hiring rooms, sponsors",
      money: "🪙 Money · grants, raises, side income",
      friends: "🫶 Friends · clubs, hosting, old ties",
      love: "💌 Love · rooms, classes, scenes (exposure only)",
      city: "🏙️ City · waitlists, neighbours, third places",
      health: "🌿 Health · crews, rhythm, coaches",
    };
    const update = () => {
      d.goal = ta.value.trim();
      const g = detect(d.goal);
      det.innerHTML =
        d.goal.length > 3
          ? `<span class="tag pop">${icon("spark")} ${labels[g.domain] || "✨ Got it. I'll find rooms, people and long shots"}</span>`
          : "";
      enable(w, d.goal.length > 3);
    };
    ta.oninput = () => {
      clearTimeout(ta.t);
      ta.t = setTimeout(update, 220);
      enable(w, ta.value.trim().length > 3);
    };
    ta.onkeydown = (e) => {
      e.key === "Enter" &&
        (e.preventDefault(), d.goal.length > 3 && $(".next", w).click());
    };
    $$(".chip", w).forEach(
      (c) =>
        (c.onclick = () => {
          ta.value = c.dataset.g;
          buzz("light");
          update();
          say(
            "Ooh, good one. I know exactly where luck hides for that.",
            "happy",
          );
        }),
    );
    update();
    $(".next", w).onclick = () => {
      const g = detect(d.goal);
      d.domain = g.domain;
      if (g.sector && !d.sectors.includes(g.sector) && d.sectors.length < 3)
        d.sectors.push(g.sector);
      d.targets = targetsFor(g.domain);
      oppsPromise = loadOpportunities({
        goal: d.goal,
        domain: d.domain,
        city: d.city,
      }).catch(() => []);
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
  bold: (w) => {
    say("Cosy or chaos goblin? You can change this any time.");
    const r = $("#bold", w),
      pv = $(".preview", w);
    const paint = () => {
      const b = BOLD_PREVIEW[d.boldness];
      pv.className =
        "preview pop c-" + ["butter", "sky", "peach", "lilac"][d.boldness];
      pv.innerHTML = `<span class="pe">${b.emoji}</span><div><small>A ${b.label.toLowerCase()} quest</small><b>${b.line}</b></div>`;
      $$(".boldLabels span", w).forEach((s, k) =>
        s.classList.toggle("on", k === d.boldness),
      );
      r.style.setProperty("--p", (d.boldness / 3) * 100 + "%");
    };
    r.oninput = () => {
      if (+r.value !== d.boldness) buzz("light");
      d.boldness = +r.value;
      paint();
      if (d.boldness === 3) say("Chaos goblin mode. I respect it. 😈", "wink");
    };
    $$(".boldLabels span", w).forEach(
      (s, k) => (s.onclick = () => ((r.value = k), r.oninput())),
    );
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
    paint();
    $(".next", w).onclick = () => (gain(5), go(1));
  },
  city: (w) => {
    say(
      d.city
        ? `Looks like you're near ${d.city}. Right?`
        : "Which city are you in?",
    );
    const c = $("#city", w);
    c.oninput = () => {
      d.city = c.value.trim();
      enable(w, !!d.city);
    };
    c.onkeydown = (e) => {
      e.key === "Enter" && d.city && $(".next", w).click();
    };
    $$(".seg button", w).forEach(
      (b) =>
        (b.onclick = () => {
          d.travel = b.dataset.t;
          buzz("light");
          $$(".seg button", w).forEach((x) =>
            x.classList.toggle("on", x === b),
          );
        }),
    );
    $(".next", w).onclick = () => {
      oppsPromise = loadOpportunities({
        goal: d.goal,
        domain: d.domain,
        city: d.city,
      }).catch(() => []);
      gain(5);
      go(1);
    };
  },
  deal: async (w) => {
    // Commit the profile now so the engine can score against it.
    set((s) => {
      const { targets, ...profile } = d;
      s.profile = { ...s.profile, ...profile };
      s.targets = targets;
    });
    say("Shuffling…", "think");
    const opps =
      (await Promise.race([
        oppsPromise || Promise.resolve([]),
        new Promise((r) => setTimeout(() => r([]), 2500)),
      ])) || [];
    dealt = deal(opps);
    const table = $(".table", w);
    await new Promise((r) => setTimeout(r, reduced() ? 0 : 700));
    table.innerHTML = dealt.map((q, k) => cardBack(q, k)).join("");
    say(`${d.name}, your 3 cards are in. The wild card is spicy. 🌶️`, "wow");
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
          if (flipped === 3) {
            $(".tapHint", w).textContent =
              "Easy, stretch, wild. Do one and it counts.";
            $(".commit", w).hidden = false;
            $(".next", w).disabled = false;
            say(
              "That's your day. Do any one and a seed drops into your garden. 🌱",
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
    <span class="face front"><span class="rar">${label} · ${q.min} min</span><img src="./${["pearl", "loop", "twist"][k]}.webp" alt="" class="orb"><b>${esc(q.title)}</b></span>
  </span></div>`;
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
