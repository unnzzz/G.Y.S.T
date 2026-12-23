// The luck engine (local v1). A ranking rule picks the quests; words come from templates,
// or from Claude when the server has a key. It never invents opportunities: live ones
// come from feeds, the rest are actions on things the user already has.
import { get, today, daysAgo, uid } from "./store.js";
import { reelLink } from "./about.js";

export const SECTORS = [
  { id: "career", label: "Career", emoji: "briefcase", color: "butter" },
  { id: "creative", label: "Creative work", emoji: "film", color: "lilac" },
  { id: "money", label: "Money", emoji: "coin", color: "mint" },
  { id: "friends", label: "Friends", emoji: "users", color: "peach" },
  { id: "love", label: "Love", emoji: "heart", color: "coral" },
  { id: "city", label: "Home & city", emoji: "city", color: "sky" },
  { id: "health", label: "Health & energy", emoji: "leaf", color: "mint" },
];
export const sector = (id) => SECTORS.find((s) => s.id === id) || SECTORS[0];

export const GOAL_IDEAS = {
  career: [
    "Land a better job",
    "Get promoted this year",
    "Switch into tech",
    "Start a business",
  ],
  creative: [
    "Become a film director",
    "Grow my design practice",
    "Release music",
    "Publish my writing",
  ],
  money: [
    "Build a side income",
    "Get a raise",
    "Win a grant",
    "Save for a big move",
  ],
  friends: [
    "Find my people in a new city",
    "Host more",
    "Rekindle old friendships",
  ],
  love: ["Meet someone new", "Get out more"],
  city: ["Find a better place to live", "Feel at home in my city"],
  health: ["Build an energy routine", "Find a sport crew"],
};

const DOMAINS = [
  [
    "film",
    /film|director|movie|cinema|screenplay|screenwrit|documentar|short film|filmmaker|actor|acting/i,
    "creative",
    "director",
  ],
  [
    "music",
    /music|band|song|album|producer|dj|singer|rapper/i,
    "creative",
    "musician",
  ],
  [
    "writing",
    /writ|author|novel|book|poet|newsletter|journalis|substack/i,
    "creative",
    "writer",
  ],
  [
    "design",
    /design|\bux\b|\bui\b|illustrat|\bart(s|ist|ists|work)?\b|paint|draw|sculpt|ceramic|pottery|photograph|brand/i,
    "creative",
    "designer",
  ],
  [
    "founder",
    /start(ing)? a (business|company|startup)|founder|startup|launch|side (hustle|business)|my own business/i,
    "career",
    "founder",
  ],
  [
    "tech",
    /tech|engineer|developer|software|coding|data|ai |product manager|pm role/i,
    "career",
    "engineer",
  ],
  [
    "job",
    /job|career|promot|hired|role|work|interview|raise/i,
    "career",
    "professional",
  ],
  [
    "money",
    /money|income|save|saving|grant|invest|debt|raise|salary|financ/i,
    "money",
    "builder",
  ],
  [
    "friends",
    /friend|people|community|social|host|crew|lonely|new city/i,
    "friends",
    "friend",
  ],
  [
    "love",
    /\blove\b(?!\s+to\b)|\bdate\b|dating|(?<!business |co-|creative )partner|relationship|someone new|marry|married|marriage|wife|husband|soulmate|girlfriend|boyfriend/i,
    "love",
    "romantic",
  ],
  ["city", /home|apartment|flat|move|city|neighbo/i, "city", "neighbour"],
  [
    "health",
    /health|energy|fit|run|gym|sport|sleep|yoga|climb/i,
    "health",
    "athlete",
  ],
];

export function detect(goal = "") {
  for (const [id, re, sec, role] of DOMAINS)
    if (re.test(goal)) return { domain: id, sector: sec, role };
  return { domain: "general", sector: null, role: "you" };
}

const TARGETS = {
  film: [
    "Finish your next short and take it to festivals",
    "Build a crew circle: DP, editor, sound",
    "Get seen by programmers and curators",
    "Find a producer or a mentor",
    "Land paid directing gigs: music videos, ads",
  ],
  music: [
    "Finish and release one track a month",
    "Play to real rooms: open mics, showcases",
    "Find collaborators and a producer",
    "Get on curators' radar",
    "Turn listeners into a mailing list",
  ],
  writing: [
    "Ship one piece in public every week",
    "Get into editors' inboxes",
    "Find a writing circle",
    "Pitch bigger outlets",
    "Apply for residencies and fellowships",
  ],
  design: [
    "Post work in progress weekly",
    "Get in front of studios you admire",
    "Build a peer critique circle",
    "Take one stretch client",
    "Enter one showcase or award",
  ],
  founder: [
    "Talk to 20 potential customers",
    "Find a co-founder or first collaborator",
    "Get seen at founder events",
    "Line up advisors and angels",
    "Ship something people can pay for",
  ],
  tech: [
    "Warm up 10 people at target companies",
    "Ship a public project",
    "Get seen at meetups and hackathons",
    "Find a mentor a step ahead",
    "Apply to roles with a warm intro",
  ],
  job: [
    "Warm up people at companies you want",
    "Make your work findable",
    "Show up where hiring managers are",
    "Find a mentor or sponsor",
    "Apply with a warm intro, not cold",
  ],
  money: [
    "Find one new income channel",
    "Claim money you're owed: benefits, grants",
    "Ask for the raise with data",
    "Get advice from someone a step ahead",
    "Apply for grants and prizes",
  ],
  friends: [
    "Show up to the same thing twice",
    "Host a small, regular thing",
    "Revive three dormant ties",
    "Join one club with a weekly rhythm",
    "Say yes to the odd invite",
  ],
  love: [
    "Be in more rooms: classes, clubs, events",
    "Ask friends to bring a friend",
    "Refresh how you show up",
    "Try one new scene a month",
  ],
  city: [
    "Get on the right waitlists",
    "Know your neighbourhood people",
    "Find the third places you love",
    "Scout the next neighbourhood",
  ],
  health: [
    "Find a crew that trains together",
    "Lock in a weekly rhythm",
    "Try one new sport a month",
    "Find a coach or a role model",
  ],
  general: [
    "Meet more people in your field",
    "Make your work findable",
    "Show up to new rooms",
    "Find a mentor",
    "Take one long shot a week",
  ],
};
export const targetsFor = (domain) =>
  (TARGETS[domain] || TARGETS.general).map((t, i) => ({
    id: "t" + i,
    text: t,
    on: i < 4,
  }));

// Daily questions that turn answers into quests. Each has chips for a one-tap answer.
const QUESTIONS = {
  film: [
    {
      q: "What did you last watch in a theatre? Did you love it?",
      chips: ["Loved it", "It was fine", "Didn't love it"],
      spawn: "credit",
    },
    {
      q: "Which scene from your last short would you reshoot?",
      chips: ["The opening", "A dialogue scene", "The ending"],
      spawn: "workshop",
    },
    {
      q: "Who in your circle hasn't heard about your next project?",
      chips: ["An old classmate", "A former boss", "A friend in media"],
      spawn: "update",
    },
  ],
  general: [
    {
      q: "Who did you learn something from this week?",
      chips: ["A colleague", "Someone online", "A friend"],
      spawn: "thanks",
    },
    {
      q: "Where did something interesting almost happen this month?",
      chips: ["At an event", "Online", "At work"],
      spawn: "revisit",
    },
    {
      q: "What's one thing you made that nobody has seen yet?",
      chips: ["A draft", "A side project", "An idea"],
      spawn: "show",
    },
    {
      q: "Whose career would you copy if you could?",
      chips: ["Someone famous", "Someone I know", "Not sure yet"],
      spawn: "study",
    },
  ],
};
export function questionFor(date = today()) {
  const s = get();
  // Clover's own question for today, written for this goal and what you've already said.
  const ai = s.aiQ?.[date];
  if (ai?.q) return { q: ai.q, chips: ai.chips || [], spawn: null, ai: true, goal: ai.goal || null };
  const pool = [...(QUESTIONS[s.profile.domain] || []), ...QUESTIONS.general];
  const n = [...date].reduce((a, c) => a + c.charCodeAt(0), 0);
  return pool[n % pool.length];
}

// Quest kinds from the luck channels: ask, show up, show, apply, give, explore, follow through.
export const KINDS = {
  ask: { label: "Ask", icon: "mail" },
  show_up: { label: "Show up", icon: "ticket" },
  show: { label: "Show", icon: "spark" },
  apply: { label: "Apply", icon: "send" },
  give: { label: "Give", icon: "gift" },
  explore: { label: "Explore", icon: "compass" },
  follow: { label: "Follow through", icon: "refresh" },
};

const T = (o) => o;
// {kind, diff, min, title, why, steps, draft?, link?, hold?}
const TEMPLATES = [
  T({
    id: "dormant",
    kind: "ask",
    diff: "easy",
    min: 5,
    title: (c) =>
      `Message someone from ${c.past || "an old class"} who works near ${c.field}`,
    why: () => "Old ties bring news your current circle doesn't have.",
    steps: [
      "Pick one name you haven't spoken to in a year",
      "Send the 3-line note",
      "Log it here",
    ],
    draft: (c) =>
      `Hi! It's ${c.name}. I'm working towards ${c.goalLc} and remembered you're in ${c.field} now. Would love to hear what you're working on. Coffee or a 15-min call sometime this month?`,
  }),
  T({
    id: "thanks",
    kind: "give",
    diff: "easy",
    min: 5,
    title: () => "Send one specific thank-you",
    why: () => "Specific gratitude is the cheapest way to stay memorable.",
    steps: [
      "Think of someone who helped you this year",
      "Name the exact thing they did",
      "Send it",
    ],
    draft: (c) =>
      `Hey, random thought: the advice you gave me about ${c.field} has stuck with me. Thank you. ${c.name}`,
  }),
  T({
    id: "wip",
    kind: "show",
    diff: "easy",
    min: 10,
    title: (c) => `Post 30 seconds of work in progress`,
    why: () => "People can't think of you for things they've never seen.",
    steps: [
      "Pick a rough cut, sketch or draft",
      "Write one line on what you're trying",
      "Post it where your field hangs out",
    ],
  }),
  T({
    id: "intro2",
    kind: "give",
    diff: "stretch",
    min: 15,
    title: () => "Introduce two people who should know each other",
    why: () =>
      "Connectors get remembered when the next opportunity comes round.",
    steps: [
      "Pick two people with a shared interest",
      "Ask each if they're open to it",
      "Send a short double-opt-in intro",
    ],
  }),
  T({
    id: "credit",
    kind: "ask",
    diff: "stretch",
    min: 10,
    title: (c) => `Tell someone whose work you loved exactly why`,
    why: () => "A narrow, genuine note from a peer gets read.",
    steps: [
      "Find the person behind the part you loved",
      "Find their public work contact",
      "Send 4 lines, no ask",
    ],
    draft: (c) =>
      `Hi, I'm ${c.name}, a ${c.role} working on ${c.goalLc}. I just saw your work and the way you handled it has stayed with me. No ask, just wanted you to know it landed.`,
  }),
  T({
    id: "volunteer",
    kind: "show_up",
    diff: "stretch",
    min: 20,
    title: (c) => `Volunteer at a ${c.field} event in ${c.city || "your city"}`,
    why: () =>
      "Volunteers get passes and work beside the people running the room.",
    steps: [
      "Search for upcoming festivals, conferences or meetups",
      "Find the volunteer form",
      "Sign up for one shift",
    ],
    link: (c) =>
      `https://www.google.com/search?q=${encodeURIComponent(`${c.field} volunteer ${c.city || ""} 2027`)}`,
  }),
  T({
    id: "meetup",
    kind: "show_up",
    diff: "easy",
    min: 5,
    title: (c) => `RSVP to one ${c.field} meetup this month`,
    why: () =>
      "Showing up twice to the same room turns strangers into a circle.",
    steps: ["Pick one event", "RSVP", "Add it to your calendar"],
    link: (c) =>
      `https://www.google.com/search?q=${encodeURIComponent(`${c.field} meetup ${c.city || ""}`)}`,
  }),
  T({
    id: "onequestion",
    kind: "ask",
    diff: "wild",
    min: 15,
    title: (c) => `Email someone 10 years ahead of you one narrow question`,
    why: () =>
      "A narrow question can be answered in one reply. A vague one can't.",
    steps: [
      "Pick someone whose path you'd copy",
      "Find a verified public contact",
      "Ask one question you can't Google",
    ],
    draft: (c) =>
      `Hi, I'm ${c.name}, working towards ${c.goalLc}. One question, if you have a minute: what was the single move that got you your first real break? I'd be grateful for a one-line answer.`,
  }),
  T({
    id: "apply_long",
    kind: "apply",
    diff: "wild",
    min: 30,
    title: (c) => `Start one application you think is out of reach`,
    why: () =>
      "Long shots compound: even a no puts your name in front of a jury.",
    steps: [
      "Find a grant, fellowship, residency or competition",
      "Read the brief",
      "Draft the first paragraph today",
    ],
    link: (c) =>
      `https://www.google.com/search?q=${encodeURIComponent(`${c.field} fellowship OR grant OR residency open call 2027`)}`,
  }),
  T({
    id: "pitch",
    kind: "show",
    diff: "wild",
    min: 30,
    title: (c) => `Pitch a talk, panel or showcase slot`,
    why: () => "Speakers get approached; attendees do the approaching.",
    steps: [
      "Find one call for speakers or submissions",
      "Write a 3-line pitch",
      "Submit it",
    ],
  }),
  T({
    id: "newroom",
    kind: "explore",
    diff: "stretch",
    min: 30,
    title: () => "Go to one thing far outside your field",
    why: () => "Novel rooms are where unexpected luck lives.",
    steps: [
      "Pick a lecture, club or class in a different world",
      "Go",
      "Talk to one person there",
    ],
  }),
  T({
    id: "newroute",
    kind: "explore",
    diff: "easy",
    min: 10,
    title: () => "Take a new route and work from a new spot",
    why: () => "Small novelty raises the odds of noticing something.",
    steps: [
      "Pick a café or library you've never tried",
      "Spend an hour there",
      "Note one thing you noticed",
    ],
  }),
  T({
    id: "update",
    kind: "follow",
    diff: "easy",
    min: 5,
    title: () => "Send a 2-line update to someone who helped you",
    why: () => "People who helped want to see the story continue.",
    steps: [
      "Pick someone who gave advice or a lead",
      "Tell them what happened",
      "Send",
    ],
    draft: (c) =>
      `Quick update: I took your advice on ${c.field} and ${c.next || "it's moving"}. Thanks again. ${c.name}`,
  }),
  T({
    id: "whoelse",
    kind: "follow",
    diff: "stretch",
    min: 10,
    title: () => "Ask your last good chat “who else should I talk to?”",
    why: () => "Every warm chat can open two more.",
    steps: [
      "Reply to your last good conversation",
      "Ask for one name",
      "Offer to send a blurb they can forward",
    ],
    draft: (c) =>
      `Thanks again for the chat. One quick ask: is there anyone else you think I should talk to about ${c.goalLc}? Happy to send a blurb you can forward.`,
  }),
  T({
    id: "workshop",
    kind: "explore",
    diff: "stretch",
    min: 15,
    title: (c) => `Find a workshop or class for the skill you'd improve`,
    why: () =>
      "Classes put you next to people at the same stage, which is the best crew pool.",
    steps: ["Search one workshop", "Check date and cost", "Book or save it"],
    link: (c) =>
      `https://www.google.com/search?q=${encodeURIComponent(`${c.field} workshop ${c.city || ""}`)}`,
  }),
  T({
    id: "study",
    kind: "explore",
    diff: "easy",
    min: 10,
    title: () => "Study one person's path and note their first break",
    why: () => "Paths repeat. Seeing one makes the next move obvious.",
    steps: [
      "Pick someone whose career you'd copy",
      "Read one interview",
      "Write down their first break",
    ],
  }),
  T({
    id: "host",
    kind: "give",
    diff: "wild",
    min: 30,
    title: (c) => `Host a small ${c.field} night: 4 people, one theme`,
    why: () => "Hosts become the centre of the circle.",
    steps: [
      "Pick a date and a theme",
      "Invite 4 people",
      "Ask each to bring one person",
    ],
  }),
  T({
    id: "linkedin",
    kind: "show",
    diff: "easy",
    min: 10,
    title: () => "Make yourself findable: update your headline and one project",
    why: () => "Opportunities search before they ask.",
    steps: [
      "Update your headline to the role you want",
      "Add one recent project",
      "Turn on open-to if it fits",
    ],
  }),
];

const FIELD = {
  film: "film",
  music: "music",
  writing: "writing",
  design: "design",
  founder: "startups",
  tech: "tech",
  job: "your industry",
  money: "finance",
  friends: "your community",
  love: "your city's social scene",
  city: "your neighbourhood",
  health: "sport",
  general: "your field",
};

function ctx() {
  const s = get();
  const p = s.profile;
  return {
    name: p.name || "me",
    goal: p.goal,
    goalLc: (p.goal || "my next chapter").replace(/^./, (c) => c.toLowerCase()),
    role: detect(p.goal).role,
    field: FIELD[p.domain] || "your field",
    city: p.city,
  };
}

import { questsForDomain } from "./goalquests.js";

const DIFF_MIN = { easy: 0, stretch: 1, wild: 2 };

// Score: fit + timeliness + effort vs time + novelty + learned yield + boldness.
// How bold to go is learned from what you do: finishing stretch and wild quests raises it, skipping them lowers it.
export function autoBold(s = get()) {
  const recent = Object.values(s.quests).filter((q) => (q.createdAt || 0) > Date.now() - 30 * 86400000 && q.diff !== "easy");
  const done = recent.filter((q) => q.status === "done").length;
  const skipped = recent.filter((q) => q.status === "skipped").length;
  return Math.max(0, Math.min(3, 2 + (done - skipped) / 4));
}

// Quest ratings ("Great", "Not for me", "Wrong info") steer what comes next: kinds and sites you
// rated well come up more, ones you didn't come up less. Rated-down quests never come back (see deal).
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
export function rateBoost(s, t) {
  const log = s.ratingLog || [];
  let b = 0;
  for (const r of log.slice(-60)) {
    const w = r.v === "great" ? 1 : r.v === "meh" ? -0.8 : r.v === "wrong" ? -0.5 : 0;
    if (r.kind === t.kind) b += w * 0.5;
    if (r.host && r.host === hostOf(t.url)) b += w;
    if (r.niche && t.niche) b += w * 0.4;
  }
  return Math.max(-4, Math.min(4, b));
}
// Snoozed quests stay off every day until their new day.
export function snoozedAway(s, t, day) {
  const until = (s.snoozed || {})[t.url || t.id];
  return !!until && until > day;
}

export function score(t, opts = {}) {
  const s = get();
  const p = s.profile;
  const recent = Object.values(s.quests).filter(
    (q) => q.createdAt > Date.now() - 7 * 86400000,
  );
  const usedTemplate = recent.some((q) => q.template === t.id);
  const sameKindYesterday = (s.deals[daysAgo(1)] || []).some(
    (id) => s.quests[id]?.kind === t.kind,
  );
  const fb = s.feedback[t.kind] || { done: 0, skipped: 0, wins: 0 };
  const yieldScore = fb.wins * 3 + fb.done - fb.skipped * 0.7 + rateBoost(s, t);
  const nicheBoost = t.niche ? 1.2 : 0;
  const fit = t.domains ? (t.domains.includes(opts.domain || p.domain) ? 2 : 0) : 1;
  const timely = t.date
    ? Math.max(0, 3 - (Date.parse(t.date) - Date.now()) / (7 * 86400000))
    : 0;
  const effort = t.min <= p.minutes ? 1 : -1.5;
  const bold = -Math.abs(DIFF_MIN[t.diff] - (autoBold(s) - 1) * 0.66) * 0.6;
  const price = t.price === "Free" ? 0.5 : 0;
  const loveGuard = p.domain === "love" && t.kind === "ask" ? -5 : 0; // exposure only
  // The intake shapes the pick: what you're stuck on, how you like to meet people, how you get around.
  const STUCK = { ideas: ["explore"], building: ["show", "give"], outreach: ["ask", "show_up"], closing: ["follow", "apply"] };
  const stuck = (STUCK[p.stuck] || []).includes(t.kind) ? 0.8 : 0;
  const comfort =
    p.comfort === "online" && t.kind === "show_up"
      ? -1
      : p.comfort === "rooms" && t.kind === "show_up"
        ? 0.5
        : p.comfort === "one" && t.kind === "ask"
          ? 0.5
          : 0;
  const remote = p.travel === "remote" && t.kind === "show_up" ? -1.5 : 0;
  const rnd = opts.seed
    ? (Math.sin(opts.seed + t.id.length * 13.37) + 1) / 4
    : 0;
  return (
    price +
    fit +
    timely +
    effort +
    yieldScore * 0.4 +
    bold +
    loveGuard +
    stuck +
    comfort +
    remote +
    nicheBoost +
    rnd -
    (usedTemplate ? 3 : 0) -
    (sameKindYesterday ? 0.8 : 0)
  );
}

export function build(t, extra = {}) {
  const c = { ...ctx(), ...extra };
  return {
    id: uid(),
    template: t.id,
    kind: t.kind,
    diff: t.diff,
    min: t.min,
    title: typeof t.title === "function" ? t.title(c) : t.title,
    why: typeof t.why === "function" ? t.why(c) : t.why,
    steps: t.steps,
    draft: t.draft ? t.draft(c) : null,
    link: t.link ? t.link(c) : t.url || null,
    hold: t.date
      ? { start: t.date, end: t.end, title: t.title, place: t.place }
      : null,
    source: t.source || null,
    price: t.price || null,
    // Live listing details, kept so the quest screen can show who, where, when, tickets.
    url: t.url || null,
    date: t.date || null,
    time: t.time || null,
    address: t.address || null,
    mapUrl: t.mapUrl || null,
    ticketUrl: t.ticketUrl || null,
    priceText: t.priceText || null,
    organizer: t.organizer || null,
    sample: t.sample ? t.sample(c) : null,
    deadline: t.deadline || null,
    verified: t.verified ?? null,
    researched: t.researched || null,
    channelId: t.channelId || null,
    eventDate: t.eventDate || null,
    goId: t.goId || null,
    niche: !!t.niche,
    because: t.because || null,
    wanted: !!t.wanted,
    person: t.person || null,
    personId: extra.personId || null,
    status: "open",
    createdAt: Date.now(),
    done: [],
  };
}

// Turn live feed items (events, jobs, grants) into candidate templates.
export function fromOpportunities(items = []) {
  const freeOnly = get().profile.freeOnly;
  return items
    .filter((o) => !(freeOnly && o.price === "Paid"))
    .slice(0, 40)
    .map((o) => ({
      id: "opp:" + (o.url || o.title),
      kind:
        o.type === "job" || o.type === "grant" || o.type === "online"
          ? "apply"
          : o.domains?.[0] === "explore"
            ? "explore"
            : "show_up",
      diff:
        o.type === "grant" ? "wild" : o.type === "job" ? "stretch" : "stretch",
      min: o.type === "event" ? 10 : 30,
      title:
        o.type === "event"
          ? `Go to ${o.title}`
          : o.type === "grant"
            ? `Start the ${o.title} application`
            : o.type === "online"
              ? `Enter ${o.title}`
              : `Apply: ${o.title}${o.org ? " at " + o.org : ""}`,
      why: () =>
        o.why ||
        (o.type === "event"
          ? `${o.domains?.[0] === "explore" ? "Something outside your field, which is where unexpected luck lives. " : ""}${o.place ? o.place + ", " : ""}${fmtDate(o.date)}${o.price ? " · " + o.price : ""}. From ${o.sourceName || "a public calendar"}; verify details with the organiser.`
          : o.type === "online"
            ? `${o.place || "Online"}${o.when ? " · " + o.when : ""}${o.price ? " · prizes " + o.price : ""}. From ${o.sourceName}.${/hack|jam|sprint/i.test(o.title || "") ? " Teams form in the first days, which is how you meet people." : ""}`
            : `Live listing from ${o.sourceName || "a public feed"}${o.close ? ", closes " + fmtDate(o.close) : ""}.`),
      steps:
        o.type === "event"
          ? goSteps({ name: o.title, date: o.date, time: o.time, address: o.address, organizer: o.organizer?.name, priceText: o.priceText || o.price })
          : o.type === "online"
            ? [
                "Read the rules and the judging criteria",
                "Join the Discord or forum and post what you're good at",
                "Team up with one person and register",
              ]
            : [
                "Read the listing",
                o.email ? `Write to ${o.email} with a two-line intro` : "Ask Clover for a tailored first paragraph",
                "Submit or save a draft",
              ],
      url: o.url,
      date: o.type === "event" ? o.date : null,
      deadline: o.type === "event" ? null : o.close || null,
      end: o.end,
      place: o.place,
      address: o.address || o.place || null,
      mapUrl: o.mapUrl || null,
      ticketUrl: o.ticketUrl || null,
      time: o.time || null,
      priceText: o.priceText || null,
      organizer: o.organizer || (o.email ? { name: o.org || "", email: o.email } : null),
      domains: o.domains?.[0] === "explore" ? null : o.domains,
      price: o.price || null,
      source: o.sourceName || "Live feed",
    }))
    .flatMap((t) => (t.kind === "show_up" && t.date ? eventPair(t, { name: t.title.replace(/^Go to /, ""), date: String(t.date).slice(0, 10), time: t.time, priceText: t.priceText || t.price, organizer: t.organizer?.name, address: t.address }) : [t]));
}
export const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
      })
    : "";

// People due a follow-up at 3, 10 and 30 days become follow-through candidates.
// People you already know who work in your field (from imports or tagged by you)
// become specific asks: their name, their role, a draft that mentions both.
function networkCandidates() {
  const s = get();
  return s.people
    .filter((p) => p.inField && !p.sample && (!p.lastContact || Date.now() - p.lastContact > 90 * 86400000))
    .sort((a, b) => (b.threads || 0) - (a.threads || 0))
    .slice(0, 6)
    .map((p) => ({
      id: "net:" + p.id,
      kind: "ask",
      diff: "stretch",
      min: 10,
      domains: [s.profile.domain],
      title: p.lastContact ? `Reconnect with ${p.name}${p.role ? ` (${p.role})` : ""}` : `Ask ${p.name} for 15 minutes${p.role ? ` (${p.role})` : ""}`,
      person: p.email ? { name: p.name, role: p.role || "", email: p.email } : null,
      organizer: p.email ? { name: p.name, email: p.email } : null,
      why: () =>
        `You're already connected${p.where ? " on " + p.where : ""} and they work in your field. A warm ask beats a cold one ten to one.`,
      steps: [
        `Open ${p.name.split(" ")[0]}'s profile and note one thing they've worked on`,
        "Send the 3-line note below",
        "If they say yes, book it this week",
      ],
      draft: (c) =>
        `Hi ${p.name.split(" ")[0]},\n\nWe're connected and I've been following your work${p.role ? " as " + p.role.split(" at ")[0].toLowerCase() : ""}. I'm working towards ${c.goalLc} and would love 15 minutes of your advice on one question. Any chance this week or next?\n\n${c.name}`,
      personId: p.id,
    }));
}

function peopleCandidates() {
  const s = get();
  return s.people
    .filter(
      (p) =>
        p.lastContact &&
        [3, 10, 30].some(
          (d) => Math.abs((Date.now() - p.lastContact) / 86400000 - d) < 1.5,
        ),
    )
    .map((p) => ({
      id: "person:" + p.id,
      kind: "follow",
      diff: "easy",
      min: 5,
      title: `Follow up with ${p.name}`,
      why: () =>
        `You met ${p.where ? "at " + p.where : "recently"}. ${p.hook ? "Remember: " + p.hook + ". " : ""}A short follow-up keeps the tie warm.`,
      steps: [
        "Open your last conversation",
        "Mention one specific thing",
        "Send",
      ],
      draft: () =>
        `Hi ${p.name.split(" ")[0]}, great to meet ${p.where ? "at " + p.where : ""}. ${p.hook ? "Still thinking about " + p.hook + ". " : ""}Would love to keep in touch.`,
      personId: p.id,
    }));
}

export function deal(opps = [], { reroll = null, day = null, seed: seedIn = null, avoid = null, goal = null } = {}) {
  const s = get();
  const seed = seedIn ?? Date.now() % 1000;
  // A planned day only takes dated listings that happen on that day, and skips what other days already use.
  const onDay = day || today();
  const rated = s.ratings || {};
  const ok = (t) =>
    (!avoid || !avoid.has(t.id)) && (!t.date || String(t.date).slice(0, 10) === onDay) && !["meh", "wrong"].includes(rated[t.url] || rated[t.id]) && !snoozedAway(s, t, onDay);
  // No generic quests: every card is a researched opportunity, a live listing or a real person.
  const gd = goal?.domain || s.profile.domain;
  const pool = [
    ...fromResearch(researchFor(goal?.text || s.profile.goal)),
    ...fromOpportunities(opps.filter((o) => o.type !== "research" && !(o.type === "event" && (o.domains?.[0] === "explore" || (o.domains?.length && !o.domains.includes(gd)))))),
    ...peopleCandidates(),
    ...networkCandidates(),
  ].filter(ok);
  // Contact quests matter most: if today's goal has no one to write to, borrow a researched person
  // (or a "looking for someone like you" post) from your other goals. Love goals never borrow people.
  const isContact = (t) => !!(t.wanted || t.person?.email || t.personId || t.organizer?.email);
  if (gd !== "love" && !pool.some(isContact)) {
    const others = (s.profile.goals || []).filter((g) => g.on !== false && !(g.pausedUntil && g.pausedUntil > onDay) && g.text !== (goal?.text || s.profile.goal) && g.domain !== "love");
    for (const g of others) pool.push(...fromResearch(researchFor(g.text)).filter((t) => isContact(t) && ok(t)).map((t) => ({ ...t, goalText: g.text })));
  }
  const picked = [];
  const rank = (list) => list.map((t) => [score(t, { seed, domain: gd }), t]).sort((a, b) => b[0] - a[0]);
  // Every day: one niche find (easy), one real person to write to (stretch), one opportunity (wild).
  // Love goals: exposure only. The "person" slot becomes a social plan (bring a friend, say yes to an invite).
  const love = gd === "love";
  if (love) for (let i = pool.length - 1; i >= 0; i--) if (pool[i].person || pool[i].personId || pool[i].kind === "ask") pool.splice(i, 1);
  const want = {
    easy: (t) => t.niche || t.kind === "show_up" || t.kind === "explore",
    stretch: love ? (t) => t.kind === "show_up" || t.researched?.kind === "community" : (t) => !!(t.wanted || t.person?.email || t.personId || t.organizer?.email),
    wild: (t) => t.kind === "apply" || !!t.date,
  };
  // Five a day: the three above, then a second person or post to reply to, and a second niche find.
  // Days with a thin pool still get four.
  const SLOTS = ["easy", "stretch", "wild", "stretch", "easy"];
  for (const [k, diff] of SLOTS.entries()) {
    if (reroll && reroll !== diff) continue;
    if (reroll && picked.length) break;
    const fresh = pool.filter((t) => !picked.some((p) => p.id === t.id || (p.title === t.title)) && (k > 2 || !picked.some((p) => p.kind === t.kind && !t.date)));
    const best = (diff === "stretch" && rank(fresh.filter((t) => t.wanted))[0]) || rank(fresh.filter(want[diff]))[0] || rank(fresh.filter((t) => t.diff === diff))[0] || rank(fresh)[0];
    if (best) picked.push({ ...best[1], diff });
  }
  const extra = goal
    ? {
        goal: goal.text,
        goalLc: goal.text.replace(/^./, (c) => c.toLowerCase()),
        role: detect(goal.text).role,
        field: FIELD[goal.domain] || "your field",
      }
    : {};
  return picked.map((t) => {
    const q = build(t, { personId: t.personId, ...extra });
    if (goal) ((q.goalId = goal.id), (q.goalText = goal.text));
    return q;
  });
}

// Researched, named opportunities saved for a goal (see data.js research()).
export const researchKey = (goal = "", city = get().profile.city || "") => `${goal.toLowerCase().trim()}|${city.toLowerCase().trim()}`;
export function researchFor(goal = "") {
  const r = get().research?.[researchKey(goal)];
  return r?.items || [];
}
const R_KIND = { grant: "apply", open_call: "apply", festival: "apply", program: "apply", job: "apply", event: "show_up", community: "show_up", place: "explore", person: "ask", wanted: "apply" };
const R_DIFF = { community: "easy", place: "easy", event: "easy", person: "stretch", job: "stretch", open_call: "stretch", festival: "wild", grant: "wild", program: "wild", wanted: "stretch" };
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const fmt = (iso) => new Date(iso + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
const daysTo = (iso) => Math.round((new Date(iso + "T12:00:00") - new Date(today() + "T12:00:00")) / 86400000);
const t12 = (t) => (t ? String(t).replace(/:00(?=\s*[ap]m)/i, "") : "");
// Steps for going to an event: get in, get there, meet two people and save them.
export function goSteps({ name, date, time, address, organizer, ticket = true, priceText, online = false }) {
  // Virtual events: join on time, camera on, say something in the chat, follow up with one person.
  if (online)
    return [
      ticket ? `${/^free$/i.test(priceText || "") || !priceText ? "Register" : "Get your ticket (" + priceText + ")"} if you haven't yet` : null,
      `Join ${time ? "at " + t12(time) + " (check the time zone)" : "on time"}, camera on if you can`,
      "Ask one question or say something real in the chat, with your name and what you do",
      organizer ? `Afterwards, send ${organizer} a two-line thank-you` : "Afterwards, connect with one person from the chat and save them in People",
    ].filter(Boolean);
  return [
    ticket ? `${/^free$/i.test(priceText || "") ? "RSVP" : "Get your ticket"}${priceText && !/^free$/i.test(priceText) ? " (" + priceText + ")" : ""} if you haven't yet` : null,
    `Be there ${time ? "by " + t12(time) : "on time"}${address ? "" : " (address on the event page)"}`,
    organizer ? `Say hi to ${organizer}, who's running it` : "Introduce yourself to whoever is running it",
    "Meet two people and save them in People: snap their name badge, card or profile",
  ].filter(Boolean);
}
// An event more than two days out is two quests: register today, go on the day.
function eventPair(base, { name, date, time, priceText, organizer, address, online = false }) {
  const n = daysTo(date);
  const go = { ...base, title: `${online ? "Join" : "Go to"} ${name}${online ? " (online)" : ""}`, steps: goSteps({ name, date, time, address, organizer, priceText, ticket: n <= 2, online }), date, diff: base.diff };
  if (n <= 2) return [go];
  const reg = {
    ...base,
    id: base.id + ":register",
    kind: "apply",
    diff: "easy",
    min: 5,
    title: `${/^free$/i.test(priceText || "") || !priceText ? "RSVP to" : "Get tickets for"} ${name}, ${fmt(date)}`,
    steps: [
      `${/^free$/i.test(priceText || "") || !priceText ? "RSVP" : "Buy a ticket" + (priceText ? " (" + priceText + ")" : "")} on the event page`,
      `Add ${fmt(date)}${time ? " " + t12(time) : ""} to your calendar (button below)`,
      online ? "Note one question you'd like to ask" : "Ask one friend or classmate to come with you",
    ],
    date: null,
    eventDate: date,
    goId: go.id,
  };
  return [reg, go];
}
export function fromResearch(items = []) {
  const now = today();
  return items
    .filter((x) => x.url && !(x.deadline && x.deadline < now) && !(x.date && x.date < now && x.kind !== "wanted") && (x.relevance ?? 10) >= 7)
    .flatMap((x) => {
      const kind = R_KIND[x.kind] || "explore";
      const due = x.deadline ? `Deadline ${fmt(x.deadline)}.` : "";
      const when = x.date ? `${fmt(x.date)}${x.time ? " " + t12(x.time) : ""}${x.place ? `, ${x.place}` : ""}.` : x.place && x.place !== "Online" ? `${x.place}.` : "";
      const person = x.kind === "person";
      // Someone is looking for exactly what you do: reply with your work.
      if (x.kind === "wanted") {
        const reel = reelLink() || "[link to your reel]";
        return [{
          id: "r:" + x.url + ":" + x.name, kind: "apply", diff: "stretch", min: 20,
          title: `Reply to ${x.org || "the post"}: ${x.name}`.slice(0, 110),
          why: [x.what, x.date ? `Posted ${fmt(x.date)}.` : "", x.outcome ? "What you get: " + x.outcome + "." : "", "Replies in the first few days get read first."].filter(Boolean).join(" "),
          steps: [`Open the post${x.place ? " (" + x.place + ")" : ""} and check what they need`, x.email ? `Send the reply below to ${x.email}, with your reel or two best stills` : (x.action || "Reply where the post asks") + ", with your reel or two best stills", "Log it; Clover reminds you to follow up in 4 days"],
          url: x.url, date: null, deadline: x.deadline || null, address: x.place && x.place !== "Online" ? x.place : null,
          organizer: x.email ? { name: x.org || x.name, email: x.email } : null,
          draft: x.draft ? (c) => x.draft.replaceAll("{name}", c.name || "").replaceAll("{reel}", reel) : undefined,
          niche: !!x.niche, because: x.because || null, wanted: true, person: x.email ? { name: x.org || x.name, role: "", email: x.email, url: x.url } : null,
          source: `Checked on ${host(x.sourceUrl) || host(x.url)}`, verified: x.verified, researched: { name: x.name, org: x.org, kind: "wanted" }, channelId: null, domains: null,
        }];
      }
      const base = {
        id: "r:" + x.url + ":" + x.name,
        kind,
        diff: R_DIFF[x.kind] || "stretch",
        min: kind === "apply" ? 45 : kind === "show_up" ? 60 : 15,
        title: person && x.email ? `Email ${x.name}${x.role ? ", " + x.role : ""}` : x.action || x.name,
        why: [x.what, x.outcome ? "What you get: " + x.outcome + "." : "", due, when].filter(Boolean).join(" "),
        steps: person
          ? [
              `Read ${x.name.split(" ")[0]}'s page and pick one thing they made or ran`,
              x.email ? `Send the note below to ${x.email} (edit the first line so it's yours)` : "Send the note below through the contact page",
              "Log it; Clover reminds you to follow up in 5 days",
            ]
          : x.steps?.length
            ? [...x.steps, x.deadline ? `Put the ${fmt(x.deadline)} deadline in your calendar` : null].filter(Boolean)
            : [x.action || `Open ${x.name}`, x.deadline ? `Put the ${fmt(x.deadline)} deadline in your calendar` : `Save ${x.name} to Saved`, "Log it here when it's done"],
        url: x.url,
        date: null,
        time: x.time || null,
        priceText: x.price || null,
        ticketUrl: x.date ? x.url : null,
        price: /^free$/i.test(x.price || "") ? "Free" : x.price ? "Paid" : null,
        deadline: x.deadline || null,
        address: x.place && x.place !== "Online" ? x.place : null,
        organizer: x.email ? { name: x.org || x.name, email: x.email } : null,
        draft: x.draft ? (c) => x.draft.replaceAll("{name}", c.name || "") : undefined,
        niche: !!x.niche,
        because: x.because || null,
        person: person ? { name: x.name, role: x.role || "", email: x.email || null, url: x.url } : null,
        source: `Checked on ${host(x.sourceUrl) || host(x.url)}`,
        verified: x.verified,
        researched: { name: x.name, org: x.org, kind: x.kind },
        channelId: ["community", "event", "place"].includes(x.kind) ? "r:" + x.url : null,
        domains: null,
      };
      if (x.date && x.kind === "event") return eventPair(base, { name: x.name, date: x.date, time: x.time, priceText: x.price, organizer: x.org, address: base.address, online: /online|virtual|zoom|webinar|livestream/i.test(x.place || "") });
      if (x.date) base.date = x.date;
      return [base];
    });
}

// Spawn a quest from a daily-question answer.
export function spawnFromAnswer(spawn) {
  // The answer leads to a real, researched item when there is one; otherwise no quest.
  const want = { credit: "person", workshop: "event", update: "person", thanks: "person", revisit: "event", show: "open_call", study: "person" }[spawn];
  const pool = fromResearch(researchFor(get().profile.goal));
  const t = pool.find((x) => x.researched.kind === want) || pool[0];
  return t ? build(t) : null;
}

export function questFromText(title, kind = "explore") {
  return build({
    id: "custom",
    kind,
    diff: "stretch",
    min: 15,
    title,
    why: "You asked Clover for this one.",
    steps: ["Do the smallest first step", "Log it"],
  });
}

// Comfort-zone preview quests for onboarding.
export const BOLD_PREVIEW = [
  { label: "Cosy", line: "Send one thank-you note", emoji: "heart" },
  { label: "Curious", line: "RSVP to a meetup this month", emoji: "seed" },
  { label: "Brave", line: "Volunteer at a festival", emoji: "bolt" },
  {
    label: "Chaos goblin",
    line: "Email a hero one bold question",
    emoji: "flame",
  },
];

export const STAGES = [
  { id: 0, label: "Just dreaming", sub: "Haven't started yet", emoji: "thought" },
  { id: 1, label: "Getting started", sub: "Some first steps", emoji: "seed" },
  { id: 2, label: "Building", sub: "Doing it, want more", emoji: "hammer" },
  {
    id: 3,
    label: "Leveling up",
    sub: "Known, want the next tier",
    emoji: "rocket",
  },
];

// Luck surface: how many different channels you used in 30 days, weighted by count.
export function surface(s = get()) {
  const since = Date.now() - 30 * 86400000;
  const kinds = {};
  for (const e of s.ledger)
    if (e.type === "seed" && e.at > since)
      kinds[e.kind] = (kinds[e.kind] || 0) + 1;
  const channels = Object.keys(kinds).length;
  const total = Object.values(kinds).reduce((a, b) => a + b, 0);
  return {
    kinds,
    channels,
    total,
    score: Math.round(
      Math.min(
        100,
        channels * 9 +
          Math.sqrt(total) * 8 +
          s.ledger.filter((e) => e.type === "win").length * 6,
      ),
    ),
  };
}

// Where you are: what you've already done on the path, as [done, next] pairs.
// Done ones are kept off the map; the rest become targets, in order.
const MILESTONES = {
  film: [
    ["Made a short film", "Finish a short you're proud of"],
    ["Shown work at a screening or festival", "Get a short into one festival"],
    ["Worked on someone else's set", "Crew on one set this season"],
    [
      "Have a regular crew (DP, editor, sound)",
      "Build a crew circle: DP, editor, sound",
    ],
    ["Pitched a project to a producer", "Pitch one project to a producer"],
    ["Been paid for film work", "Land a first paid gig"],
  ],
  music: [
    ["Released a track", "Release one finished track"],
    ["Played live", "Book a first live slot"],
    ["Collaborated with another artist", "Make one track with someone else"],
    ["Have listeners outside friends", "Reach 100 listeners you don't know"],
    ["Been paid for music", "Land a first paid gig"],
  ],
  writing: [
    ["Finished a piece", "Finish one piece start to end"],
    ["Published somewhere", "Get one piece published"],
    ["Have a writing group or editor", "Find a writing group or editor"],
    ["Pitched an editor or agent", "Pitch one editor or agent"],
    ["Been paid to write", "Land a first paid piece"],
  ],
  design: [
    ["Have a portfolio online", "Put a portfolio online"],
    ["Done work for a real client", "Do one project for a real client"],
    ["Shared work publicly", "Share work weekly in public"],
    ["Know designers in your field", "Meet 3 designers you admire"],
    ["Been paid for design", "Land a first paid project"],
  ],
  founder: [
    ["Talked to 10+ potential users", "Talk to 10 potential users"],
    ["Built a first version", "Ship a first version"],
    ["Have paying users", "Get a first paying user"],
    ["Have a co-founder or core team", "Find a co-founder or first hire"],
    ["Pitched an investor", "Pitch one investor or grant"],
  ],
  tech: [
    ["Shipped a side project", "Ship one side project"],
    ["Contributed to open source", "Land one open source contribution"],
    [
      "Spoken or written about your work",
      "Write or talk about one thing you built",
    ],
    [
      "Know people at places you'd like to work",
      "Meet 3 people where you'd love to work",
    ],
    ["Been referred for a role", "Get one warm referral"],
  ],
  job: [
    ["Have an up-to-date CV and profile", "Refresh your CV and profile"],
    ["Applied to roles you want", "Apply to 3 roles you actually want"],
    ["Had informational chats", "Have 2 informational chats"],
    ["Had interviews", "Land a first interview"],
    ["Been referred by someone", "Get one warm referral"],
  ],
  general: [
    ["Started working on it", "Take the first concrete step"],
    ["Shared it with people", "Tell 3 people what you're going for"],
    ["Know people already doing it", "Meet 3 people already doing it"],
    ["Have someone guiding you", "Find a mentor"],
    ["Had a first result", "Get a first small win in public"],
  ],
};
export const milestonesFor = (domain) =>
  (MILESTONES[domain] || MILESTONES.general).map(([done, next], i) => ({
    id: "m" + i,
    done,
    next,
  }));

export const CIRCLE = [
  {
    id: "mentor",
    short: "Mentor",
    label: "A mentor or someone ahead of me",
    gap: "Find a mentor who's a few steps ahead",
  },
  {
    id: "peers",
    short: "Peer",
    label: "Peers doing the same thing",
    gap: "Find 3 peers on the same path",
  },
  {
    id: "gate",
    short: "Hires or books",
    label: "Someone who hires, books or funds",
    gap: "Get on the radar of one person who picks",
  },
  {
    id: "audience",
    short: "Fan of my work",
    label: "People who follow my work",
    gap: "Grow a small circle who follow your work",
  },
];

// Build the luck map from what's done and who's around. Never repeats a done step.
export function mapFrom({ domain, done = [], circle = [] }) {
  const ms = milestonesFor(domain);
  const next = ms.filter((m) => !done.includes(m.id)).map((m) => m.next);
  const people = CIRCLE.filter((c) => !circle.includes(c.id)).map((c) => c.gap);
  // Interleave work steps and people gaps so the map covers both.
  const out = [];
  while (next.length || people.length) {
    if (next.length) out.push(next.shift());
    if (people.length) out.push(people.shift());
  }
  const list = out.length ? out : targetsFor(domain).map((t) => t.text);
  return list.slice(0, 6).map((text, k) => ({ id: "t" + k, text, on: k < 4 }));
}

export const stageFrom = (doneCount, total) =>
  doneCount === 0
    ? 0
    : doneCount / total < 0.4
      ? 1
      : doneCount / total < 0.8
        ? 2
        : 3;

// Every goal gets quests. Each day deals one card per goal first (up to five goals a day, rotating
// through the rest on later days), then fills to five with the strongest cards left, and makes sure
// one card is someone to contact (unless every goal that day is a love goal).
export function dealAll(opps = [], { day = null, seed = null, avoid = null, dayIndex = 0 } = {}) {
  const s = get();
  const onDay = day || today();
  const goals = (s.profile.goals || []).filter((g) => g.on !== false && !(g.pausedUntil && g.pausedUntil > onDay));
  if (goals.length < 2) {
    const one = deal(opps, { day, seed, avoid, goal: goals[0] || null });
    if (one.length || !goals.length) return one;
  }
  const lead = goals.find((g) => g.lead) || goals[0];
  const rest = goals.filter((g) => g !== lead);
  const off = rest.length ? dayIndex % rest.length : 0;
  const today5 = [lead, ...rest.slice(off), ...rest.slice(0, off)].slice(0, 5);
  const per = today5.map((g) => deal(opps, { day, seed, avoid, goal: g }));
  const picked = [];
  const seen = new Set();
  const take = (q) => {
    if (!q) return false;
    const k = (q.url || "") + "|" + q.title;
    if (seen.has(k) || picked.length >= 5) return false;
    seen.add(k);
    picked.push(q);
    return true;
  };
  for (const cards of per) cards.some(take);
  for (let round = 1; picked.length < 5 && round < 5; round++) for (const cards of per) cards.slice(round).some(take);
  // Nothing researched yet (or research failed): today still has something real to do, the next
  // step from each goal's own plan. These are swapped for researched quests as soon as research lands.
  if (!picked.length)
    for (const g of today5) {
      const k = (g.steps || []).findIndex((_, i) => !(g.done || []).includes(i));
      if (k < 0) continue;
      const q = questFromText(g.steps[k], "show");
      q.why = `The next step in your plan for “${g.text}”. Clover is still finding specific events, people and calls for it.`;
      q.goalId = g.id;
      q.goalText = g.text;
      q.stepOf = { goal: g.id, k };
      picked.push(q);
    }
  const contact = (q) => !!(q.wanted || q.person?.email || q.personId || q.organizer?.email);
  if (!picked.some(contact)) {
    const c = per.flatMap((cards, i) => (today5[i].domain === "love" ? [] : cards)).find((q) => contact(q) && !picked.includes(q));
    if (c) picked.length >= 5 ? (picked[picked.length - 1] = c) : picked.push(c);
  }
  return picked;
}
