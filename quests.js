// All matching happens on-device. Public sources are starting points, never claims of availability.
const link = (where, url, label = "Open source") => ({ where, url, label });
const search = (where, query) =>
  link(
    where,
    "https://www.google.com/search?q=" + encodeURIComponent(query),
    "Search listings",
  );
export const maps = (term) =>
  "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(term);
const library = (city) => {
  const places = [
    [
      /^ann arbor\b/i,
      "Ann Arbor District Library",
      "https://aadl.org/events",
      "Downtown · 343 S Fifth Ave, Ann Arbor",
    ],
    [
      /^(new york|nyc|manhattan)\b/i,
      "New York Public Library",
      "https://www.nypl.org/events",
    ],
    [
      /^(los angeles|la)\b/i,
      "Los Angeles Public Library",
      "https://www.lapl.org/events",
    ],
    [
      /^(san francisco|sf)\b/i,
      "San Francisco Public Library",
      "https://sfpl.org/events",
    ],
    [
      /^toronto\b/i,
      "Toronto Public Library",
      "https://tpl.ca/programs-and-classes/",
    ],
  ].find(([re]) => re.test(city));
  if (places)
    return { ...link(places[1], places[2], "See events"), address: places[3] };
  return search(
    "Public library events" + (city ? " · " + city : " nearby"),
    (city || "near me") + " public library events calendar",
  );
};
const vocab = {
  film: /\b(crew|director|sound|cinematograph\w*|camera|gaffer|videograph\w*|post.production|screenwrit\w*|film\w*|producer|actor|dp|cinema|screening)\b/i,
  work: /\b(manager|recruit\w*|hiring|employer|colleague|co.?worker|mentor|interview\w*)\b/i,
  friends: /\b(friend|neighbou?r|club|classmate|book club|hiking|coffee)\b/i,
  money: /\b(client|freelanc\w*|customer|commission\w*)\b/i,
  venture: /\b(customer|client|user|founder|startup|business|entrepreneur)\b/i,
  creative:
    /\b(artist|author|editor|designer|writer|musician|photographer|singer|illustrator)\b/i,
  health: /\b(run\w*|sports?|fitness|walk\w*|gym|coach|yoga)\b/i,
};
const ignore =
  /^(my|the|have|new|find|more|get|make|start|launch|become|want|meet|with|into|from|for|and|work|people|about|build|just|first|job|learn|some|already|your|this|can|how|them|someone|need|that|really|help|next|good|time|other|looking|year|what|where|best|take|more|like|have|open|feedback|better|come|know|self|test|there|when|something|want|life|little|improve|project|practice|beginner|idea|their)$/;
const terms = (text) =>
  [...new Set(text.toLowerCase().match(/[\p{L}\d+#]{3,}/gu) || [])].filter(
    (w) => !ignore.test(w),
  );
function match(people, field, p, exclude, skill) {
  const keywords = terms(p.goal + " " + p.focus);
  return people
    .map((a) => {
      const bio = (a.note + " " + a.place).toLowerCase();
      const tokens = terms(bio);
      const hits = keywords.filter((w) => tokens.includes(w)).length;
      const score =
        (skill?.test(bio) ? 6 : 0) +
        (vocab[field]?.test(bio) ? 2 : 0) +
        hits * 3;
      return { a, score };
    })
    .filter(
      ({ a, score }) =>
        score &&
        a.name &&
        !exclude.has(a.name) &&
        !/do(n['’]?t| not) contact|no contact|declined|unsubscribed|don['’]?t (email|message)/i.test(
          a.note,
        ),
    )
    .sort(
      (a, b) => b.score - a.score || String(b.a.date).localeCompare(a.a.date),
    )[0]?.a;
}
export const routeLine = (x) => [x.who, x.where].filter(Boolean).join(" · ");
export const instructions = (x) =>
  [
    routeLine(x),
    ...(x.steps || []).map((s, i) => `${i + 1}. ${s}`),
    x.prep,
    x.url,
  ]
    .filter(Boolean)
    .join("\n");
export function position(x, a) {
  if (!a) return x;
  const name = a.name.trim();
  return {
    ...x,
    title: x.personal.replace("{name}", name),
    who: name,
    contact: name,
    where: "Your messages · " + a.place,
    url: a.link || null,
    label: a.link ? "Open profile" : null,
    email: a.email || "",
    formOnly: false,
    why: "Your People notes from " + a.place + " match this request. " + x.why,
    prep: "Hi " + name.split(/\s+/)[0] + ", " + x.message,
    steps: [
      "Open your conversation with " +
        name +
        ". Check your note from " +
        a.place +
        " and make sure the ask fits.",
      "Add one detail you remember. If you’ve already asked, wait for a reply.",
      "Review the draft, then send it in your usual thread or save it for later.",
    ],
  };
}
export function makePlan(p, d, date, field) {
  const { goal, stage = 1, focus = field.options[0] } = p;
  const { key } = field;
  const online = p.travel === "online",
    city = online ? "" : (p.city || "").trim();
  const advanced = stage >= 2,
    gentle = d.lightDay === date,
    comfort = +p.comfort || 2;
  const near = online ? " · Online" : city ? " · " + city : " nearby";
  const local = (kind, query) =>
    search(
      kind + near,
      (online ? "online virtual" : city || "near me") + " " + query,
    );
  const priority = "You picked “" + focus + "”.";
  const libraryPage = online
    ? link(
        "New York Public Library · filter for online events",
        "https://www.nypl.org/events",
        "See events",
      )
    : library(city);
  const pool = [[], [], []];
  function offer(
    i,
    title,
    channel,
    dest,
    steps,
    prep,
    why = priority,
    weight = 5,
  ) {
    const card = { i, title, channel, ...dest, steps, prep, why, weight };
    pool[i].push(card);
    return card;
  }
  function note(i, title, where, steps, prep, why, weight) {
    return offer(i, title, "Plan", { where }, steps, prep, why, weight);
  }
  function ask(i, title, personal, fallback, message, why, skill, weight) {
    const card = offer(
      i,
      title,
      "Ask",
      fallback,
      [
        fallback.start,
        "Check that questions like this are welcome. Personalize the draft with one detail from the thread or listing.",
        "Review it once. Send a single note or save a draft if you need more context.",
      ],
      message,
      why,
      weight,
    );
    delete card.start;
    if (fallback.url) card.formOnly = true;
    card.personal = personal;
    card.message = message;
    card.skill = skill;
  }
  function event(i, title, source, who, what, opener, why, weight) {
    offer(
      i,
      title,
      "Show up",
      { ...source, who },
      [
        what,
        "Open the organizer’s own listing. Check the date, price, access and exact location before you go.",
        "Save the time and meeting point. If nothing fits, bookmark the organizer’s next update.",
      ],
      opener,
      why,
      weight,
    );
  }
  const workshop = (topic) =>
    event(
      1,
      "Find a " + topic + " session",
      local(
        topic + " groups",
        topic + " group workshops beginner events calendar",
      ),
      "Workshop host",
      "Look for a hands-on " +
        topic +
        " session with a named instructor and time for questions.",
      "Is there anything I should bring to take part in the first session?",
      "A scheduled session gives you a place to practice and a person to ask.",
      4,
    );
  const lounge = (room, slug, who, start) => ({
    ...link(
      "Stage 32 · " + room,
      "https://www.stage32.com/lounge/" + slug,
      "Open lounge",
    ),
    who,
    start,
  });
  const meetup = (topic) => ({
    ...local(topic + " groups", topic + " meetup events organizer"),
    who: "The organizer listed on the event page",
    start:
      "Open a recent " +
      topic +
      " listing and use its public organizer contact option.",
  });
  if (gentle) {
    note(
      0,
      "Leave a one-line reminder",
      "Notes · pinned note",
      [
        "Open a new note titled “" + focus + "”.",
        "Finish the sentence below. Pin it and stop.",
      ],
      "When I have energy again, the first thing I’ll open is …",
      "You asked for a lighter day.",
    );
    note(
      1,
      "Save a small win",
      "GYST · Ledger",
      [
        "Look at your last entry for “" +
          goal +
          "”. If it’s your first day, use today’s check-in.",
        "Write what felt manageable. Keep it in a private note.",
      ],
      "One thing I managed was … It helped when …",
      "No new commitments today.",
    );
    note(
      2,
      "Bookmark one bright spot",
      "Photos · Favorites",
      [
        "Scroll through the last seven days in your camera roll.",
        "Favorite one image that gives you an idea or makes you smile.",
      ],
      "I’d like to remember this because …",
      "Rest counts too.",
    );
  } else {
    switch (key) {
      case "film": {
        const crew = /crew|team|actor|collaborat/i.test(focus);
        const money = /fund|budget|grant/i.test(focus);
        const audience = /seen|screen|festival|audience|distribut/i.test(focus);
        const script = /script|writing|story/i.test(focus);
        const ann = /^ann arbor\b/i.test(city);
        const intro = lounge(
          "Introduce Yourself",
          "introduce_yourself",
          "A crew member inviting collaborations",
          "Find a recent introduction from a cinematographer or sound recordist who welcomes short film projects. Check where they work.",
        );
        if (crew || (!money && !audience && !script)) {
          Object.assign(intro, {
            who: "Stage 32 · filmmakers and production crew",
            start:
              "Open Introduce Yourself. Check the posting rules, then start a brief introduction with your role and city.",
          });
          ask(
            0,
            "Ask Stage 32 for a sound lead",
            "Ask {name} for a sound lead",
            intro,
            "I’m planning a one-room short" +
              (city ? " in " + city : "") +
              ". Could you point me to a location sound recordist who takes on small shoots? I can send the scene and budget first.",
            "A crew referral can get you a sound lead before you have a full reel.",
            /sound|crew|cinematograph|producer|\bdp\b/i,
          );
        } else if (audience) {
          ask(
            0,
            "Ask a producer where to screen",
            "Ask {name} where to screen",
            lounge(
              "Introduce Yourself",
              "introduce_yourself",
              "A short film producer offering advice",
              "Find a producer who mentions a recent festival screening and invites questions.",
            ),
            "Which short film program gave you the most useful audience feedback? I’m building a shortlist for my own film.",
            "Start with a screening someone has experienced.",
            /festival|producer|screening/i,
          );
        } else if (money) {
          ask(
            0,
            "Ask about a camera loan",
            "Ask {name} about gear loans",
            {
              ...local(
                "Camera rental houses",
                "cinema camera rental student rates contact",
              ),
              who: "Camera rental desk",
              start:
                "Find the rental desk’s public inquiry form. Check the posted rates first.",
            },
            "Do you offer a one-day indie rate for a camera, lens and tripod? What deposit and insurance would I need?",
            "A real equipment quote anchors your budget.",
            /camera|rental|cinematograph/i,
          );
        } else {
          ask(
            0,
            "Find a first reader",
            "Ask {name} to read one page",
            lounge(
              "Screenwriting",
              "screenwriting",
              "A writer offering a script swap",
              "Find a recent script feedback exchange. Check the length and genre the writer accepts.",
            ),
            "Would you trade one page of notes? I’d love to know where the main character’s intention gets unclear. I’ll read your page in return.",
            "One specific question makes feedback easier to give.",
            /writer|script/i,
          );
        }
        if (script) {
          note(
            0,
            "Write one scene in three lines",
            "Notes · new scene",
            [
              "Set it in a kitchen. Give the character an envelope they must hide.",
              "Write one line each for the setup, interruption and choice. Skip dialogue.",
            ],
            "An envelope on the counter. A key turns in the door. They slide the envelope into the freezer.",
            "Three beats give you something you can shoot alone.",
            advanced ? 3 : 7,
          );
          note(
            1,
            "Storyboard a reveal in three shots",
            "Paper or Notes · drawing tools",
            [
              "Draw a wide shot showing the hiding place. Mark where the actor stands.",
              "Draw the insert of the object, then a close-up of the reaction.",
              "Add a duration below each frame and read the sequence with a timer.",
            ],
            "Wide · 4 seconds / Insert · 2 seconds / Reaction · 3 seconds",
          );
        } else if (money) {
          offer(
            1,
            "Check one Film Independent grant",
            "Apply",
            {
              ...link(
                "Film Independent · Grants & Awards",
                "https://www.filmindependent.org/programs/grants-and-awards/",
                "See grants",
              ),
              who: "The program team named in the guidelines",
            },
            [
              "Choose a program matching your format and production stage.",
              "Check residency, membership, deadline and application costs on its own page.",
              "Save one eligible program and list the missing materials. If none fit, note the disqualifying rule.",
            ],
            "Program / Eligible format / Deadline and time zone / Sample required",
          );
        } else if (audience) {
          offer(
            1,
            "Check a short film submission",
            "Apply",
            {
              ...link(
                "FilmFreeway · Festivals",
                "https://filmfreeway.com/festivals",
                "Browse festivals",
              ),
              who: "Festival submissions team",
            },
            [
              "Filter for shorts and festivals accepting submissions" +
                (city ? " around " + city : "") +
                ".",
              "Compare runtime, premiere status, date and fee against the festival’s own rules.",
              "Save the festival URL with a deadline reminder. No payment needed.",
            ],
            "Title / Runtime / Premiere rule / Fee / Deadline",
          );
        } else if (ann) {
          offer(
            1,
            "Volunteer with Ann Arbor Film Festival",
            "Give",
            {
              ...link(
                "Ann Arbor Film Festival · Ann Arbor, MI",
                "https://forms.gle/V2nJp66ZRirhdcev5",
                "Open volunteer form",
              ),
              who: "AAFF volunteer team",
              email: "volunteers@aafilmfest.org",
              official: "https://www.aafilmfest.org/volunteer",
              source: "AAFF",
            },
            [
              "Open the volunteer form. Enter your name, email and whether you’ve volunteered before.",
              "Choose “General festival support” for ticket scanning. If you shoot events, there’s also a photography and videography option.",
              "Paste the note below into “Anything you’d like to share?” Add your availability. Wait for a confirmed time and venue before traveling.",
            ],
            "I’m an aspiring director in Ann Arbor and would love to help with ticket scanning or special events. Could you share the available shifts and the volunteer check-in location?",
            "Ticket scanning puts you alongside festival organizers and filmmakers. You can volunteer even when submissions are closed.",
          );
        } else {
          const schedule = /^(nyc|new york|manhattan)\b/i.test(city)
            ? link(
                "Film at Lincoln Center · New York",
                "https://www.filmlinc.org/calendar/",
                "See screenings",
              )
            : /^london\b/i.test(city)
              ? link(
                  "BFI · London",
                  "https://www.bfi.org.uk/whats-on",
                  "See screenings",
                )
              : !city || /^(la|los angeles)\b/i.test(city)
                ? link(
                    "Film Independent · Events",
                    "https://www.filmindependent.org/events/",
                    "See events",
                  )
                : local(
                    "Filmmaker Q&As",
                    "film society director Q&A screening calendar",
                  );
          event(
            1,
            "Pick a screening with a crew Q&A",
            schedule,
            "Q&A moderator or credited cinematographer",
            "Find a screening with a filmmaker discussion" +
              (!city ? " or online panel" : "") +
              ". Check who’s speaking.",
            "How did you find the person who recorded sound on your first short?",
            "A crew Q&A gives you a reason to start a conversation.",
          );
        }
        if (advanced)
          ask(
            2,
            "Pitch a two-person shoot",
            "Pitch {name} a two-person shoot",
            lounge(
              "Cinematography",
              "cinematography",
              "A camera operator open to collaborations",
              "Look for a recent collaboration thread. Check location and availability before pitching.",
            ),
            "Could I send you a one-page brief for a two-person camera test? One room, three shots, no dialogue. We’d agree on time, rates and credit before committing.",
            "A bounded pitch is easier to evaluate.",
            /camera|cinematograph|\bdp\b/i,
          );
        note(
          2,
          "Shoot a silent reveal",
          "Phone camera · a table by a window",
          [
            "Prop the phone horizontally. Record a wide shot of a hand hiding a key.",
            "Cut to the key, then film a reaction. Keep each shot under five seconds.",
            "Play the clips on mute. Reshoot only the moment that’s hard to follow.",
          ],
          "Wide shot → hidden key → reaction. Can I follow the choice without sound?",
          "A finished micro-scene doubles as a future crew brief.",
          advanced ? 3 : 6,
        );
        break;
      }
      case "work": {
        const interview = /interview/i.test(focus);
        const role = terms(goal)
          .filter((w) => !["jobs", "career", "position", "role"].includes(w))
          .join(" ");
        ask(
          0,
          interview
            ? "Ask for one mock interview question"
            : "Ask a former coworker about hiring",
          interview
            ? "Practice an interview with {name}"
            : "Ask {name} about hiring",
          {
            ...link(
              "LinkedIn · My Network",
              "https://www.linkedin.com/mynetwork/invite-connect/connections/",
              "See connections",
            ),
            who: "A former coworker or classmate in the role",
            start:
              "Filter connections by a past company or school. Choose a person you worked with who now has a role you’d consider.",
          },
          interview
            ? "Could we practice one interview question this week? I’ll share a 60-second project story. Can you tell me which result feels least convincing?"
            : "I’m exploring " +
                (role ? role + " roles" : "a new role") +
                ". What’s one skill your team actually checks in interviews, and what would count as proof?",
          "A hiring signal from inside a team tells you what to show.",
          /recruit|hir|manager|interview/i,
        );
        const work = offer(
          1,
          advanced
            ? "Check your résumé against one opening"
            : "Compare two job openings",
          "Apply",
          local(
            "Current openings",
            (role || "entry level") + " jobs careers apply",
          ),
          [
            advanced
              ? "Open an active listing. Check the location and eligibility against your last application."
              : "Open two employer career pages for the same job title and check that both still accept applications.",
            "Copy one requirement and find a project that demonstrates it.",
            "Replace one résumé bullet with your action, tool and actual result. Save a role-specific copy.",
          ],
          "I used [tool] to [action]. The result was [measurable change].",
          "Hiring teams can spot a match faster when the evidence is explicit.",
        );
        work.matchJob = true;
        note(
          2,
          "Make a one-slide work sample",
          "Slides · blank presentation",
          [
            "Pick one repeated responsibility in a job listing. Use a public example.",
            "Put a screenshot on the left and mark the biggest friction point.",
            "On the right, write one change, a tradeoff and how you’d measure success. Export as PDF.",
          ],
          "Problem / What I’d change / Tradeoff / Success measure",
          "A concrete sample gives an interviewer something to discuss.",
        );
        break;
      }
      case "friends":
      case "love": {
        const social = key === "friends";
        event(
          0,
          "Save two book club dates",
          libraryPage,
          "Adult programs desk",
          "Look for a book discussion that welcomes new readers. Check this month and next.",
          "Can I join the discussion if I haven’t finished the book?",
          "Going twice gives a first conversation somewhere to go.",
        );
        if (social && !online)
          ask(
            1,
            "Invite a neighbor for a walk",
            "Invite {name} for a walk",
            {
              ...libraryPage,
              who: "A neighbor you already know",
              start:
                "Choose a neighbor you’ve chatted with. Check the opening hours for a public library branch near you.",
            },
            "Would you like to take a 20-minute walk this Saturday at 11? We could meet outside the main library entrance and grab coffee afterwards.",
            "A time and public meeting point make an invitation easier to answer.",
            /neighbou?r|friend|walk/i,
          );
        else
          event(
            1,
            online
              ? "Join an online group class"
              : "Join a beginner dance class",
            local(
              "Social dance",
              "beginner swing dance class no partner needed",
            ),
            "Group class",
            "Find a drop-in swing lesson that explicitly welcomes solo beginners.",
            "Do I need to register for the class separately from the social?",
          );
        event(
          2,
          social
            ? "Offer a shift at a community event"
            : "Try a group cooking class",
          social
            ? link(
                "Idealist · Volunteer",
                "https://www.idealist.org/en/volunteer",
                "See volunteer roles",
              )
            : local("Cooking schools", "beginner group cooking class"),
          social ? "Volunteer coordinator" : "Public class",
          social
            ? "Set the location to " +
                (city || "your city") +
                " and look for a single event check-in shift."
            : "Pick a cooking class where participants prepare a meal together.",
          social
            ? "Is there a welcome desk shift I could help with for an hour?"
            : "Are ingredients included, and how are groups formed?",
        );
        break;
      }
      case "money": {
        const saving = /safety|expense|sav|budget/i.test(focus);
        if (saving) {
          note(
            0,
            "Flag one renewing charge",
            "Your bank app · last two statements",
            [
              "Open the latest statement privately. Pick one monthly subscription.",
              "Find the same merchant last month. Note the next renewal date privately.",
            ],
            "Merchant / Renewal day / Used in the last 30 days?",
            "Reviewing one repeat charge can change next month’s total.",
          );
          note(
            1,
            "Compare your plan with the next tier down",
            "Provider account · Billing",
            [
              "Open Manage plan and copy the current features into a private note.",
              "Compare the lower tier, taxes and cancellation fees. Check what you actually used.",
              "Set a reminder two days before renewal to decide.",
            ],
            "Keep / Downgrade / Ask for a discount / Cost over 12 months",
          );
          note(
            2,
            "Rehearse a lower-rate call",
            "Provider’s help center · billing support",
            [
              "Find the customer service number on your bill.",
              "Save the question below with the plan name. Never put account numbers in GYST.",
            ],
            "Are there lower-cost plans with my current usage? How long does the price last, and are there change fees?",
          );
        } else {
          note(
            0,
            "Package one paid service",
            "Notes · one-line offer",
            [
              "Choose a task you completed for someone recently.",
              "Name the buyer, one deliverable and turnaround. Leave out confidential details.",
            ],
            "Example · I’ll turn one café menu into three printable counter signs by Friday.",
          );
          offer(
            1,
            "Price a freelance brief",
            "Explore",
            link(
              "Upwork · job listings",
              "https://www.upwork.com/freelance-jobs/",
              "See briefs",
            ),
            [
              "Pick a fixed-price brief you can deliver this week.",
              "Write the deliverables, revisions and deadline. Check the fee schedule.",
              "Divide expected pay after fees by hours including revisions.",
            ],
            "Deliverables / Revisions / Net pay / Hours / Effective rate",
          );
          ask(
            2,
            "Ask a previous client about scope",
            "Ask {name} about repeat work",
            {
              where: "Your previous project thread",
              who: "A client who invited future contact",
              start:
                "Reopen your last completed commission. Confirm the client invited future work.",
            },
            "Is there a repeat task you’d like taken off your plate this month? I can send a fixed scope and quote for one small deliverable.",
            "A returning client already knows your work.",
          );
        }
        break;
      }
      case "venture":
        note(
          0,
          "Name your first three testers",
          "Notes · customer shortlist",
          [
            "Describe one problem your product solves. Name the last place you saw it happen.",
            "List three people who actually do that task. Circle the most recent example.",
          ],
          "I help ___ do ___ without ___. Last time I saw this was ___.",
        );
        ask(
          1,
          "Run a one-question customer interview",
          "Ask {name} about the last time",
          {
            where: "Your customer shortlist · existing message thread",
            who: "The most recent person you saw do the task",
            start:
              "Choose a tester from your shortlist who welcomes feedback requests.",
          },
          "Could I ask about the last time you did this? What was the hardest step and what did you try instead? I’m learning how people handle it before I build anything.",
          "A concrete story can overturn a product assumption.",
          /client|customer|user/i,
        );
        offer(
          2,
          "Test a pitch in one breath",
          "Show",
          link(
            "Y Combinator · Library",
            "https://www.ycombinator.com/library",
            "Open library",
          ),
          [
            "Search the library for pitching and read one example.",
            "Record a 20-second voice memo using the structure below.",
            "Listen back once. Cut one phrase a customer wouldn’t use.",
          ],
          "We help [specific customer] do [task] by [method]. Today they use [alternative].",
        );
        break;
      case "creative": {
        const medium = /book|writ|novel|author/i.test(goal)
          ? "writing"
          : /music|guitar|sing/i.test(goal)
            ? "music"
            : /photo/i.test(goal)
              ? "photography"
              : /design/i.test(goal)
                ? "design"
                : "art";
        note(
          0,
          "Make two openings",
          "Your " + medium + " draft",
          [
            "Duplicate the latest draft or start a blank one. Set a two-minute timer.",
            "Make one version that opens quietly and one that starts in the middle of the action. Save both.",
          ],
          "Version A · slow reveal / Version B · jump straight in",
        );
        workshop(medium);
        ask(
          2,
          "Trade a first impression",
          "Ask {name} to compare two drafts",
          meetup(medium + " critique"),
          "Could I share two versions of a " +
            medium +
            " project? I’d love to know which holds your attention first. Happy to return the favor.",
          "Two versions give a reviewer a precise choice.",
        );
        break;
      }
      case "health": {
        const sleep = /sleep/i.test(goal);
        note(
          0,
          sleep ? "Set a wind-down reminder" : "Pair movement with a cue",
          "Clock · recurring alarm",
          [
            "Pick a reliable routine, such as brushing your teeth.",
            "Set a reminder beside it. Name it after the smallest comfortable action.",
          ],
          sleep
            ? "After brushing my teeth, I’ll dim the room and set my phone aside."
            : "After breakfast I’ll take a comfortable movement break.",
        );
        if (sleep)
          note(
            1,
            "Make a quieter bedside setup",
            "Bedroom · charging area",
            [
              "Put the charger away from your pillow.",
              "Set a Do Not Disturb window with necessary exceptions. Check the morning alarm.",
            ],
            "Tomorrow I’ll note one thing that made winding down easier.",
          );
        else
          event(
            1,
            "Find a no-drop walking group",
            local("Group walks", "community walking group no drop accessible"),
            "Walk leader",
            "Look for a beginner group with a route map, pace and rest stops.",
            "Where does the short route start and can I turn back early?",
          );
        note(
          2,
          "Run a three-day experiment",
          "Calendar · next three days",
          [
            "Create three short reminders for the same routine.",
            "Change only the setting on day two. Note when it felt easiest to start.",
          ],
          "Day / Setting / What helped me start?",
        );
        break;
      }
      case "explore":
        note(
          0,
          "Follow a spark of curiosity",
          "Photos · last seven days",
          [
            "Pick three photos that remind you of moments when you lost track of time.",
            "Circle one activity you’d do again for free.",
          ],
          "I enjoyed ___ because ___. I want another ten minutes of ___.",
        );
        if (stage === 2)
          offer(
            1,
            "Try on a different career",
            "Explore",
            link(
              "O*NET OnLine",
              "https://www.onetonline.org/",
              "Explore roles",
            ),
            [
              "Search for a job you were curious about as a child.",
              "Read its Tasks section. Pick one task you could safely imitate at home.",
            ],
            "One task I’d try / One I’d avoid / Why",
          );
        else if (stage === 1)
          note(
            1,
            "Make a six-frame story",
            "Phone camera · a window",
            [
              "Pick an object you use every day. Photograph it from three angles.",
              "Move it into different light and repeat. Put the six photos in order.",
            ],
            "What changed when I moved the light?",
          );
        else
          event(
            1,
            "Try a library workshop",
            libraryPage,
            "Adult programs desk",
            "Pick a free hands-on workshop on a topic you’ve never tried.",
            "Is there a beginner session with materials provided?",
          );
        note(
          2,
          "Take a five-senses field trip",
          "A window or public bench",
          [
            "Set a two-minute timer. Notice three sounds, two colors and one texture.",
            "Write six lines describing the place without naming it.",
          ],
          "I noticed ___ for the first time. I’m curious about ___ now.",
        );
        break;
      default: {
        note(
          0,
          "Choose a first attempt",
          "Notes · " + focus,
          [
            "Write “" +
              goal +
              "” at the top of a note. Add a date seven days from now.",
            "Describe one photo or file that would prove you tried it. Name the file now.",
          ],
          "By this time next week I’ll have a first version of ___.",
        );
        workshop(terms(goal).join(" ") || "beginner");
        ask(
          2,
          "Ask a workshop host for a first exercise",
          "Ask {name} for a first exercise",
          meetup(terms(goal).join(" ") || "beginner"),
          "I’m working toward “" +
            goal +
            "”. What ten-minute exercise would you recommend before a first session?",
          "A practitioner can help narrow your first attempt.",
        );
      }
    }
    if (key === "film") {
      if (!online && date <= "2027-02-10" && date >= "2026-11-12")
        Object.assign(
          offer(
            1,
            "Check Sundance Ignite eligibility",
            "Apply",
            {
              ...link(
                "Sundance Institute · Ignite x Adobe",
                "https://www.sundance.org/programs/ignite/",
                "See eligibility",
              ),
              who: "Ignite program team",
            },
            [
              "Check the official age window, 18–25, and current application rules.",
              "Check the 15-minute limit, completion within the last 12 months and availability for the lab.",
              "Confirm the cutoff time and save the application if eligible.",
            ],
            "Film title / Runtime / Completion date / Private screener link",
            "A fellowship can put your work in front of mentors.",
            /fund|mentor/i.test(focus) ? 9 : 3,
          ),
          {
            when: "Application deadline · Feb 11, 2027",
            dates: "20270211/20270212",
            source: "Sundance Institute",
          },
        );
      const volunteer = pool[1].find((x) => x.email);
      if (volunteer && date <= "2027-03-22")
        Object.assign(volunteer, {
          title: "Volunteer at the 65th Ann Arbor Film Festival",
          when: "Mar 23–28, 2027 · Festival dates only",
          dates: "20270323/20270329",
          source: "AAFF",
          reference: "https://filmfreeway.com/AAFilmFest",
          referenceLabel: "Check festival dates",
          weight: 9,
        });
      if (
        !advanced ||
        /mentor|producer|director|audience|seen/i.test(focus) ||
        /^ann arbor\b/i.test(city)
      )
        offer(
          2,
          "Ask Marshall Curry about his first producer",
          "Ask",
          {
            ...link(
              "Marshall Curry Productions · Contact",
              "https://marshallcurry.com/contact",
              "Contact form",
            ),
            who: "Marshall Curry",
            reference: "https://www.theneighborswindow.com/",
            referenceLabel: "Watch the short",
            formOnly: true,
          },
          [
            "Watch the opening of The Neighbors’ Window. Notice how the apartment frames the action.",
            "Edit the note to reflect what you actually saw. Sign with your real name.",
            "Use the production company’s public form once. Send only if you want to.",
          ],
          "Hi Marshall,\nI watched the opening of The Neighbors’ Window and noticed how much story unfolds through a single window.\nHow did you find the first producer who took a chance on your work?\nThank you, " +
            (p.name || "[your name]"),
          "A question about a specific film gives its director a clear way to help.",
          9,
        );
    }
    if (comfort === 1 && key !== "love")
      note(
        0,
        "Rehearse your first move",
        "Notes · private rehearsal",
        [
          "Write the priority “" + focus + "”. Start a one-minute timer.",
          "Record a private voice memo with one thing you’ve tried and one question. Listen once.",
        ],
        "I’m working on " +
          goal +
          ". So far I’ve tried ___. What would you change first?",
        "You picked a gentler start.",
        12,
      );
    // Keep a second concrete candidate for each slot so yesterday's deal can rotate.
    const theme =
      key === "film"
        ? "filmmaking"
        : key === "work"
          ? "career"
          : key === "love"
            ? "group activities"
            : focus;
    offer(
      0,
      "Bookmark a reference for “" + theme + "”",
      "Explore",
      key === "film"
        ? link(
            "Short of the Week",
            "https://www.shortoftheweek.com/",
            "See shorts",
          )
        : libraryPage,
      [
        "Open the latest " +
          (key === "film" ? "short film" : "public event") +
          " that catches your eye.",
        "Bookmark it and add one question about “" +
          focus +
          "” to the calendar note.",
      ],
      "Who organized this? What’s one decision I’d like to understand?",
      "A saved reference makes the next conversation easier.",
      1,
    );
    event(
      1,
      "Reserve a library workshop",
      libraryPage,
      "Library programs desk",
      "Pick a free workshop related to “" +
        focus +
        "”. Check the branch and age requirements.",
      "Do I need to register or bring equipment?",
      "A public workshop is a low-pressure first visit.",
      1,
    );
    note(
      2,
      "Record a 30-second field note",
      "Voice Memos · new recording",
      [
        "Describe one detail you noticed today related to “" + goal + "”.",
        "Say the question it raised. Rename the recording after that question and date it.",
      ],
      "I noticed ___. Next time I’ll try ___.",
      "Recording a detail gives tomorrow’s experiment a starting point.",
      1,
    );
  }
  if (!gentle && key !== "love") {
    for (const a of d.people) {
      const days = (Date.parse(date) - Date.parse(a.date)) / 86400000;
      if (
        ![3, 10, 30].includes(days) ||
        !match([a], key, p, new Set()) ||
        d.log.some((l) => l.contact === a.name) ||
        d.sent?.some((v) => v.addr === a.email?.toLowerCase())
      )
        continue;
      offer(
        0,
        "Reconnect with " + a.name,
        "Follow through",
        {
          who: a.name,
          where: a.place + " · " + days + " days ago",
          email: a.email,
          url: a.link,
          label: "Open profile",
          contact: a.name,
          seed: a.seed,
        },
        [
          "Check your note from " +
            a.place +
            ". If you’ve already written, wait for a reply.",
          "Mention a detail you remember. Review the note before sending it in your usual thread.",
        ],
        "Hi " +
          a.name.split(" ")[0] +
          ", it was good to meet you" +
          (a.place === "Check-in" ? "" : " at " + a.place) +
          ". I’m working toward “" +
          goal +
          "”. Is there a resource you’d suggest for “" +
          focus +
          "”?",
        "You saved this connection " +
          days +
          " days ago. Your notes match this focus.",
        comfort === 1 ? 3 : 10,
      );
    }
  }
  const prior = Object.entries(d.plans)
    .filter(([k]) => k < date)
    .sort()
    .slice(-2)
    .flatMap(([, items]) => items);
  const time = gentle ? 6 : +p.time || 30;
  const mins = [Math.max(1, Math.floor(time / 6)), Math.floor(time / 2)];
  const blocked = new Set([
    ...d.log.filter((l) => l.contact).map((l) => l.contact),
    ...d.people
      .filter((a) => d.sent?.some((v) => v.addr === a.email?.toLowerCase()))
      .map((a) => a.name),
  ]);
  const score = (x) => {
    const related = d.log.filter(
      (l) => l.goal === goal && l.channel === x.channel,
    );
    const returns = related.reduce(
      (n, l) => n + (l.wins?.length ? 1 : 0) - (l.mood === "Hard" ? 0.3 : 0),
      0,
    );
    const used =
      d.log.some((l) => l.url === x.url && x.url && l.title === x.title) ||
      d.sent?.some((v) => v.addr === x.email?.toLowerCase());
    const skipped = (d.skips || []).filter(
      (s) =>
        s.goal === goal && Date.parse(date) - Date.parse(s.date) < 7 * 86400000,
    );
    const cooldown = skipped.some((s) => s.base === x.title && s.date === date)
      ? 50
      : skipped.some((s) => s.base === x.title)
        ? 8
        : 0;
    const repeat = prior.some((y) => y.base === x.title || y.title === x.title);
    return (
      x.weight -
      cooldown +
      (5 * returns) / (related.length + 2) +
      (x.channel === "Ask" ? (comfort - 2) * 2 : 0) -
      (repeat ? 6 : 0) -
      (used ? 12 : 0)
    );
  };
  const picks = [];
  for (const [i, items] of pool.entries()) {
    const ranked = items
      .map((card) => {
        const a = card.personal && match(d.people, key, p, blocked, card.skill);
        return {
          card,
          a,
          rank:
            score(card) +
            (a ? 3 : 0) -
            (picks.some((y) => y.channel === card.channel) ? 1 : 0),
        };
      })
      .sort((a, b) => b.rank - a.rank);
    const { card, a } = ranked[0];
    const x = position(card, a);
    if (x.contact) blocked.add(x.contact);
    if (!gentle) {
      const wins = d.log.filter(
        (l) => l.goal === goal && l.channel === x.channel && l.wins?.length,
      ).length;
      if (wins)
        x.why +=
          " You’ve logged wins from " +
          wins +
          " similar " +
          (wins === 1 ? "action." : "actions.");
    }
    if (!a && x.title === "Ask Stage 32 for a sound lead") {
      x.steps = [
        "Open the Introduce Yourself lounge. Sign in if needed and check the community guidelines.",
        "Add a line about your film’s premise and the city where you plan to shoot. Leave private contact details out.",
        "Post the question once if it fits the group, or save the draft for a crew contact.",
      ];
      x.prep =
        "Hello, I’m putting together a one-room short" +
        (city ? " in " + city : "") +
        ".\nI’m looking for a location sound recordist.\nWhich local crew group or directory would you recommend?";
    }
    if (online && x.channel === "Show up") {
      x.steps = [
        "Filter the listing to online sessions. Confirm that remote participation is available.",
        "Check registration, cost and the time zone. Save the organizer’s link.",
        "Use the question below in the group chat or Q&A.",
      ];
    }
    delete x.skill;
    if (a?.via !== undefined && d.people[a.via]) {
      const via = d.people[a.via].name;
      x.steps[0] = "You met through " + via + ". " + x.steps[0];
    }

    picks.push({
      ...x,
      base: card.title,
      min: mins[i] ?? time - mins[0] - mins[1],
      version: 2,
    });
  }
  return picks;
}
export function opportunities(key, p, d, date, events, jobs) {
  const seen = new Set(
    [...d.log, ...Object.values(d.plans).flat()].map((x) => x.url),
  );
  if (key === "work") {
    const wanted = terms(p.goal).filter(
      (x) => !["role", "career", "position", "hiring"].includes(x),
    );
    const remote = jobs
      .filter(
        (a) =>
          /^https:\/\/remotive\.com\//.test(a.url) &&
          Date.parse(a.publication_date) <= Date.now() &&
          Date.now() - Date.parse(a.publication_date) < 31 * 86400000 &&
          !seen.has(a.url),
      )
      .map((a) => ({
        ...a,
        rank: wanted.filter((w) => a.title.toLowerCase().includes(w)).length,
      }))
      .filter((a) => !wanted.length || a.rank)
      .sort(
        (a, b) =>
          b.rank - a.rank ||
          Date.parse(b.publication_date) - Date.parse(a.publication_date),
      )
      .slice(0, 4)
      .map(jobQuest);
    if (remote.length) return remote;
  }
  if (!/^ann arbor\b/i.test(p.city) || p.travel === "online") return [];
  const history = d.log.filter(
    (x) => x.goal === p.goal && x.channel === "Show up",
  );
  const recent = Object.entries(d.plans)
    .filter(([k]) => k < date)
    .sort()
    .slice(-2)
    .flatMap(([, items]) => items);
  return events
    .filter(
      (e) =>
        e.day > date &&
        e.key === (key === "love" ? "friends" : key) &&
        !seen.has(e.url) &&
        /^https:\/\/events\.umich\.edu\/event\/\d+$/.test(e.url),
    )
    .map((e) => ({
      ...e,
      rank:
        5 +
        (e.day <=
        new Date(Date.parse(date) + 14 * 86400000).toISOString().slice(0, 10)
          ? 2
          : 0) +
        (e.where.includes("Planetarium") ? -4 : 0) +
        (4 * history.filter((x) => x.wins.length).length) /
          (history.length + 1) -
        (recent.some((y) => y.who === e.who) ? 3 : 0),
    }))
    .sort((a, b) => b.rank - a.rank || a.day.localeCompare(b.day))
    .slice(0, 5)
    .map((e) => ({
      ...e,
      i: 1,
      source: "Happening @ Michigan",
      label: "Event page",
      address: e.where,
      title: "Plan for " + e.title,
      channel: "Show up",
      why:
        "This " +
        (key === "film" ? "screening" : "event") +
        " is in your city. The time and room come from the university calendar.",
      steps: [
        "Open the event page to confirm public access, cost and any RSVP rules.",
        "Save the event hold and check your route to " + e.where + ".",
        "Arrive ten minutes early. Ask the host the question below after the session.",
      ],
      prep:
        key === "film"
          ? "How do you select films for this series? Is there a way for a local director to submit a short or volunteer at the next screening?"
          : "When does this group meet next, and is there a way I can help set up?",
    }));
}
export function jobQuest(a) {
  return {
    i: 1,
    title: a.title + " · " + a.company_name,
    channel: "Apply",
    where: "Remotive · Remote",
    who: a.company_name + " hiring team",
    when: "Posted " + a.publication_date.slice(0, 10),
    source: "Remotive",
    url: a.url,
    label: "Open listing",
    steps: [
      "Check the permitted locations, time zones and whether the role is still open.",
      "Match the first required skill to a project you can show. Add a link and an outcome.",
      "Use the employer’s application route. Save a copy of what you submit.",
    ],
    prep:
      "I’m interested in the " +
      a.title +
      " role at " +
      a.company_name +
      ". One relevant example is [project]. My contribution was [action], which led to [result].",
    why: "The listing names the team and role so you can tailor one example before applying.",
  };
}
