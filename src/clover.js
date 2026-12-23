// Clover: the mascot and the assistant. Local intent rules always work offline;
// when the server has an Anthropic key, Claude answers and proposes the same actions.
import { bumpTest } from "./library.js";
import { streak } from "./streaks.js";
import { setRest } from "./plan.js";
import { autoBold } from "./engine.js";
import {
  get,
  set,
  uid,
  addXP,
  XP,
  award,
  level,
  today,
} from "./store.js";
import { detect, targetsFor, questFromText, KINDS, surface } from "./engine.js";
import { esc } from "./ui.js";

// ---------- mascot ----------
const MOUTH = {
  happy: '<path d="M44 66q8 7 16 0" class="m"/>',
  talk: '<ellipse cx="52" cy="67" rx="5" ry="4" class="mf"/>',
  wow: '<ellipse cx="52" cy="68" rx="4" ry="5" class="mf"/>',
  think: '<path d="M46 68h11" class="m"/>',
  wink: '<path d="M44 66q8 7 16 0" class="m"/>',
  sleepy: '<path d="M47 68q5 3 10 0" class="m"/>',
};
export function cloverSVG(mood = "happy", size = 64) {
  const eyes =
    mood === "wink"
      ? '<ellipse cx="40" cy="56" rx="3.4" ry="4.6" class="eye"/><path d="M60 56q4-3 8 0" class="m"/>'
      : mood === "sleepy"
        ? '<path d="M36 57q4 3 8 0M60 57q4 3 8 0" class="m"/>'
        : `<g class="eyes"><ellipse cx="40" cy="56" rx="3.6" ry="${mood === "wow" ? 5.6 : 4.8}" class="eye"/><ellipse cx="64" cy="56" rx="3.6" ry="${mood === "wow" ? 5.6 : 4.8}" class="eye"/><circle cx="41.2" cy="54.2" r="1.3" fill="#fff"/><circle cx="65.2" cy="54.2" r="1.3" fill="#fff"/></g>`;
  return `<svg class="clover mood-${mood}" width="${size}" height="${size * 1.1}" viewBox="0 0 104 114" aria-hidden="true">
<defs><radialGradient id="cg" cx=".48" cy=".45" r=".6"><stop stop-color="#fbffe8"/><stop offset=".28" stop-color="#d9ffc1"/><stop offset=".53" stop-color="#8bf6ba"/><stop offset=".75" stop-color="#60dcbd"/><stop offset=".9" stop-color="#8cb8f0"/><stop offset="1" stop-color="#b695fa"/></radialGradient>
<linearGradient id="cr" x2=".28" y2="1"><stop stop-color="#d4ffb9"/><stop offset=".43" stop-color="#76edc2"/><stop offset="1" stop-color="#957bea"/></linearGradient>
<linearGradient id="cs" x2=".44" y2=".9"><stop stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
<g class="body"><path d="M52 55Q60 99 39 109" fill="none" stroke="url(#cr)" stroke-width="8" stroke-linecap="round"/>
<path d="M52 29C54 14 59 2 73 3C84 4 89 13 86 22C96 19 103 29 101 38Q99 49 75 51C92 53 102 58 101 71C100 82 92 87 82 85C85 95 75 101 66 98C58 96 53 87 51 72C49 87 43 99 31 98C22 97 16 90 18 81C7 83 2 75 3 66Q5 53 28 50C10 48 1 42 3 29C4 20 13 14 23 17C21 6 30 1 39 4C49 7 51 20 52 29Z" fill="url(#cg)" stroke="url(#cr)" stroke-width="2"/>
<path d="M9 35C6 25 15 19 23 21C17 23 13 28 9 35ZM58 24C60 7 75 1 81 13Q68 7 58 24Z" fill="url(#cs)"/>
<g fill="#ff989f" opacity=".8"><ellipse cx="29" cy="64" rx="6" ry="3.4"/><ellipse cx="75" cy="64" rx="6" ry="3.4"/></g>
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
        note = `Added ${esc(p.name)} to your constellation`;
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
          personId: action.personId || null,
        });
        if (seed?.kind)
          (s.feedback[seed.kind] ||= { done: 0, skipped: 0, wins: 0 }).wins++;
        if (seed?.questId) bumpTest(s, s.quests[seed.questId]?.channelId, "convos");
        addXP(s, XP.win);
        award(s, "first_win");
        note = seed ? `Win traced to “${esc(seed.text)}”` : "Win logged";
        break;
      }
      case "add_quest": {
        const q = questFromText(action.title, action.kind || "explore");
        if (action.why) q.why = action.why;
        if (action.steps?.length) q.steps = action.steps;
        if (action.draft) q.draft = action.draft;
        s.quests[q.id] = q;
        (s.deals[today()] ||= []).push(q.id);
        note = "Added to today's deal";
        break;
      }
      case "set_rest_today":
        (s.restDates ||= {})[today()] = true;
        note = "Rest day on. Your streak is safe";
        break;
      case "update_goal": {
        const d = detect(action.goal);
        s.profile.goal = action.goal;
        s.profile.domain = d.domain;
        s.targets = targetsFor(d.domain);
        note = "Goal updated. New targets are in";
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
        note = "Pinned to your board";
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
      reply: `Something came back! I've traced it to the seed that started it${person ? ` with ${person.name}` : ""}. That's proof the loop works. Want a follow-up quest so it compounds?`,
      actions: [{ type: "log_win", text: t, person: person?.name }],
      chips: ["Yes, give me the follow-up", "Show my garden"],
    };
  }
  if (/\b(tired|exhausted|burn|overwhelm|break|rest day|pause)\b/.test(lc)) {
    return {
      reply: `Luck doesn't keep score, ${first}. I can make today a rest day: no quests, just your vision board, and your streak stays safe. Or I can give you one 5-minute card only.`,
      actions: [],
      chips: ["Make today a rest day", "Just one easy card"],
    };
  }
  if (/make today a rest day/.test(lc))
    return {
      reply: "Done. Rest is part of the game. I'll be here tomorrow.",
      actions: [{ type: "set_rest_today" }],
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
      reply: "Ooh. Turning up the heat. I'll deal you a spicier wild card.",
      actions: [],
      reroll: "wild",
    };
  if (/\b(how am i doing|progress|stats|score|streak)\b/.test(lc)) {
    const sf = surface();
    const lv = level();
    const wins = s.ledger.filter((e) => e.type === "win").length;
    return {
      reply: `You're level ${lv.index} (${lv.name}), ${lv.toNext} XP to ${lv.next || "the top"}. Streak: ${streak()} day${streak() === 1 ? "" : "s"}. Seeds this month: ${sf.total} across ${sf.channels} channels, ${wins} win${wins === 1 ? "" : "s"}. Luck surface: ${sf.score}/100.${sf.channels < 3 ? " Try a new kind of quest to widen it." : ""}`,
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
      reply: `Libraries, museums and unis are luck goldmines: free talks, screenings, workshops, and the people who run them. I already search events near you. If you have a calendar of your own, add it in Settings → Connections and I'll mix their events into your deal, tagged Free or Paid. Tip: library and museum calendars usually have an “iCal” or “Subscribe” link.`,
      actions: [],
      chips: ["What should I do next?"],
    };
  if (/something different/.test(lc))
    return {
      reply: "Shuffling a fresh easy card for you.",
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
      reply: `Hey ${first}! Your deal is ${open.length ? `waiting: ${open.length} card${open.length > 1 ? "s" : ""} open` : "all done for today, legend"}. Ask me anything: drafts, ideas, logging a win or a person you met.`,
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
  // Someone who chose "Use GYST without AI" never has anything sent to an AI provider.
  if (get().profile.aiConsent === false) return false;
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
    desire: s.profile.desire,
    sectors: s.profile.sectors,
    stage: s.profile.stage,
    boldness: Math.round(autoBold(s)),
    minutes: s.profile.minutes,
    city: s.profile.city,
    timeline: s.profile.timeline,
    triedAlready: s.profile.tried,
    stuckOn: s.profile.stuck,
    hoursPerWeek: s.profile.hoursWeek,
    budget: s.profile.budget,
    gear: s.profile.gear,
    proof: s.profile.proof,
    lane: s.profile.lane,
    comfort: s.profile.comfort,
    travel: s.profile.travel,
    radiusMiles: s.profile.radius,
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
    "Today's quests are in. The wild one is spicy.",
    "Fresh deal. One of these has your name on it.",
    "Cards are in. Small moves, big odds.",
  ],
  done: [
    "Asked. That's the whole game.",
    "Seed planted.",
    "Look at you, making luck.",
    "That's how it compounds.",
  ],
  skip: [
    "No stress. Luck doesn't keep score.",
    "Swapped. Here's another angle.",
  ],
};
export const line = (k) => {
  const tone = get().profile.tone;
  const v = tone && TONE_LINES[k]?.[tone];
  const list = v || LINES[k];
  return list[Math.floor(Math.random() * list.length)];
};
const TONE_LINES = {
  dealt: {
    gentle: ["Here's today. Pick whatever feels doable.", "A few gentle doors to knock on today.", "No rush. One of these is enough."],
    straight: ["Today's quests.", "Five quests. Do one.", "Here's what to do today."],
  },
  done: {
    gentle: ["That counts. Proud of you.", "Seed planted. Well done.", "Lovely. That's how it grows."],
    straight: ["Done.", "Logged.", "Good. Next."],
  },
  skip: {
    gentle: ["No stress. Here's another one.", "Swapped. Go easy on yourself."],
    straight: ["Swapped.", "Here's another."],
  },
};
export { KINDS };
