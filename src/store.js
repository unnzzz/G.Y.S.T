// Local-first state. Everything lives on the device; export/delete from Profile.
const KEY = "gyst.v2";

export const LEVELS = [
  { name: "Seed", at: 0 },
  { name: "Sprout", at: 60 },
  { name: "Seedling", at: 160 },
  { name: "Bloom", at: 340 },
  { name: "Four-leaf", at: 620 },
  { name: "Lucky star", at: 1000 },
  { name: "Luck engine", at: 1600 },
];

export const XP = {
  easy: 10,
  stretch: 25,
  wild: 50,
  question: 5,
  checkin: 5,
  win: 40,
  person: 5,
  pin: 5,
};

const blank = () => ({
  version: 2,
  createdAt: Date.now(),
  onboarded: false,
  profile: {
    name: "",
    sectors: [],
    goal: "",
    desire: "",
    goals: [],
    domain: "general",
    stage: 1,
    boldness: 2,
    minutes: 15,
    city: "",
    travel: "transit",
    // Luckmaxxing intake: what Clover knows about you before it plans anything.
    timeline: "", // when you want the goal by
    tried: [], // what you have already tried
    traction: "", // what got traction or flopped
    stuck: "", // ideas | building | outreach | closing
    hoursWeek: "", // time you can give per week
    budget: "", // free | low | mid | open
    gear: [], // phone, laptop, camera, studio, car
    proof: "", // portfolio, credentials, past wins
    lane: "", // niche inside the goal
    comfort: "", // rooms | one | online
    radius: "15", // miles you will travel
    deliverAt: "08:00",
    quiet: false,
    done: [], // milestone ids already done on the path
    circle: [], // who is already around: mentor, peers, gate, audience
    link: "", // optional portfolio or profile link
  },
  targets: [],
  deals: {}, // date -> [questId]
  quests: {}, // id -> quest
  ledger: [], // {id, type: seed|win|answer|checkin|rest, at, questId?, personId?, text, xp, from?}
  people: [],
  pins: [],
  answers: {}, // date -> {q, a}
  checkins: {}, // date -> {done, feel, met}
  chat: [],
  xp: 0,
  restTokens: 2,
  badges: [],
  feedback: {}, // kind -> {done, skipped, wins}
  ratings: {}, // quest url or id -> great | meh | wrong
  ratingLog: [], // {v, kind, host, niche, at}
  snoozed: {}, // quest url or id -> day it comes back
  pausedUntil: null, // whole app paused until this day
  lowDay: {}, // day -> {swapped: [{from, to}]}
  lastLetter: 0,
  networks: {}, // source -> {at, count} or GitHub details
  tests: [], // 3-week channel tests: {id, chId, name, start, attempts, convos, endedAt?, result?}
});

let state = load();
const subs = new Set();

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && raw.version === 2)
      return {
        ...blank(),
        ...raw,
        profile: { ...blank().profile, ...raw.profile },
      };
  } catch {}
  return blank();
}

export const get = () => state;
export function set(fn) {
  let next;
  if (typeof fn === "function") {
    const draft = structuredClone(state);
    next = fn(draft) || draft;
  } else next = { ...state, ...fn };
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage is full (usually from photos). Keep working in memory and tell the app once.
    window.dispatchEvent(new CustomEvent("gyst:storage-full"));
  }
  subs.forEach((f) => f(state));
}
export const subscribe = (f) => (subs.add(f), () => subs.delete(f));
export function reset() {
  localStorage.removeItem(KEY);
  state = blank();
  subs.forEach((f) => f(state));
}
export const exportData = () => JSON.stringify(state, null, 2);

export const uid = () =>
  Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
export const today = (d = new Date()) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
};
export const daysAgo = (n) => today(new Date(Date.now() - n * 86400000));

export function level(xp = state.xp) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].at) i++;
  const cur = LEVELS[i],
    next = LEVELS[i + 1];
  return {
    index: i + 1,
    name: cur.name,
    next: next?.name,
    progress: next ? (xp - cur.at) / (next.at - cur.at) : 1,
    toNext: next ? next.at - xp : 0,
  };
}

// Streak counts any day with a seed, answer, check-in or a rest token. Rest days count; no shame.
export function streak(s = state) {
  const active = new Set(s.ledger.map((e) => today(new Date(e.at))));
  let n = 0;
  for (let i = 0; i < 400; i++) {
    const d = daysAgo(i);
    if (active.has(d)) n++;
    else if (i === 0)
      continue; // today isn't over yet
    else break;
  }
  return n;
}

export function addXP(s, amount) {
  const before = level(s.xp).index;
  s.xp += amount;
  return level(s.xp).index > before;
}

export function award(s, badge) {
  if (s.badges.includes(badge)) return false;
  s.badges.push(badge);
  return true;
}

export const BADGES = {
  first_seed: {
    title: "First seed",
    body: "You did one. That's the whole game.",
  },
  first_ask: { title: "Asker", body: "Sent your first ask." },
  show_up: { title: "Showed up", body: "Put yourself in a new room." },
  long_shot: { title: "Long shot", body: "Took a wild card." },
  first_win: { title: "Something came back", body: "Traced a win to a seed." },
  week: {
    title: "Seven suns",
    body: "Seven days in a row, rest days included.",
  },
  month: { title: "Thirty suns", body: "A month in a row. That is a habit." },
  hundred: { title: "Hundred suns", body: "One hundred days. Luck is following you." },
  connector: { title: "Connector", body: "Five people in your constellation." },
  dreamer: { title: "Make it manifest", body: "Turned a pin into a plan." },
};
