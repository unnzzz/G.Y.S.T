// Local planning stays available offline. A user can always correct a suggested focus.
const fields = [
  [
    "film",
    /\b(film\w*|cinema\w*|director|movies?|short films?|screenplay)\b/i,
    "Creativity",
    "a short film",
    "film crew",
    "a scene",
    "a screening",
    ["Build a crew", "Get my film seen", "Find funding", "Finish a script"],
  ],
  [
    "work",
    /\b(jobs?|hire\w*|hiring|intern\w*|careers?|resume|interview\w*|promotion|work at|employ\w*)\b/i,
    "Career",
    "a role",
    "a former coworker",
    "a work sample",
    "an industry meetup",
    [
      "Find openings",
      "Meet insiders",
      "Improve my portfolio",
      "Practice interviews",
    ],
  ],
  [
    "friends",
    /friend|social life|community|lonely|meet (new )?people/i,
    "Friends",
    "a new friendship",
    "a neighbor",
    "an invitation",
    "a recurring local club",
    ["Meet new people", "Find my community", "Reconnect", "Make plans stick"],
  ],
  [
    "love",
    /\b(love|dating|dates?|relationship\w*|soulmate|partner|marriage)\b/i,
    "Love",
    "a social activity",
    "a group",
    "a class",
    "a public group activity",
    [
      "Try new activities",
      "Feel more confident",
      "Meet people naturally",
      "Get out more",
    ],
  ],
  [
    "money",
    /financ|money|income|debt|earn|savings?|save more|budget|freelanc/i,
    "Money",
    "a financial priority",
    "a trusted peer",
    "a weekly budget",
    "a free financial workshop",
    ["Earn more", "Cut expenses", "Find clients", "Build a safety net"],
  ],
  [
    "health",
    /gym|fitness|run\b|running|marathon|weight|health|exercise|sleep/i,
    "Health",
    "a sustainable habit",
    "an accountability partner",
    "a practice session",
    "a beginner group session",
    ["Find a group", "Make time", "Stay consistent", "Try something new"],
  ],
  [
    "creative",
    /write|author|book|novel|music|design|artist|paint|photo|creativ|sing|guitar/i,
    "Creativity",
    "a creative project",
    "a fellow creator",
    "a rough draft",
    "a creative workshop",
    [
      "Finish a project",
      "Find collaborators",
      "Share my work",
      "Improve a skill",
    ],
  ],
  [
    "venture",
    /business|startup|founder|launch|app\b|company/i,
    "Career",
    "a business",
    "a potential customer",
    "a prototype",
    "a founder meetup",
    ["Find customers", "Test an idea", "Build a team", "Pitch my project"],
  ],
  [
    "explore",
    /^(?:i (?:really )?(?:don.?t know|am lost)|no idea|not sure|unsure|idk|be happy|be successful|something new|explore|find myself|better life|get my sh\w*t together|figure|i.?m (?:lost|not sure)|i want to (?:be happier|explore|be successful|do something|change my life|be happy))/i,
    "Explore",
    "a new interest",
    "a curious friend",
    "a small experiment",
    "an open class",
    [
      "Meet people",
      "Try a creative project",
      "Explore a career",
      "Surprise me",
    ],
  ],
  [
    "general",
    /./,
    "Personal",
    "your ambition",
    "someone a step ahead",
    "a small experiment",
    "an introductory workshop",
    ["Find my first step", "Meet people", "Make time", "Get feedback"],
  ],
];
export function domain(goal) {
  const [key, , sector, aim, peer, unit, place, options] =
    fields.find((f) => f[1].test(goal)) || fields.at(-1);
  return { key, sector, aim, peer, unit, place, options };
}
export function splitGoals(text) {
  return [
    ...new Set(
      text
        .split(
          /\n|;|\s+\+\s+|\s+and\s+(?=(?:i |also |get |make |become |learn |meet |move |find |run |save |start |write |improve |build |earn |lose |travel |create |direct |grow |get |go |do |have ))|,\s*(?=(?:find|make|learn|meet|travel|become|save|run|build|write|start|get) )/i,
        )
        .map((s) =>
          s
            .trim()
            .replace(
              /^(?:also |i (?:really )?(?:want|need|would like) to )/i,
              "",
            ),
        )
        .filter(Boolean),
    ),
  ];
}
export function stageOf(goal) {
  if (/never|first time|beginner|no experience|just starting/i.test(goal))
    return 0;
  if (
    /\b(already|completed|directed|made (?:my|a|one|two|\d)|built|published|years? (in|of)|experienced|professional)\b/i.test(
      goal,
    )
  )
    return 2;

  return null;
}
export function stages(key) {
  if (key === "film")
    return [
      "I’m starting from scratch",
      "I’ve shot a few scenes",
      "I’ve directed a film",
      "I work in film",
    ];
  if (key === "work")
    return [
      "Exploring roles",
      "Getting my résumé ready",
      "Already applying",
      "Getting interviews",
    ];
  if (key === "friends")
    return [
      "I’m new here",
      "I know a few people",
      "I’ve joined a group",
      "I want deeper friendships",
    ];
  if (key === "explore")
    return [
      "A conversation",
      "Making something",
      "A different career",
      "I’m open to surprises",
    ];
  return [
    "Just curious",
    "I’ve taken a few steps",
    "I have experience",
    "I want a bigger challenge",
  ];
}
import { makePlan } from "./quests.js";
export function plan(p, d, date) {
  return makePlan(p, d, date, domain(p.goal));
}
