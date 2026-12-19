// Clover: the mascot and the assistant. Local intent rules always work offline;
// when the server has an Anthropic key, Claude answers and proposes the same actions.
import {
  get,
  set,
  uid,
  addXP,
  XP,
  award,
  streak,
  level,
  today,
} from "./store.js";
import { detect, targetsFor, questFromText, KINDS, surface } from "./engine.js";
import { esc } from "./ui.js";

// ---------- mascot ----------
// Clover is drawn like the app's sculptures: four inflated, glossy heart leaves in the
// palette (lilac, butter, coral-peach, mint) around a pearl face. No outlines, soft light
// from the top left, so it sits next to pearl/loop/twist instead of looking like clip art.
const LEAVES = [
  { a: -45, hi: "#fbf7ff", mid: "#d4b8ff", lo: "#9d83f2" }, // lilac, top left
  { a: 45, hi: "#fffdf0", mid: "#ffe08a", lo: "#f2b552" }, // butter, top right
  { a: 135, hi: "#fff4ee", mid: "#ffb899", lo: "#ff8370" }, // peach to coral, bottom right
  { a: 225, hi: "#f2fff9", mid: "#a6e9c9", lo: "#52c296" }, // mint, bottom left
];
const HEART =
  "M0 -3C-5 -8 -25 -15 -25 -31C-25 -42 -15 -48 -6.5 -44C-3.5 -42.5 -1.2 -39.5 0 -36C1.2 -39.5 3.5 -42.5 6.5 -44C15 -48 25 -42 25 -31C25 -15 5 -8 0 -3Z";
const MOUTH = {
  happy: '<path d="M47.6 57.4q4.4 3.6 8.8 0" class="m"/>',
  talk: '<ellipse cx="52" cy="58" rx="3" ry="2.4" class="mf"/>',
  wow: '<ellipse cx="52" cy="58.6" rx="2.4" ry="3" class="mf"/>',
  think: '<path d="M48.5 58.5h7" class="m"/>',
  wink: '<path d="M47.6 57.4q4.4 3.6 8.8 0" class="m"/>',
  sleepy: '<path d="M49 58.4q3 1.8 6 0" class="m"/>',
};
export function cloverSVG(mood = "happy", size = 64) {
  const ry = mood === "wow" ? 3.6 : 3;
  const eyes =
    mood === "wink"
      ? `<ellipse cx="47" cy="51" rx="2.1" ry="${ry}" class="eye"/><path d="M54.8 51.4q2.2 -1.8 4.4 0" class="m"/>`
      : mood === "sleepy"
        ? '<path d="M44.8 51.6q2.2 1.8 4.4 0M54.8 51.6q2.2 1.8 4.4 0" class="m"/>'
        : `<g class="eyes"><ellipse cx="47" cy="51" rx="2.1" ry="${ry}" class="eye"/><ellipse cx="57" cy="51" rx="2.1" ry="${ry}" class="eye"/><circle cx="47.7" cy="49.6" r=".8" fill="#fff"/><circle cx="57.7" cy="49.6" r=".8" fill="#fff"/></g>`;
  // Gradients are written in page space and un-rotated per leaf, so light always
  // comes from the top left and the sheen runs one way across the whole clover.
  const at = (l, d) => {
    const r = (l.a * Math.PI) / 180;
    return [Math.sin(r) * d, -Math.cos(r) * d];
  };
  const defs = LEAVES.map((l, k) => {
    const [x, y] = at(l, 25);
    return `<radialGradient id="cl${k}" gradientUnits="userSpaceOnUse" gradientTransform="rotate(${-l.a})" cx="${(x - 8).toFixed(1)}" cy="${(y - 9).toFixed(1)}" r="34"><stop offset="0" stop-color="${l.hi}"/><stop offset=".5" stop-color="${l.mid}"/><stop offset="1" stop-color="${l.lo}"/></radialGradient><linearGradient id="cs${k}" gradientUnits="userSpaceOnUse" gradientTransform="rotate(${-l.a})" x1="-48" y1="-48" x2="48" y2="48"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".35" stop-color="#a9b8ff" stop-opacity=".22"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#ffc2e0" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
  }).join("");
  const leaves = LEAVES.map(
    (l, k) =>
      `<g transform="rotate(${l.a})"><path d="${HEART}" fill="url(#cl${k})"/><path d="${HEART}" fill="url(#cs${k})"/></g>`,
  ).join("");
  const gloss = LEAVES.map((l) => {
    const [x, y] = at(l, 27);
    return `<ellipse cx="${(x - 7).toFixed(1)}" cy="${(y - 8).toFixed(1)}" rx="6" ry="3.2" transform="rotate(-35 ${(x - 7).toFixed(1)} ${(y - 8).toFixed(1)})" fill="#fff" opacity=".7" filter="url(#cblur)"/>`;
  }).join("");
  return `<svg class="clover mood-${mood}" width="${size}" height="${size * 1.1}" viewBox="0 0 104 114" aria-hidden="true">
<defs>${defs}
<radialGradient id="cpearl" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#fff7e8"/><stop offset="1" stop-color="#e9dcff"/></radialGradient>
<linearGradient id="cstem" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9b8ff"/><stop offset="1" stop-color="#d4b8ff"/></linearGradient>
<filter id="cblur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.4"/></filter>
<filter id="csoft" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#2e1f47" flood-opacity=".16"/></filter></defs>
<g class="body"><path d="M53 70Q56 92 66 106" fill="none" stroke="url(#cstem)" stroke-width="6" stroke-linecap="round"/>
<g filter="url(#csoft)"><g transform="translate(52 52)">${leaves}${gloss}</g>
<circle cx="52" cy="53" r="14.5" fill="url(#cpearl)"/><ellipse cx="47" cy="45.5" rx="5" ry="2.6" fill="#fff" opacity=".9" filter="url(#cblur)"/></g>
<g fill="#ff8f86" opacity=".45"><ellipse cx="42.6" cy="56.4" rx="2.6" ry="1.5"/><ellipse cx="61.4" cy="56.4" rx="2.6" ry="1.5"/></g>
${eyes}${MOUTH[mood] || MOUTH.happy}</g></svg>`;
}

// ---------- actions ----------
export function apply(action) {
  let note = "";
  set((s) => {
    switch (action.type) {
      case "add_person": {
        const p = {
          id: uid(),
          name: action.name,
          role: action.role || "",
          where: action.where || "",
          hook: action.hook || "",
          link: /^https:\/\//.test(action.link || "") ? action.link : "",
          lastContact: Date.now(),
          warmth: 1,
          addedAt: Date.now(),
        };
        s.people.push(p);
        addXP(s, XP.person);
        if (s.people.length >= 5) award(s, "connector");
        note = `Added ${esc(p.name)} to your constellation ⭐`;
        break;
      }
      case "log_win": {
        const seed = action.seedId
          ? s.ledger.find((e) => e.id === action.seedId)
          : [...s.ledger]
              .reverse()
              .find(
                (e) =>
                  e.type === "seed" &&
                  (!action.person ||
                    (e.text || "")
                      .toLowerCase()
                      .includes(action.person.toLowerCase())),
              );
        s.ledger.push({
          id: uid(),
          type: "win",
          at: Date.now(),
          text: action.text,
          from: seed?.id || null,
          kind: seed?.kind,
        });
        if (seed?.kind)
          (s.feedback[seed.kind] ||= { done: 0, skipped: 0, wins: 0 }).wins++;
        addXP(s, XP.win);
        award(s, "first_win");
        note = seed ? `Win traced to “${esc(seed.text)}” 🌸` : "Win logged 🌸";
        break;
      }
      case "add_quest": {
        const q = questFromText(action.title, action.kind || "explore");
        if (action.why) q.why = action.why;
        if (action.steps?.length) q.steps = action.steps;
        if (action.draft) q.draft = action.draft;
        s.quests[q.id] = q;
        (s.deals[today()] ||= []).push(q.id);
        note = "Added to today's deal 🃏";
        break;
      }
      case "set_quiet":
        s.profile.quiet = !!action.on;
        note = action.on
          ? "Quiet week on. Progress is safe 🌙"
          : "Quiet week off. Welcome back ☀️";
        break;
      case "update_goal": {
        const d = detect(action.goal);
        s.profile.goal = action.goal;
        s.profile.domain = d.domain;
        s.targets = targetsFor(d.domain);
        note = "Goal updated. New targets are in 🎯";
        break;
      }
      case "add_pin":
        s.pins.push({
          id: uid(),
          sector: s.profile.sectors[0] || "career",
          wish: action.wish,
          outcome: action.outcome || "",
          obstacle: action.obstacle || "",
          plan: action.plan || "",
          img: "",
          at: Date.now(),
          evidence: [],
        });
        addXP(s, XP.pin);
        note = "Pinned to your board 📌";
        break;
    }
  });
  return note;
}

// ---------- local brain ----------
const cap = (w) => w.replace(/^./, (c) => c.toUpperCase());
function local(text) {
  const s = get();
  const t = text.trim();
  const lc = t.toLowerCase();
  const first = s.profile.name || "friend";
  const open = Object.values(s.quests).filter(
    (q) => q.status === "open" && (s.deals[today()] || []).includes(q.id),
  );

  let m;
  if (
    (m = t.match(
      /\b(?:[Mm]et|[Aa]dd|[Mm]eet)\s+([A-Z][\w'-]+(?:\s[A-Z][\w'-]+)?)(?:,?\s*(?:a|an|the)\s+([a-z][a-z ]{2,30}?))?(?:,?\s+(?:at|from|in)\s+(.+?))?[.!]?$/,
    ))
  ) {
    const [, name, role, where] = m;
    return {
      reply: `Love that. I'll keep ${name} warm for you and nudge you on day 3, 10 and 30 with a draft ready.`,
      actions: [
        { type: "add_person", name, role: role?.trim(), where: where?.trim() },
      ],
      chips: ["Draft a follow-up", "What's my next quest?"],
    };
  }
  if (
    /\b(got|heard back|replied|reply|offer|invited|accepted|selected|said yes|booked|win|lucky)\b/.test(
      lc,
    )
  ) {
    const person = s.people.find((p) =>
      lc.includes(p.name.toLowerCase().split(" ")[0]),
    );
    return {
      reply: `Something came back! 🌸 I've traced it to the seed that started it${person ? ` with ${person.name}` : ""}. That's proof the loop works. Want a follow-up quest so it compounds?`,
      actions: [{ type: "log_win", text: t, person: person?.name }],
      chips: ["Yes, give me the follow-up", "Show my garden"],
    };
  }
  if (/\b(tired|exhausted|burn|overwhelm|break|quiet week|pause)\b/.test(lc)) {
    return {
      reply: `Luck doesn't keep score, ${first}. I can switch on a quiet week: no deals, streak protected, progress safe. Or I can give you one 5-minute card only.`,
      actions: [],
      chips: ["Turn on quiet week", "Just one easy card"],
    };
  }
  if (/turn on quiet week/.test(lc))
    return {
      reply: "Done. Rest is part of the game. I'll be here when you're back.",
      actions: [{ type: "set_quiet", on: true }],
    };
  if (
    (m = t.match(
      /\b(?:my (?:new )?goal is|i want to be(?:come)?|i want to)\s+(.+)/i,
    )) &&
    !/\b(quest|card)\b/.test(lc)
  ) {
    const goal = cap(m[1].replace(/[.!]$/, ""));
    return {
      reply: `${goal}. Noted. I'll break it into luck targets and re-rank tomorrow's deal around it.`,
      actions: [{ type: "update_goal", goal }],
      chips: ["Show my targets", "Pin it to my board"],
    };
  }
  if (/\b(draft|write|email|message|dm)\b/.test(lc)) {
    const to = (t.match(/\bto\s+([A-Z][a-z]+)/) || [])[1];
    const p = s.people.find((x) => x.name.startsWith(to || "~"));
    const draft = `Hi ${to || "[name]"}, ${p?.where ? `great to meet at ${p.where}. ` : ""}I'm working on ${s.profile.goal?.toLowerCase() || "something new"} and thought of you${p?.hook ? ` because of ${p.hook}` : ""}. Would you be open to a quick 15-minute chat this month? ${s.profile.name}`;
    return {
      reply: `Here's a short one. You hit send from your own app, always.\n\n“${draft}”`,
      actions: [],
      chips: ["Make it shorter", "Make it bolder"],
      draft,
    };
  }
  if (/\b(easier|smaller|too hard|scared|nervous)\b/.test(lc))
    return {
      reply:
        "Totally fair. Smallest version: open the draft, change one word, and save it. That still counts as a seed. Want me to swap your stretch card for an easy one?",
      actions: [],
      chips: ["Swap my stretch card"],
      reroll: "stretch",
    };
  if (/\b(harder|bolder|spicy|spicier|chaos)\b/.test(lc))
    return {
      reply: "Ooh. Turning up the heat. 🔥 I'll deal you a spicier wild card.",
      actions: [],
      reroll: "wild",
    };
  if (/\b(how am i doing|progress|stats|score|streak)\b/.test(lc)) {
    const sf = surface();
    const lv = level();
    const wins = s.ledger.filter((e) => e.type === "win").length;
    return {
      reply: `You're level ${lv.index} (${lv.name}), ${lv.toNext} XP to ${lv.next || "the top"}. Streak: ${streak()} days ☀️. Seeds this month: ${sf.total} across ${sf.channels} channels, ${wins} win${wins === 1 ? "" : "s"}. Luck surface: ${sf.score}/100.${sf.channels < 3 ? " Try a new kind of quest to widen it." : ""}`,
      actions: [],
      chips: ["What should I do next?"],
    };
  }
  if (
    /\b(quest|what should i do|next|idea|bored|give me|one easy card|follow-up)\b/.test(
      lc,
    )
  ) {
    if (open[0])
      return {
        reply: `Start with “${open[0].title}”. It takes about ${open[0].min} minutes and the prep is ready. Tap it on Today. Want something different instead?`,
        actions: [],
        chips: ["Something different", "Make it easier"],
      };
    const title = /follow-up/.test(lc)
      ? "Send a thank-you and ask “who else should I talk to?”"
      : `Tell one person this week that you're working on ${s.profile.goal?.toLowerCase() || "your goal"}`;
    return {
      reply: `Here's one: “${title}”. Adding it to today.`,
      actions: [{ type: "add_quest", title, kind: "follow" }],
    };
  }
  if (
    /\b(library|museum|uni|university|free event|events near|local event)/.test(
      lc,
    )
  )
    return {
      reply: `Libraries, museums and unis are luck goldmines: free talks, screenings, workshops, and the people who run them. Add their public calendar in Profile → Local calendars and I'll mix their events into your deal, tagged Free or Paid. Tip: library and museum calendars usually have an “iCal” or “Subscribe” link.`,
      actions: [],
      chips: ["What should I do next?"],
    };
  if (/something different/.test(lc))
    return {
      reply: "Shuffling a fresh easy card for you. 🃏",
      actions: [],
      reroll: "easy",
    };
  if (/\b(dream|vision|manifest|pin)\b/.test(lc))
    return {
      reply:
        "Let's make it manifest, not just wished. Open Board, add a pin and I'll flip it into a WOOP plan: wish, outcome, obstacle, if-then.",
      actions: [],
      chips: ["Open my board"],
    };
  if (/\b(hi|hey|hello|yo)\b/.test(lc))
    return {
      reply: `Hey ${first}! 🍀 Your deal is ${open.length ? `waiting: ${open.length} card${open.length > 1 ? "s" : ""} open` : "all done for today, legend"}. Ask me anything: drafts, ideas, logging a win or a person you met.`,
      actions: [],
      chips: ["What should I do next?", "I met someone", "How am I doing?"],
    };
  if (/i met someone/.test(lc))
    return {
      reply:
        "Tell me like this: “Met Maya, an editor, at the film night.” I'll file her and set the follow-ups.",
      actions: [],
    };
  return {
    reply: `Here's how I'd think about it, ${first}: luck = more rooms × more asks × more follow-through. Pick the smallest action that touches one of those today. I can draft it, find an event, or log something that came back.`,
    actions: [],
    chips: ["Draft a message", "What should I do next?", "Log a win"],
  };
}

let remote = null;
export async function aiStatus() {
  if (remote !== null) return remote;
  try {
    const r = await fetch(apiBase() + "/api/status", {
      signal: AbortSignal.timeout(2500),
    });
    remote = (await r.json()).ai === true;
  } catch {
    remote = false;
  }
  return remote;
}
export const apiBase = () => import.meta.env.VITE_GYST_API || "";

function context() {
  const s = get();
  const open = (s.deals[today()] || [])
    .map((id) => s.quests[id])
    .filter(Boolean);
  return {
    name: s.profile.name,
    goal: s.profile.goal,
    sectors: s.profile.sectors,
    stage: s.profile.stage,
    boldness: s.profile.boldness,
    minutes: s.profile.minutes,
    city: s.profile.city,
    targets: s.targets.filter((t) => t.on).map((t) => t.text),
    today: open.map((q) => ({
      title: q.title,
      kind: q.kind,
      diff: q.diff,
      status: q.status,
    })),
    people: s.people.slice(-15).map((p) => ({
      name: p.name,
      role: p.role,
      where: p.where,
      hook: p.hook,
    })),
    recent: s.ledger.slice(-12).map((e) => ({
      type: e.type,
      text: e.text,
      at: new Date(e.at).toISOString().slice(0, 10),
    })),
    streak: streak(),
  };
}

export async function ask(text) {
  const s = get();
  const history = s.chat.slice(-10).map((m) => ({
    role: m.from === "me" ? "user" : "assistant",
    content: m.text,
  }));
  if (await aiStatus()) {
    try {
      const r = await fetch(apiBase() + "/api/clover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history, context: context() }),
        signal: AbortSignal.timeout(30000),
      });
      if (r.ok) {
        const out = await r.json();
        if (out.reply) return { ...out, ai: true };
      }
    } catch {}
  }
  return local(text);
}

// Short reactions used across the app.
export const LINES = {
  dealt: [
    "Your 3 cards are in. The wild card is spicy. 🌶️",
    "Fresh deal. One of these has your name on it.",
    "Cards are in. Small moves, big odds.",
  ],
  done: [
    "Asked. That's the whole game.",
    "Seed planted. 🌱",
    "Look at you, making luck.",
    "That's how it compounds.",
  ],
  skip: [
    "No stress. Luck doesn't keep score.",
    "Swapped. Here's another angle.",
  ],
};
export const line = (k) =>
  LINES[k][Math.floor(Math.random() * LINES[k].length)];
export { KINDS };
