// "Try with sample data": fills People, Garden and Board with clearly labelled, fictional
// examples for the user's goal, so a new account doesn't look empty. One tap removes it.
import { get, set, uid } from "./store.js";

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
    st.sampleLoaded = true;
  });
}

export function clearSample() {
  set((st) => {
    st.people = st.people.filter((p) => !p.sample);
    st.ledger = st.ledger.filter((e) => !e.sample);
    st.sampleLoaded = false;
  });
}
