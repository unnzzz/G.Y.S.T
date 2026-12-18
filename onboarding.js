import { travelFields, wireTravel } from "./events.js";
import { domain, splitGoals, stageOf, stages, plan } from "./intelligence";
import {
  createIcons,
  ArrowRight,
  ChevronLeft,
  X,
  Mic,
  Square,
  Check,
  Plus,
  LockKeyhole,
  Sparkles,
  Pencil,
  Clock3,
  MapPin,
} from "lucide";
import "./onboarding.css";
const icon = (n) => `<i data-lucide="${n}"></i>`;
const paint = () =>
  createIcons({
    icons: {
      ArrowRight,
      ChevronLeft,
      X,
      Mic,
      Square,
      Check,
      Plus,
      LockKeyhole,
      Sparkles,
      Pencil,
      Clock3,
      MapPin,
    },
  });
const safe = (t) =>
  String(t ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export function dictation(root) {
  const mic = root.querySelector(".speak"),
    input = root.querySelector("textarea");
  const Recognition =
    location.protocol === "capacitor:"
      ? null
      : window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!mic || !Recognition) {
    mic?.remove();
    return () => {};
  }
  let listener;
  const stop = () => {
    listener?.abort();
    listener = null;
    mic.innerHTML = icon("mic");
    mic.setAttribute("aria-pressed", "false");
    paint();
  };
  mic.onclick = () => {
    if (listener) {
      stop();
      return;
    }
    if (
      !sessionStorage.cloverSpeech &&
      !confirm(
        "Use voice input? Your browser may send audio to its speech service. Review the text before continuing.",
      )
    )
      return;
    sessionStorage.cloverSpeech = "yes";
    const rec = (listener = new Recognition());
    const hint = root.querySelector(".voiceHint");
    rec.lang = navigator.language;
    rec.onresult = (e) => {
      if (rec !== listener) return;
      input.value = (input.value + " " + e.results[0][0].transcript)
        .trim()
        .slice(0, input.maxLength > 0 ? input.maxLength : 640);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    };
    rec.onerror = () => {
      if (rec === listener)
        hint.textContent =
          "Voice unavailable. Type your answer or use keyboard dictation.";
    };
    rec.onend = () => {
      if (rec === listener) stop();
    };
    mic.innerHTML = icon("square");
    mic.setAttribute("aria-pressed", "true");
    paint();
    try {
      rec.start();
    } catch {
      stop();
      hint.textContent = "Use your keyboard to dictate or type.";
    }
  };
  return stop;
}
const labels = [
  "Your ambitions",
  "Experience",
  "Focus",
  "Daily pace",
  "First look",
];
const ideas = [
  "Direct a film",
  "Find a new job",
  "Make friends",
  "Start a business",
  "Save money",
  "I’m not sure yet",
];
export const companion =
  '<span class="companion" aria-hidden="true"><span class="eyes"><i></i><i></i></span><span class="smile"></span></span>';
const gentle = matchMedia("(prefers-reduced-motion: reduce)");
function delight(buddy) {
  if (gentle.matches) return;
  buddy.animate(
    [
      { transform: "scale(1)" },
      { transform: "scale(1.11,.89) translateY(3px)", offset: 0.18 },
      {
        transform: "translateY(-10px) rotate(9deg) scale(.96,1.04)",
        offset: 0.52,
      },
      { transform: "scale(1)" },
    ],
    { duration: 495, easing: "ease-out" },
  );
  buddy
    .querySelector(".companion")
    .animate(
      [
        { rotate: "-6deg" },
        { rotate: "14deg", offset: 0.45 },
        { rotate: "-10deg", offset: 0.78 },
        { rotate: "-6deg" },
      ],
      { duration: 560, easing: "ease-in-out" },
    );
  const eye = buddy.querySelector(".eyes i:last-child");
  eye.animate([{ scale: "1 1" }, { scale: "1 .12" }, { scale: "1 1" }], {
    duration: 320,
  });
}

export function onboard(root, { existing, seed, data, date, finish, cancel }) {
  const p = { time: 30, comfort: 2, name: "", city: "", ...existing };
  let previous = 0,
    index = 0,
    goals = existing?.goals || [],
    entry = seed || goals.join("\n") || p.goal || "",
    path = [],
    stop = () => {},
    profile;

  let selected = p.goal,
    stage = p.stage,
    focus = p.focus || "",
    info = domain(selected || "");
  const option = (text, v, chosen) =>
    `<button type="button" class="pick" data-answer="${safe(v)}" aria-pressed="${chosen}"><span>${safe(text)}</span>${icon(chosen ? "check" : "arrow-right")}</button>`;
  const chips = (options, k, val) =>
    `<div class="chips">${options.map(([value, text]) => `<button type="button" data-${k}="${safe(value)}" aria-pressed="${String(value) === String(val)}">${safe(text)}</button>`).join("")}</div>`;
  const next = (label = "Continue") =>
    `<button class="btn proceed">${label} ${icon("arrow-right")}</button>`;
  const heading = (a, b) =>
    `<div class="identity"><button type="button" class="buddy" aria-label="Say hi to Clover" data-wave>${companion}</button><p class="speech" aria-live="polite">${b}</p></div><h1 tabindex="-1">${a}</h1>`;
  function go(n) {
    path.push(index);
    index = n;
    draw();
  }
  function choose(g) {
    if (selected !== g || stage == null) {
      const old = data.savedGoals?.find((x) => x.goal === g)?.p;
      stage = old?.stage ?? stageOf(g);
      focus = old?.focus || "";
    }
    selected = g;
    info = domain(g);
    if (info.key === "explore") {
      stage = stage ?? 3;
      go(1);
    } else go(stageOf(g) !== null ? 2 : 1);
  }
  function draw(back = false) {
    stop();
    let html = "",
      progress = Math.max(0, index);
    if (index === 0) {
      html =
        heading(
          "What would you love<br>to <em>make happen?</em>",
          "Hi, I’m Clover. Tell me what you’re after. I’ll find three ways to improve your odds.",
        ) +
        `<div class="say"><textarea aria-label="Your ambitions" name="goal" maxlength="480" rows="3" placeholder="I’d love to…">${safe(entry)}</textarea><button type="button" aria-label="Dictate ambitions" class="speak">${icon("mic")}</button></div><div class="voiceHint">One ambition per line, or pick a few below.</div><div class="ideas">${ideas.map((t) => `<button type="button" data-idea="${t}">${icon("plus")}${t}</button>`).join("")}</div>` +
        next("Let’s go");
    } else if (index === -1) {
      html =
        heading(
          "Which one comes <em>first?</em>",
          "Pick one ambition for today’s quests. I’ll keep the others for later.",
        ) + goals.map((g, i) => option(g, i, g === selected)).join("");
    } else if (index === 1) {
      html =
        heading(
          info.key === "explore"
            ? "What sounds <em>interesting?</em>"
            : "Where are you <em>starting?</em>",
          info.key === "explore"
            ? "No big commitment. Pick something you’re curious about today."
            : "Let’s build on what you’ve done. Your focus is “" +
                safe(selected) +
                "”.",
        ) +
        stages(info.key)
          .map((v, i) => option(v, i, i === stage))
          .join("");
    } else if (index === 2) {
      html =
        heading(
          "What would help <em>most?</em>",
          stageOf(selected) !== null
            ? "I spotted a clue about your experience. Check my read below."
            : stage >= 2
              ? "You’ve got a foundation. Let’s find the next opening."
              : "Let’s pick one thing that would make a real difference.",
        ) +
        (stageOf(selected) !== null
          ? `<label class="inferred">Experience<select name="stage">${stages(
              info.key,
            )
              .map(
                (s, i) =>
                  `<option value="${i}" ${i === stage ? "selected" : ""}>${s}</option>`,
              )
              .join("")}</select></label>`
          : "") +
        info.options.map((v) => option(v, v, v === focus)).join("") +
        `<div class="custom"><input name="custom" aria-label="Another priority" placeholder="Something else…" maxlength="100" value="${safe(info.options.includes(focus) ? "" : focus)}"><button aria-label="Use my answer">${icon("arrow-right")}</button></div>`;
    } else if (index === 3) {
      html =
        heading(
          "How much room <em>today?</em>",
          "I’ll plan around “" + safe(focus) + "”. You set the pace.",
        ) +
        "<h3>Daily time budget</h3>" +
        chips(
          [
            [10, "10 min"],
            [15, "15 min"],
            [30, "30 min"],
            [60, "60 min"],
          ],
          "time",
          p.time,
        ) +
        "<h3>Reaching out to people</h3>" +
        chips(
          [
            [1, "Ease me in"],
            [2, "A little push"],
            [3, "Challenge me"],
          ],
          "comfort",
          p.comfort,
        ) +
        `<div class="pair"><label>First name · optional<input maxlength="60" name="name" autocomplete="given-name" placeholder="Your name" value="${safe(p.name)}"></label><label>City · optional<input maxlength="80" name="city" autocomplete="address-level2" placeholder="Local ideas" value="${safe(p.city)}"></label></div>` +
        travelFields(p) +
        next("Preview my plan");
    } else {
      const targets = [...new Set([focus, ...info.options])].join("\n");
      profile = {
        ...p,
        goal: selected,
        goals,
        stage,
        focus,
        sector: info.sector,
        targets,
      };
      const prior = [
        { p: existing, cards: data.plans[date], date },
        ...(data.savedGoals || []),
      ].find(
        (x) =>
          x.cards &&
          x.date === date &&
          x.p?.goal === profile.goal &&
          [
            "stage",
            "focus",
            "comfort",
            "city",
            "time",
            "travel",
            "miles",
          ].every((k) => String(x.p[k]) === String(profile[k])),
      );
      const first =
        (prior?.cards[0]?.version && prior.cards[0]) ||
        plan(profile, data, date)[0];
      html =
        heading(
          "Here’s your <em>first move.</em>",
          "You’re in. I’ve lined up three quests for “" +
            safe(selected) +
            "”. Try this one first.",
        ) +
        `<div class="revealCard c0"><img src="/pearl.webp" alt=""><div class="tag">Easy win · ${first.min} min</div><h3>${safe(first.title)}</h3><small>${safe([first.who, first.where].filter(Boolean).join(" · "))}</small><p>${safe(first.prep)}</p></div>
 <div class="reason"><b>Why this one?</b> ${safe(first.why)}</div><button type="button" data-change class="summary">${icon("pencil")}${safe(focus)} · ${p.time} min a day</button>` +
        next(existing ? "Save my plan" : "Deal my cards");
    }
    root.innerHTML = `<div class="onboard step${index}"><div class="obHead"><button type="button" aria-label="Back" data-back>${icon("chevron-left")}</button><div class="journey"><div class="trackLabel">${labels[progress]}<span>${progress + 1} / 5</span></div><div class="meter" role="progressbar" aria-valuenow="${progress + 1}" aria-valuemin="0" aria-valuemax="5" aria-label="Onboarding"><i style="--from:${previous / 5};--to:${(progress + 1) / 5}"></i></div></div><button type="button" data-exit aria-label="Exit setup">${icon("x")}</button></div>
 <form class="obForm ${back ? "reverse" : ""}">${html}<div role="alert"></div><small class="private">${icon("lock-keyhole")} Saved on this device · ${existing ? "Your ledger stays intact" : "No account needed"}</small></form></div>`;
    paint();
    const body = root.querySelector(".onboard"),
      form = root.querySelector("form");
    if (form.elements.travel) wireTravel(form);
    previous = progress + 1;
    const buddy = form.querySelector(".buddy"),
      speech = form.querySelector(".speech");
    const words = speech.textContent;
    const say = (text) => {
      speech.textContent = text;
      delight(buddy);
    };
    body.onpointermove = (e) => {
      if (gentle.matches || e.pointerType === "touch") return;
      const rect = buddy.getBoundingClientRect();
      buddy.querySelector(".eyes").style.transform =
        "translate(" +
        Math.max(-4, Math.min(4, (e.clientX - rect.left - 35) * 0.015)) +
        "px," +
        Math.max(-3, Math.min(3, (e.clientY - rect.top - 35) * 0.01)) +
        "px)";
    };
    if (index === 4 && !back) {
      delight(buddy);
      if (!gentle.matches) {
        const card = form.querySelector(".revealCard");
        for (let j = 0; j < 12; j++) {
          const dot = document.createElement("i");
          dot.className = "sparkle c" + (j % 3);
          const a = j * 2.4;
          card.append(dot);
          dot.animate(
            [
              { opacity: 0 },
              { opacity: 1, offset: 0.25 },
              {
                opacity: 0,
                transform:
                  "translate(" +
                  Math.cos(a) * 100 +
                  "px," +
                  Math.sin(a) * 85 +
                  "px) rotate(165deg)",
              },
            ],
            { delay: 230, duration: 720 + j * 23, easing: "ease-out" },
          ).onfinish = () => dot.remove();
        }
      }
    }
    const input = form.querySelector("textarea"),
      error = form.querySelector("[role=alert]");
    const sync = () => {
      if (input) {
        entry = input.value;
        const lines = entry.split("\n");
        form
          .querySelectorAll("[data-idea]")
          .forEach((b) =>
            b.setAttribute("aria-pressed", lines.includes(b.dataset.idea)),
          );
      }
      for (const k of ["name", "city", "travel"])
        if (form.elements[k]) p[k] = form.elements[k].value.trim();
      if (form.elements.miles) {
        p.miles = Number(form.elements.miles.value) || 25;
        if (p.city !== existing?.city || p.travel === "online") delete p.origin;
      }
      if (form.elements.stage) stage = Number(form.elements.stage.value);
    };
    sync();
    form.oninput = sync;
    stop = dictation(form);
    body.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const a = b.dataset;
      sync();
      if ("wave" in a) {
        say(
          speech.textContent === words
            ? "I’m on your side. You can always go back and change your answers."
            : words,
        );
        return;
      }
      if ("exit" in a || ("back" in a && !path.length)) {
        stop();
        cancel();
        return;
      }
      if ("back" in a) {
        index = path.pop();
        draw(true);
        return;
      }
      if ("change" in a) {
        index = path.pop();
        draw(true);
        return;
      }
      if (a.idea) {
        const values = entry.split("\n").filter(Boolean);
        input.value = (
          values.includes(a.idea)
            ? values.filter((v) => v !== a.idea)
            : [...values, a.idea]
        ).join("\n");
        sync();
        error.textContent = "";
        say(
          !entry
            ? words
            : entry.includes("\n")
              ? "Big plans! Keep them all and pick a focus for today."
              : domain(entry).key === "explore"
                ? "No pressure. Let’s try something and see what sticks."
                : "Got it. We’ll find a concrete first step together.",
        );
      }
      if (a.answer !== undefined) {
        const advance = () => {
          if (!form.isConnected) return;
          if (index === -1) choose(goals[Number(a.answer)]);
          else if (index === 1) {
            stage = Number(a.answer);
            if (info.key === "explore") {
              focus = info.options[stage];
              go(3);
            } else go(2);
          } else {
            focus = a.answer;
            go(3);
          }
        };
        if (gentle.matches) advance();
        else {
          form.inert = true;
          b.setAttribute("aria-pressed", "true");
          b.querySelector("svg").outerHTML = "<span>✓</span>";
          delight(buddy);
          setTimeout(advance, 235);
        }
        return;
      }
      for (const k of ["time", "comfort"])
        if (a[k]) {
          p[k] = Number(a[k]);
          say(
            k === "time"
              ? p.time +
                  " minutes. Your first quest will take about " +
                  Math.floor(p.time / 6) +
                  " minutes."
              : [
                  "",
                  "We’ll start with something you can do solo.",
                  "I’ll mix familiar moves with one stretch.",
                  "Let’s give you a reason to reach out.",
                ][p.comfort],
          );
          form
            .querySelectorAll("[data-" + k + "]")
            .forEach((x) => x.setAttribute("aria-pressed", x === b));
        }
    };
    form.onsubmit = (e) => {
      e.preventDefault();
      sync();
      if (index === 0) {
        if (!entry.trim()) {
          error.textContent = "Pick an idea or tell me what’s on your mind.";
          input.focus();
          return;
        }
        goals = splitGoals(entry);
        if (goals.length > 6) {
          error.textContent = "Choose up to six ambitions for now.";
          return;
        }
        if (!goals.length) {
          error.textContent = "Tell me one thing you’re curious about.";
          return;
        }
        if (goals.length > 1) go(-1);
        else choose(goals[0]);
      } else if (index === 2) {
        focus = form.elements.custom.value.trim();
        if (!focus) {
          error.textContent = "Choose a priority or write your own.";
          return;
        }
        go(3);
      } else if (index === 3) go(4);
      else if (index === 4) {
        stop();
        finish(profile);
      }
    };
    form.querySelector("h1").focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  draw();
  return () => stop();
}
