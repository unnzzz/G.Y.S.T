// One big answer, several goals. People rarely state one clean goal, so what they write is split
// into separate goals, each with a few smaller goals underneath. Claude does this when it is
// available (server /api/goals); this file is the offline version, and also what runs while waiting.
import { detect, targetsFor } from "./engine.js";
import { uid } from "./store.js";

const WANT = "want|wanna|need|hope|wish|dream|plan|aim|goal|would love|'d love|'d like|would like|trying to|going to|have to|get|become|land|launch|start|build|learn|find|make|write|finish|publish|release|win|raise|move|quit|lose|run|save|buy|meet|grow|earn|be";
const VERB = new RegExp(`\\b(?:${WANT})\\b`, "i");
// "Why it matters:" style lines are context for Clover, not goals.
const CONTEXT = /^\s*(why it matters|what'?s in the way|what i'?ve tried)\s*:\s*(.*)$/i;
const SPLIT_AND =
  /,?\s+(?:and|plus|also|then|as well as)\s+(?=(?:i\s+)?(?:also\s+)?(?:want|wanna|need|hope|to\s+\w+|get|become|land|launch|start|build|learn|find|make|write|finish|publish|release|win|raise|move|quit|lose|run|save|buy|meet|grow|earn)\b)/i;
const LEAD_IN =
  /^(?:also,?\s*|and\s+|but\s+|so\s+)?(?:i\s*(?:really\s+)?(?:want|wanna|need|hope|would love|'d love|'d like|would like|have)\s*(?:to\s+)?|i(?:'m| am)\s+(?:trying|going)\s+to\s+|my\s+(?:main\s+|big\s+)?goal\s+is\s+(?:to\s+)?|to\s+)/i;

const tidy = (t) => {
  let x = t.trim().replace(LEAD_IN, "").replace(/[.!;,\s]+$/, "").trim();
  if (!x) return "";
  return x.charAt(0).toUpperCase() + x.slice(1);
};
const short = (t, n = 70) => (t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t);

// Splits free text into { goals, why, obstacle, tried }.
export function splitText(text = "") {
  const ctx = { why: "", obstacle: "", tried: "" };
  const body = [];
  for (const line of String(text).split(/\n/)) {
    const m = line.match(CONTEXT);
    if (m) {
      const k = /why/i.test(m[1]) ? "why" : /way/i.test(m[1]) ? "obstacle" : "tried";
      ctx[k] = (ctx[k] + " " + m[2]).trim();
    } else body.push(line);
  }
  const parts = body
    .join("\n")
    .split(/(?<=[.!?])\s+|\n+|;\s*/)
    .flatMap((s) => s.split(SPLIT_AND))
    // "…compatible with me, I want to start making art" is two goals.
    .flatMap((s) => s.split(/,\s+(?=(?:and\s+)?(?:i\s+(?:also\s+|really\s+)?(?:want|wanna|need|hope|would like|'d like|would love|'d love|plan)\b|i'm\s+(?:trying|going|hoping)\b|my\s+(?:other\s+)?goal\b))/i))
    .map(tidy)
    .filter((s) => s.split(/\s+/).length >= 2 && VERB.test(s));
  const seen = new Set();
  const goals = [];
  for (const p of parts) {
    const key = p.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    goals.push(p);
  }
  return { goals: goals.slice(0, 8), ...ctx };
}

// The smaller goals under one goal: define done, then the two fronts this area usually needs first.
export function smallerGoals(domain, text) {
  const t = targetsFor(domain).map((x) => x.text);
  return [`Write what "${short(text, 40).replace(/…$/, "")}" looks like when it's done`, t[0], t[1]].filter(Boolean);
}

export function goalFrom(text, extra = {}) {
  const d = detect(text);
  const domain = extra.domain || d.domain;
  return { id: uid(), text: short(text, 90), domain, sector: d.sector, steps: extra.steps || smallerGoals(domain, text), on: true, ...extra };
}

// Offline split of the whole answer.
export function goalsFromText(text) {
  const r = splitText(text);
  const goals = (r.goals.length ? r.goals : [short(String(text).trim(), 90)]).filter(Boolean).map((g) => goalFrom(g));
  if (goals[0]) goals[0].lead = true;
  return { goals, why: r.why, obstacle: r.obstacle, tried: r.tried };
}

// Which goal a given day works on: the lead goal gets every other day, the rest share the others.
export function goalForDay(profile, dayIndex) {
  const gs = (profile.goals || []).filter((g) => g.on !== false);
  if (gs.length < 2) return null;
  const lead = gs.find((g) => g.lead) || gs[0];
  const rest = gs.filter((g) => g !== lead);
  return dayIndex % 2 === 0 ? lead : rest[Math.floor(dayIndex / 2) % rest.length];
}
