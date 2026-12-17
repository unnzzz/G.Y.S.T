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
export function plan(p, d, date) {
  const { goal, stage, focus, city, comfort } = p;
  const field = domain(goal);
  const { key, place, unit, peer } = field;
  const advanced = stage >= 2;
  const near = city ? " in " + city : " near you";
  const context = goal.slice(0, 160);
  const query = (focus + " " + goal + " " + (city || "")).trim();
  const find = (t) =>
    "https://www.google.com/search?q=" + encodeURIComponent(t);
  const options = [[], [], []];
  function offer(i, title, channel, prep, why, url, weight = 0) {
    options[i].push({ i, title, channel, prep, why, url, weight });
  }
  const gentle = d.lightDay === date;
  const first = advanced
    ? "Pick one thing you’ve finished and note what you’d change."
    : "Write down the smallest version you can try before the weekend.";
  const goalWhy =
    "You chose “" + focus + "”. This gets you moving on it today.";
  if (key === "film") {
    const crew = /crew|team|actor|collaborat/i.test(focus);
    const audience = /seen|show|audience|festival/i.test(focus);
    const money = /fund|budget/i.test(focus);
    const msg = crew
      ? "I’m putting together a small film crew. Do you know a sound designer or cinematographer who might want to hear the idea?"
      : audience
        ? "I’m looking for a small screening that welcomes emerging directors. Is there one you’d recommend?"
        : money
          ? "Do you know of a grant or equipment library for independent filmmakers?"
          : "Would you read a page of my script and tell me where your attention drifts?";
    offer(
      0,
      crew
        ? "Ask for one crew introduction"
        : audience
          ? "Ask where to screen your film"
          : money
            ? "Ask about equipment loans"
            : "Find a first reader",
      "Ask",
      msg,
      advanced
        ? "You have work to share. Link one scene when you send this."
        : "A warm introduction can open a door before you have a reel.",
      null,
      4,
    );
    offer(
      1,
      crew
        ? "Scout a local filmmaker meetup"
        : audience
          ? "Shortlist a screening"
          : money
            ? "Check a film grant"
            : "Storyboard the opening shot",
      crew || audience ? "Show up" : money ? "Apply" : "Show",
      crew || audience
        ? "Check the organizer’s page for the next date. Prepare one question about " +
            (crew ? "finding a collaborator." : "submitting a short.")
        : money
          ? "Check eligibility, the official deadline and whether a work sample is required."
          : "Draw three frames. Show one decision your character makes without dialogue.",
      goalWhy,
      crew || money || audience
        ? find(
            (city || "local") +
              " " +
              (crew
                ? "filmmaker meetup"
                : money
                  ? "film grants"
                  : "short film screening submissions"),
          )
        : null,
      4,
    );
    offer(
      2,
      advanced ? "Pitch a two-person shoot" : "Make a silent scene",
      advanced ? "Ask" : "Explore",
      advanced
        ? "I’m testing a tiny film idea. Would you be up for a one-location shoot with just two people?"
        : "Record a beginning, a surprise and a reaction on your phone. Watch them back without sound.",
      "A small constraint makes it easier to finish something.",
      null,
      4,
    );
  }
  if (key === "work") {
    const interviews = /interview/i.test(focus);
    offer(
      0,
      interviews
        ? "Ask for a mock interview"
        : "Ask about a team’s hiring needs",
      "Ask",
      interviews
        ? "Could we do one practice interview question this week? I’d value honest feedback on my example."
        : "I’m exploring a new role. What’s one skill your team has struggled to hire for lately?",
      goalWhy,
      null,
      3,
    );
    offer(
      1,
      advanced
        ? "Audit your last application"
        : "Compare two role descriptions",
      "Apply",
      "Highlight a recurring requirement. Rewrite one résumé bullet with an example that proves it.",
      "Make your experience easier to recognize.",
      find(query + " job openings"),
      4,
    );
    offer(
      2,
      "Make a tiny work sample",
      "Show",
      "Pick one problem from a job description. Sketch a solution and one tradeoff. Save it for your next conversation.",
      "Give someone a reason to remember your application.",
      null,
      3,
    );
  }
  if (key === "friends") {
    offer(
      0,
      advanced ? "Invite someone back" : "Find a recurring club",
      "Explore",
      advanced
        ? "Choose a shared activity and suggest a specific day to repeat it."
        : "Pick a free event that meets at least twice a month. Check its next two dates.",
      "Repeated encounters make a second conversation easier.",
      advanced ? null : find("recurring local hobby clubs" + near),
      4,
    );
    offer(
      1,
      "Plan a low-key walk",
      "Ask",
      "I’m taking a walk this weekend. Want to catch up over coffee along the way?",
      "A specific invitation is easier to answer.",
      null,
      4,
    );
    offer(
      2,
      "Offer to help at an event",
      "Give",
      "I’d like to volunteer at an upcoming event. Is there a small task I could help with?",
      "A shared job gives you a natural way into the group.",
      null,
      3,
    );
  }
  if (key === "explore") {
    const topic = [
      "a conversation",
      "making something",
      "a new line of work",
      "something unfamiliar",
    ][stage];
    offer(
      0,
      "Follow a spark of curiosity",
      "Explore",
      "List three moments this week when you lost track of time. Circle the one you would repeat.",
      "We can start with curiosity and leave the big decision open.",
      null,
      5,
    );
    offer(
      1,
      [
        "Ask about a favorite hobby",
        "Make something small",
        "Sample a new role",
        "Explore a free class",
      ][stage],
      "Explore",
      [
        "Ask someone what they do for fun and why they keep going.",
        "Take a photo, write six lines or sketch a room. Notice which part you enjoyed.",
        "Look up a day in the life of a job you’re curious about. Note what surprised you.",
        "Choose a free public class you would usually scroll past. Check the date.",
      ][stage],
      "You wanted to try " + topic + ".",
      stage === 3 ? find("free public classes" + near) : null,
      5,
    );
    offer(
      2,
      "Try the opposite",
      "Explore",
      "Choose one familiar routine and change the setting or the people. Write down one thing you noticed.",
      "A small change exposes you to different possibilities.",
      null,
      4,
    );
  }
  if (key === "love") {
    offer(
      0,
      "Find a recurring group activity",
      "Explore",
      "Pick a public class built around an interest you genuinely enjoy. Save the next two dates.",
      goalWhy,
      find("public group classes" + near),
      5,
    );
    offer(
      1,
      "Plan a new social setting",
      "Show up",
      "Choose a public gathering that fits your schedule. Check transport and the organizer’s details.",
      "Shared interests give a conversation somewhere to start.",
      find("community events" + near),
      5,
    );
    offer(
      2,
      "Try a beginner workshop",
      "Explore",
      "Pick a group activity you have never tried. Bring a friend if you like.",
      "You can explore without putting pressure on the outcome.",
      find("beginner workshops" + near),
      5,
    );
  }
  if (key === "film" && stage === 0 && /finish|script/i.test(focus)) {
    offer(
      0,
      "Write one scene in three lines",
      "Plan",
      "Describe where the scene begins, what changes and what the character does next.",
      "A short scene gives you something to shoot without a crew.",
      null,
      6,
    );
  }
  const targets = p.targets.split("\n").filter(Boolean);
  const target =
    targets[Math.floor(Date.parse(date) / 86400000) % targets.length] || focus;
  offer(
    0,
    "Define a small win",
    "Plan",
    first + " Keep it connected to “" + focus + "”. Set a time to do it.",
    goalWhy,
  );
  offer(
    0,
    "Find a useful example",
    "Explore",
    "Find one example of “" +
      context +
      "”. Write down one early step you can borrow.",
    goalWhy,
    find(query + " first steps"),
  );
  offer(
    1,
    "Make time for " + unit,
    "Plan",
    "Block one session for “" +
      target +
      "”. Decide what you can finish in that time.",
    "A time and place turn an idea into a plan.",
  );
  offer(
    1,
    "Find " + place,
    "Show up",
    "Check the organizer’s next date and travel time. Bring a question about “" +
      focus +
      "”.",
    goalWhy,
    find(place + near + " " + goal),
  );
  offer(
    2,
    "Try a different setting",
    "Explore",
    "Test “" +
      target +
      "” in a place outside your normal routine. Note what gets easier.",
    "A fresh setting can lead to new encounters.",
  );
  if (key !== "love" && key !== "explore") {
    offer(
      0,
      "Ask " + (d.people.at(-1)?.name || peer) + " for a lead",
      "Ask",
      "I’m working toward “" +
        context +
        "”. Could you point me to a useful resource for “" +
        focus +
        "”?",
      "A specific question is easier to answer.",
      null,
      1,
    );
    offer(
      2,
      "Offer a small exchange",
      "Give",
      "I’m working on “" +
        context +
        "”. Would you like to swap feedback on one small piece of work this week?",
      goalWhy,
      null,
      1,
    );
  }
  if (gentle) {
    offer(
      0,
      "Save one idea for later",
      "Plan",
      "Write one sentence about “" +
        goal +
        "”. Leave the rest for another day.",
      "You asked for a lighter day.",
      null,
      100,
    );
    offer(
      1,
      "Revisit a small win",
      "Plan",
      "Name one step you already took. Save a detail that might help next time.",
      "No new commitments today.",
      null,
      100,
    );
    offer(
      2,
      "Make room for curiosity",
      "Explore",
      "Bookmark one example you like. No need to contact anyone.",
      "This is optional. Rest counts too.",
      null,
      100,
    );
  }
  if (key === "money") {
    const saving = /safety|expense|sav|budget/i.test(focus);
    offer(
      0,
      saving
        ? "Find one recurring expense"
        : "List one service you could offer",
      "Plan",
      saving
        ? "Open your latest statement privately. Flag one recurring charge to review. Keep the amounts off GYST."
        : "Write a one-line offer using a skill you already have. Include who it helps and one concrete result.",
      goalWhy,
      null,
      4,
    );
    offer(
      1,
      saving
        ? "Compare two lower-cost options"
        : "Check three freelance briefs",
      "Explore",
      saving
        ? "Check one bill for a lower-cost plan or discount. Note any cancellation fees before deciding."
        : "Find three current requests for your skill. Write down the deliverable each client needs.",
      goalWhy,
      null,
      4,
    );
  }
  if (key === "venture") {
    offer(
      0,
      "Define one potential customer",
      "Plan",
      "Finish this sentence. I help ___ do ___ without ___. Then name one place those people gather.",
      goalWhy,
      null,
      4,
    );
    offer(
      1,
      "Test the problem first",
      "Ask",
      "I’m trying to understand a problem people in your field deal with. Could I ask what made it hard the last time it came up?",
      "One real story can change what you decide to build.",
      null,
      4,
    );
  }
  if (key === "health") {
    offer(
      0,
      "Pair a habit with a cue",
      "Plan",
      "Choose one small, comfortable action tied to your ambition. Finish “After I ___, I will ___.” Put the cue somewhere visible.",
      goalWhy,
      null,
      4,
    );
  }
  if (key === "creative") {
    offer(
      0,
      "Make a rough first version",
      "Plan",
      advanced
        ? "Revisit your latest piece. Pick the one detail a viewer should remember and make it stand out."
        : "Set a short timer. Make one rough sketch, sentence or recording. Stop before you start editing.",
      goalWhy,
      null,
      4,
    );
  }
  if (+comfort === 1 && key !== "love") {
    offer(
      0,
      "Map a first step on your own",
      "Plan",
      "Write down what you can do without waiting on anyone for “" +
        focus +
        "”. Pick a time to start.",
      goalWhy,
      null,
      12,
    );
  }
  const score = (x) =>
    x.weight +
    (["Ask", "Give"].includes(x.channel) ? (comfort - 2) * 2 : 0) +
    d.log
      .filter((l) => l.goal === goal && l.channel === x.channel)
      .reduce(
        (n, l) =>
          n + Math.min(2, l.wins.length) * 2 + (l.mood === "Hard" ? -0.5 : 0),
        0,
      ) -
    Object.entries(d.plans)
      .filter(([k]) => k < date)
      .sort()
      .slice(-2)
      .reduce(
        (n, [, items]) => n + (items.some((y) => y.title === x.title) ? 7 : 0),
        0,
      );
  const time = gentle ? 6 : +p.time;
  return options.map((pool, i) => {
    const x = pool
      .filter((item) => !gentle || item.weight === 100)
      .sort((a, b) => score(b) - score(a))[0];
    const min = Math.floor(time / 6),
      mid = Math.floor(time / 2);
    return { ...x, min: [min, mid, time - min - mid][i], why: x.why };
  });
}
