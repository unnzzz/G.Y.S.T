// "Try with sample data": fills People, Garden and Board with clearly labelled, fictional
// examples for the user's goal, so a new account doesn't look empty. One tap removes it.
import { get, set, uid } from "./store.js";
import { build } from "./engine.js";
import { questsForDomain, GOAL_QUESTS } from "./goalquests.js";

const NAMES = [
  "Priya Shah",
  "Marcus Bell",
  "Lena Park",
  "Sam Reyes",
  "Dana Ortiz",
  "Jordan Lee",
  "Ruth Okafor",
  "Alex Kim",
  "Nora Lind",
  "Jamie Chen",
  "Theo Grant",
  "Maya Brooks",
];
const ROLES = {
  film: [
    "Shorts Programmer at Riverside Film Festival",
    "Editor",
    "Director of Photography",
    "Producer at Halfmoon Films",
    "Sound Designer",
    "Film Society organiser",
    "Casting Director",
    "Screenwriter",
  ],
  music: [
    "Talent Buyer at The Blue Door",
    "Producer",
    "Session Drummer",
    "Playlist Curator",
    "Open Mic Host",
    "Sound Engineer",
    "Music Journalist",
    "Label A&R",
  ],
  writing: [
    "Fiction Editor at The Lakeshore Review",
    "Literary Agent",
    "Bookstore Events Manager",
    "Writing Group Lead",
    "Journalist",
    "Poet",
    "MFA Instructor",
    "Newsletter Writer",
  ],
  design: [
    "Design Director at Brightside Studio",
    "Product Designer",
    "Art Director",
    "UX Researcher",
    "Design Recruiter",
    "Illustrator",
    "AIGA Chapter Lead",
    "Brand Designer",
  ],
  founder: [
    "Partner at Harbor Ventures",
    "Founder",
    "Angel Investor",
    "Accelerator Manager",
    "Product Lead",
    "Growth Marketer",
    "Startup Lawyer",
    "Engineer",
  ],
  tech: [
    "Staff Engineer",
    "Engineering Manager",
    "Meetup Organiser",
    "Open Source Maintainer",
    "Tech Recruiter",
    "Developer Advocate",
    "CTO",
    "Data Scientist",
  ],
  job: [
    "Hiring Manager",
    "Recruiter",
    "Team Lead",
    "Career Coach",
    "Alumni Mentor",
    "HR Business Partner",
    "Former Colleague",
    "Industry Analyst",
  ],
  general: [
    "Mentor",
    "Community Organiser",
    "Peer",
    "Coach",
    "Event Host",
    "Former Colleague",
    "Friend of a friend",
    "Local Expert",
  ],
};
const PLACES = [
  "Local Shorts Night",
  "Open Studio Day",
  "Library talk",
  "Coffee chat",
  "Workshop",
  "Festival mixer",
];

export function loadSample() {
  const s = get();
  const roles = ROLES[s.profile.domain] || ROLES.general;
  const now = Date.now();
  const days = (n) => now - n * 86400000;
  set((st) => {
    const people = roles.map((role, k) => ({
      id: uid(),
      name: NAMES[k],
      role,
      where: PLACES[k % PLACES.length],
      hook: [
        "Loves long takes",
        "Grew up in Detroit",
        "Runs every Sunday",
        "Collects zines",
        "Just moved here",
        "Ex-teacher",
        "Big on documentaries",
        "Plays bass",
      ][k],
      link: "",
      email: NAMES[k].toLowerCase().replace(" ", ".") + "@example.org",
      lastContact: days(2 + k * 4),
      addedAt: days(20 + k),
      warmth: 1 + (k % 4),
      inField: k < 5,
      sample: true,
    }));
    st.people.push(...people);
    const kinds = ["ask", "show_up", "show", "give", "apply", "follow"];
    const seeds = Array.from({ length: 9 }, (_, k) => ({
      id: uid(),
      type: "seed",
      at: days(1 + k * 2),
      text: [
        "Emailed a programmer",
        "Went to Local Shorts Night",
        "Posted a 30-second teaser",
        "Thanked an editor",
        "Submitted to a festival",
        "Followed up with Lena",
        "Answered a crew call",
        "Asked for portfolio notes",
        "Joined the film society",
      ][k],
      kind: kinds[k % kinds.length],
      xp: 10,
      personId: people[k % people.length].id,
      sample: true,
    }));
    const wins = [
      {
        id: uid(),
        type: "win",
        at: days(3),
        text: "Priya invited me to the programmers' mixer",
        from: seeds[0].id,
        kind: "ask",
        sample: true,
      },
      {
        id: uid(),
        type: "win",
        at: days(1),
        text: "Got a reply with notes on my cut",
        from: seeds[3].id,
        kind: "give",
        sample: true,
      },
    ];
    st.ledger.push(...seeds, ...wins);

    // Quest history for the calendar: 2–3 cards a day for the last 12 days.
    const lib = questsForDomain(st.profile.domain).length
      ? questsForDomain(st.profile.domain)
      : GOAL_QUESTS.filter((q) => q.domains.includes("general"));
    const iso = (n) => {
      const d = new Date(now - n * 86400000);
      return d.toISOString().slice(0, 10);
    };
    for (let n = 1; n <= 12; n++) {
      const key = iso(n);
      if (st.deals[key]?.length) continue;
      const ids = [];
      for (let k = 0; k < 3; k++) {
        const t = lib[(n * 3 + k) % lib.length];
        const q = build(t);
        q.createdAt = now - n * 86400000;
        q.sample = q.sample || {
          sample: true,
          people: [],
          places: [],
          events: [],
          steps: [],
          draft: null,
        };
        q.isSample = true;
        if ((n + k) % 3 !== 2) {
          q.status = "done";
          q.doneAt = q.createdAt + 6 * 3600000;
          q.followed = true;
          q.checkedBack = true;
        } else q.status = "skipped";
        st.quests[q.id] = q;
        ids.push(q.id);
      }
      st.deals[key] = ids;
    }
    // Upcoming dated quests (events from the goal library's sample details).
    lib
      .flatMap((t) =>
        t.sample
          ? t.sample({ city: st.profile.city, name: st.profile.name }).events
          : [],
      )
      .slice(0, 6)
      .forEach((e, k) => {
        const q = build({
          id: "sample-event",
          kind: "show_up",
          diff: "stretch",
          min: 90,
          title: "Go to " + e.title,
          why: () =>
            "A room full of people in your field. Pick one person to say hi to.",
          steps: [
            `${/free/i.test(e.price) ? "RSVP" : "Get a ticket"} (${e.price})`,
            `Plan the trip to ${e.address}`,
            "Say hi to one person and add them in People",
          ],
        });
        Object.assign(q, {
          date: e.date + "T" + (e.time ? to24(e.time) : "19:00") + ":00",
          time: e.time,
          address: e.venue + ", " + e.address,
          priceText: e.price,
          source: "Sample",
          isSample: true,
          status: "planned",
          sample: {
            sample: true,
            people: [],
            places: [],
            events: [e],
            steps: [],
            draft: null,
          },
        });
        st.quests[q.id] = q;
      });

    // Manifest board: four dreams for the goal, each with a plan.
    const dreams = DREAMS[st.profile.domain] || DREAMS.general;
    dreams.forEach((d, k) =>
      st.pins.push({
        id: uid(),
        sector: st.profile.sectors[0] || "career",
        at: days(10 - k),
        evidence: k === 0 ? [wins[0].id] : [],
        sample: true,
        img: "",
        ...d,
      }),
    );
    st.sampleLoaded = true;
  });
}

export function clearSample() {
  set((st) => {
    st.people = st.people.filter((p) => !p.sample);
    st.ledger = st.ledger.filter((e) => !e.sample);
    st.pins = st.pins.filter((p) => !p.sample);
    for (const [id, q] of Object.entries(st.quests))
      if (q.isSample) delete st.quests[id];
    for (const k of Object.keys(st.deals)) {
      st.deals[k] = st.deals[k].filter((id) => st.quests[id]);
      if (!st.deals[k].length) delete st.deals[k];
    }
    st.sampleLoaded = false;
  });
}

const to24 = (t) => {
  const m = String(t).match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!m) return "19:00";
  let h = +m[1] % 12;
  if (/pm/i.test(m[3])) h += 12;
  return String(h).padStart(2, "0") + ":" + m[2];
};

const DREAMS = {
  film: [
    {
      wish: "My short premieres at a festival",
      outcome: "Sitting in a full room while it plays",
      obstacle: "I keep re-editing instead of submitting",
      plan: "If a cut is 90% there, then I submit it that week",
      emoji: "film",
    },
    {
      wish: "A crew I trust",
      outcome: "DP, editor and sound I can call for every project",
      obstacle: "I don't ask people to work with me",
      plan: "If I like someone's work, then I message them within 24 hours",
      emoji: "video",
    },
    {
      wish: "First paid directing job",
      outcome: "A music video or ad with a real budget",
      obstacle: "No reel to send",
      plan: "If I finish a project, then I cut 30 seconds for the reel that night",
      emoji: "coin",
    },
    {
      wish: "A mentor who's made a feature",
      outcome: "Monthly notes from someone 10 years ahead",
      obstacle: "Feels like asking for too much",
      plan: "If I meet a director I admire, then I ask one narrow question",
      emoji: "compass",
    },
  ],
  general: [
    {
      wish: "Doing the work I want, paid",
      outcome: "A first real yes",
      obstacle: "I wait to feel ready",
      plan: "If I'm unsure, then I ship the small version",
      emoji: "star",
    },
    {
      wish: "A circle of people on the same path",
      outcome: "Three peers I talk to monthly",
      obstacle: "I don't follow up",
      plan: "If I meet someone good, then I follow up within 2 days",
      emoji: "users",
    },
    {
      wish: "A mentor",
      outcome: "Regular notes from someone ahead",
      obstacle: "Asking feels awkward",
      plan: "If I admire someone, then I ask one narrow question",
      emoji: "compass",
    },
    {
      wish: "Work people can find",
      outcome: "Strangers reach out because they saw my work",
      obstacle: "I hide unfinished work",
      plan: "If I make progress, then I post one thing that day",
      emoji: "megaphone",
    },
  ],
};
