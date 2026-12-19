// Quests written for one goal type each. Steps name the real platforms and moves people in
// that field actually use. When a goal has a library here, the daily deal draws from it
// (plus live listings and people follow-ups) instead of the generic set.
//
// `sample` is clearly labelled demo detail (fictional people at example.org, fictional
// venues) so the preview shows a full quest. Real quests replace it with live listings
// and Clover's sourced web search.

const g = (s) => encodeURIComponent(s || "");
const city = (c) => c.city || "your city";
const Q = (domain, id, diff, kind, min, title, why, steps, extra = {}) => ({
  id: `${domain}:${id}`,
  domains: [domain],
  diff,
  kind,
  min,
  title,
  why,
  steps,
  ...extra,
});
const day = (n, h = 19) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(h, 0, 0, 0);
  return d.toISOString().slice(0, 10);
};
const person = (name, role, org, why, email) => ({
  name,
  role,
  org,
  why,
  profileUrl: null,
  email,
  sourceUrl: null,
});
const place = (name, address, why, hours) => ({
  name,
  address,
  why,
  url: null,
  hours,
  sourceUrl: null,
});
const event = (title, n, time, venue, address, price) => ({
  title,
  date: day(n),
  time,
  venue,
  address,
  price,
  ticketUrl: null,
  sourceUrl: null,
});
const sample = (c, { people = [], places = [], events = [] }) => ({
  sample: true,
  people,
  places: places.map((p) => ({
    ...p,
    address: p.address.replace("{city}", city(c)),
  })),
  events: events.map((e) => ({
    ...e,
    address: e.address.replace("{city}", city(c)),
  })),
  steps: [],
  draft: null,
});

export const GOAL_QUESTS = [
  // ---------------- Film ----------------
  Q(
    "film",
    "festivals3",
    "stretch",
    "apply",
    30,
    () => "Shortlist 3 festivals for your short on FilmFreeway",
    () =>
      "Festivals are where programmers, producers and future crew see your work. Picking the right three beats spraying fifty.",
    [
      "Filter FilmFreeway by Shorts, deadline in the next 60 days, fee under $30",
      "Check each festival's last two years of shorts on its site",
      "Save 3 that screened work like yours",
      "Put the earliest deadline in your calendar",
    ],
    {
      link: () => "https://filmfreeway.com/festivals?q=short+film",
      sample: (c) =>
        sample(c, {
          people: [
            person(
              "Priya Shah",
              "Shorts Programmer",
              "Riverside Film Festival",
              "Programmes the local shorts block your film fits.",
              "shorts@riverside-ff.example.org",
            ),
          ],
          events: [
            event(
              "Riverside Film Festival: submissions close",
              21,
              null,
              "Online via FilmFreeway",
              "{city}",
              "$25 regular fee",
            ),
          ],
        }),
    },
  ),
  Q(
    "film",
    "programmer",
    "wild",
    "ask",
    15,
    (c) => `Email a festival programmer in ${city(c)} one narrow question`,
    () =>
      "Programmers answer short, specific questions from local filmmakers. One answer can change which cut you send.",
    [
      "Find the programming contact on the festival's About or Submit page",
      "Ask one thing: runtime, premiere status or genre fit",
      "Send it from your work email",
      "Log their name in People",
    ],
    {
      draft: (c) =>
        `Hi,\n\nI'm a ${c.city ? c.city + "-based " : ""}filmmaker finishing a short. Quick question before I submit: does the shorts programme favour work under 12 minutes, or is 15 fine?\n\nThanks for programming local work.\n${c.name}`,
      sample: (c) =>
        sample(c, {
          people: [
            person(
              "Marcus Bell",
              "Programming Director",
              "Northside Cinema Club",
              "Runs the monthly local shorts night and the annual festival.",
              "programming@northside-cinema.example.org",
            ),
          ],
        }),
    },
  ),
  Q(
    "film",
    "crewcall",
    "stretch",
    "show_up",
    20,
    () => "Answer one crew call this week",
    () =>
      "Working on someone else's set is how you meet your future DP, editor and sound person.",
    [
      "Search Stage 32, ProductionHub and your city's film Facebook groups for crew calls",
      "Pick one where you'd learn something (PA, grip, script supervisor)",
      "Reply with availability and one line of experience",
      "Ask who else is on the crew",
    ],
    {
      link: (c) => `https://www.productionhub.com/jobs/search?q=${g(c.city)}`,
      sample: (c) =>
        sample(c, {
          people: [
            person(
              "Dana Ortiz",
              "Producer",
              "Lowlight Pictures",
              "Crewing a 3-day short next month and needs PAs.",
              "crew@lowlight.example.org",
            ),
          ],
          events: [
            event(
              "Lowlight short: weekend shoot",
              16,
              "7:00 AM",
              "Studio B",
              "41 Mill St, {city}",
              "Paid: $150/day",
            ),
          ],
        }),
    },
  ),
  Q(
    "film",
    "screening",
    "easy",
    "show_up",
    10,
    (c) => `Go to a local shorts screening in ${city(c)} and stay for the Q&A`,
    () =>
      "Q&As are the one room where every filmmaker in town shows up and talks to strangers.",
    [
      "Find the next shorts night (indie cinema, library film series, university film society)",
      "Get a ticket",
      "Ask one question in the Q&A",
      "Say hi to one filmmaker afterwards and swap Instagram or email",
    ],
    {
      sample: (c) =>
        sample(c, {
          places: [
            place(
              "The Lantern Cinema",
              "88 Grand Ave, {city}",
              "Hosts a filmmaker Q&A after every local shorts night.",
              "Box office opens 6:00 PM",
            ),
          ],
          events: [
            event(
              "Local Shorts Night + filmmaker Q&A",
              5,
              "7:30 PM",
              "The Lantern Cinema",
              "88 Grand Ave, {city}",
              "$12",
            ),
          ],
        }),
    },
  ),
  Q(
    "film",
    "letterboxd",
    "easy",
    "show",
    10,
    () =>
      "Write a 3-line Letterboxd review of a film like the one you want to make",
    () =>
      "Saying what you love, in public, tells people what to send your way.",
    [
      "Pick a film in the genre you want to work in",
      "Write what it does that you want to steal",
      "Tag the director if they're active there",
    ],
  ),
  Q(
    "film",
    "teaser",
    "stretch",
    "show",
    30,
    () => "Cut a 30-second teaser from footage you already have",
    () => "A teaser is the thing producers and festivals actually watch first.",
    [
      "Pick the 3 strongest shots",
      "Cut to one piece of music",
      "Upload unlisted to Vimeo",
      "Send it to two people whose taste you trust",
    ],
    { link: () => "https://vimeo.com/upload" },
  ),
  Q(
    "film",
    "editor",
    "stretch",
    "ask",
    15,
    () => "Ask an editor whose work you admire for 15 minutes of notes",
    () =>
      "Editors see more rough cuts than anyone. One pass of notes is a masterclass.",
    [
      "Find an editor credit on a short you loved",
      "Look them up on Vimeo or IMDb",
      "Send a 3-line ask with a link to your cut",
      "Offer something back",
    ],
    {
      draft: (c) =>
        `Hi,\n\nI loved the pacing in your cut of [film]. I'm finishing a short and would be grateful for 15 minutes of notes on the first 3 minutes. Happy to return the favour on sound or colour.\n\n${c.name}`,
      sample: (c) =>
        sample(c, {
          people: [
            person(
              "Lena Park",
              "Editor",
              "Freelance",
              "Cut two shorts that played at regional festivals this year.",
              "lena@parkedits.example.org",
            ),
          ],
        }),
    },
  ),
  Q(
    "film",
    "grant",
    "wild",
    "apply",
    45,
    () => "Start one film grant application",
    () =>
      "Grants fund the next film and put your project in front of a panel of working filmmakers.",
    [
      "Check your state arts council's individual artist grant",
      "Look at Film Independent, the Sundance Institute and local film offices",
      "Write the one-paragraph logline section first",
      "Save a draft before the deadline",
    ],
    { link: () => "https://www.grants.gov/search-grants?keywords=film" },
  ),
  Q(
    "film",
    "producer",
    "wild",
    "ask",
    20,
    () => "Pitch your next project to one producer in two paragraphs",
    () =>
      "Producers hear pitches all year. A short, clear one with a link gets read.",
    [
      "Find a producer who made something in your genre and budget range",
      "Write logline, why you, and what you need",
      "Attach your best short",
      "Send, then follow up once in two weeks",
    ],
    {
      draft: (c) =>
        `Hi,\n\nI'm a director${c.city ? " in " + c.city : ""}. My next project is [logline]. I'm looking for a producer who's made [genre] on a small budget, which is why I'm writing to you.\n\nMy last short: [link]. Could I send you the treatment?\n\n${c.name}`,
      sample: (c) =>
        sample(c, {
          people: [
            person(
              "Sam Reyes",
              "Producer",
              "Halfmoon Films",
              "Produced three low-budget genre shorts with festival runs.",
              "hello@halfmoonfilms.example.org",
            ),
          ],
        }),
    },
  ),
  Q(
    "film",
    "society",
    "easy",
    "explore",
    10,
    (c) => `Join your city's film society or filmmaker meetup in ${city(c)}`,
    () => "A standing monthly room is worth more than ten one-off events.",
    [
      "Search Meetup for filmmaker or screenwriting groups near you",
      "Check the indie cinema and the public library for film clubs",
      "RSVP to the next one",
    ],
    {
      link: (c) =>
        `https://www.meetup.com/find/?keywords=filmmakers&location=${g(c.city)}`,
    },
  ),

  // ---------------- Music ----------------
  Q(
    "music",
    "openmic",
    "easy",
    "show_up",
    10,
    (c) => `Sign up for an open mic in ${city(c)} this week`,
    () =>
      "Open mics are where bookers, players and future collaborators actually hang out.",
    [
      "Find this week's open mics (venue sites, Instagram, Meetup)",
      "Put your name on the list",
      "Play your strongest 2 songs",
      "Get one musician's contact before you leave",
    ],
    {
      sample: (c) =>
        sample(c, {
          places: [
            place(
              "The Copper Room",
              "212 Hill St, {city}",
              "Weekly open mic; sign-up at 7, host books the monthly showcase.",
              "Tue 7–11 PM",
            ),
          ],
          events: [
            event(
              "Tuesday Open Mic",
              3,
              "7:00 PM",
              "The Copper Room",
              "212 Hill St, {city}",
              "Free",
            ),
          ],
        }),
    },
  ),
  Q(
    "music",
    "release",
    "stretch",
    "show",
    30,
    () => "Schedule your next track on DistroKid for a Friday 4 weeks out",
    () =>
      "Four weeks gives you time to pitch Spotify's editors before release day.",
    [
      "Upload the master and artwork",
      "Set the release for a Friday 4+ weeks out",
      "Pitch it in Spotify for Artists once it appears",
      "Tell 5 people the date",
    ],
    { link: () => "https://distrokid.com/" },
  ),
  Q(
    "music",
    "curators",
    "stretch",
    "apply",
    20,
    () => "Pitch your track to 5 curators on SubmitHub or Groover",
    () =>
      "Curators and blogs give a release its first strangers. Five targeted pitches beat fifty random ones.",
    [
      "Filter curators by your genre and recent approvals",
      "Pick 5 who've shared artists your size",
      "Write one line on why the track fits them",
      "Track replies here",
    ],
    { link: () => "https://www.submithub.com/" },
  ),
  Q(
    "music",
    "booker",
    "wild",
    "ask",
    15,
    (c) => `Email a venue booker in ${city(c)} for an opening slot`,
    () =>
      "Bookers need reliable local openers every week. A clear ask with a link gets answered.",
    [
      "Find the booking email on the venue's site",
      "Name the headliner you'd open for and why",
      "Link one live video",
      "Offer dates",
    ],
    {
      draft: (c) =>
        `Hi,\n\nI'm a ${c.city || "local"} artist with a 30-minute set that would suit [headliner]'s crowd. Live video: [link]. I'm free [dates] and can bring 20+ people.\n\n${c.name}`,
      sample: (c) =>
        sample(c, {
          people: [
            person(
              "Alex Kim",
              "Talent Buyer",
              "The Blue Door",
              "Books local openers for touring indie acts.",
              "booking@bluedoor.example.org",
            ),
          ],
        }),
    },
  ),
  Q(
    "music",
    "collab",
    "stretch",
    "ask",
    15,
    () => "Ask one musician you admire to make one track together",
    () => "Collaborations double your audience and your network in one go.",
    [
      "Pick someone slightly ahead of you",
      "Send a voice memo idea, not a vague ask",
      "Suggest one session date",
    ],
  ),
  Q(
    "music",
    "sofar",
    "wild",
    "apply",
    20,
    (c) => `Apply to play a Sofar Sounds show in ${city(c)}`,
    () =>
      "Sofar puts you in front of a listening room of strangers who came for new music.",
    [
      "Record one clean live video",
      "Apply on the Sofar artist page",
      "Invite your local fans to the city's next show",
    ],
    { link: () => "https://www.sofarsounds.com/artists" },
  ),
  Q(
    "music",
    "bandcamp",
    "easy",
    "show",
    10,
    () => "Put one track on Bandcamp with a pay-what-you-want price",
    () =>
      "Bandcamp is where fans and blogs dig for new artists, and it pays out fast.",
    [
      "Upload the track with lyrics and credits",
      "Tag genre and city",
      "Share the link in one place your scene hangs out",
    ],
    { link: () => "https://bandcamp.com/artists" },
  ),

  // ---------------- Writing ----------------
  Q(
    "writing",
    "submit3",
    "stretch",
    "apply",
    30,
    () => "Send one finished piece to 3 magazines that publish work like yours",
    () => "Editors build relationships with writers who submit well and often.",
    [
      "Search Duotrope or Submittable for open calls in your genre",
      "Read one recent issue of each",
      "Format to their guidelines",
      "Submit and log the date",
    ],
    {
      link: () => "https://duotrope.com/",
      sample: (c) =>
        sample(c, {
          people: [
            person(
              "Ruth Okafor",
              "Fiction Editor",
              "The Lakeshore Review",
              "Reads every unsolicited story; open for submissions now.",
              "fiction@lakeshore-review.example.org",
            ),
          ],
        }),
    },
  ),
  Q(
    "writing",
    "reading",
    "easy",
    "show_up",
    10,
    (c) => `Go to an author reading in ${city(c)} and ask one question`,
    () =>
      "Readings collect local writers, editors and booksellers in one room.",
    [
      "Check your independent bookstore and library events",
      "Go, ask one question",
      "Introduce yourself to the host",
    ],
    {
      sample: (c) =>
        sample(c, {
          places: [
            place(
              "Paper Moon Books",
              "14 Liberty St, {city}",
              "Hosts weekly readings; the events manager runs the local writers' night.",
              "10 AM–9 PM",
            ),
          ],
          events: [
            event(
              "Debut novelist reading + signing",
              4,
              "7:00 PM",
              "Paper Moon Books",
              "14 Liberty St, {city}",
              "Free",
            ),
          ],
        }),
    },
  ),
  Q(
    "writing",
    "substack",
    "stretch",
    "show",
    30,
    () => "Publish one short essay on Substack and send it to 10 people",
    () => "A small public body of work is what editors and agents look for.",
    [
      "Write 600 words on one idea you keep returning to",
      "Publish",
      "Send it personally to 10 people",
    ],
    { link: () => "https://substack.com/" },
  ),
  Q(
    "writing",
    "agent",
    "wild",
    "ask",
    30,
    () => "Query one literary agent who represents books like yours",
    () => "Agents say yes to writers who clearly read their list.",
    [
      "Find agents via the acknowledgements of 3 comparable books",
      "Check their submission page and MSWL",
      "Personalise the first line",
      "Send query plus first pages exactly as asked",
    ],
    { link: () => "https://www.manuscriptwishlist.com/" },
  ),
  Q(
    "writing",
    "group",
    "easy",
    "explore",
    10,
    (c) => `Join a writing group or workshop in ${city(c)}`,
    () => "Regular readers make the work better and the network wider.",
    [
      "Check the library, community college and Meetup",
      "Go to one session",
      "Swap pages with one person",
    ],
    {
      link: (c) =>
        `https://www.meetup.com/find/?keywords=writing+group&location=${g(c.city)}`,
    },
  ),

  // ---------------- Design ----------------
  Q(
    "design",
    "casestudy",
    "stretch",
    "show",
    45,
    () => "Turn one project into a case study: problem, process, outcome",
    () => "Hiring managers skim for thinking, not just visuals.",
    [
      "Pick your strongest project",
      "Write the problem in one sentence",
      "Show 3 process shots",
      "Publish on your site, Behance or Read.cv",
    ],
  ),
  Q(
    "design",
    "aiga",
    "easy",
    "show_up",
    10,
    (c) => `Go to the next AIGA or design meetup in ${city(c)}`,
    () => "Design leads hire people they've already met.",
    [
      "Find your local AIGA chapter or Figma Friends event",
      "RSVP",
      "Bring one project on your phone",
      "Swap details with two people",
    ],
    {
      link: (c) =>
        `https://www.meetup.com/find/?keywords=design&location=${g(c.city)}`,
      sample: (c) =>
        sample(c, {
          events: [
            event(
              "Design Mornings: portfolio reviews",
              8,
              "8:30 AM",
              "Foundry Coworking",
              "300 State St, {city}",
              "Free, RSVP required",
            ),
          ],
          people: [
            person(
              "Nora Lind",
              "Design Director",
              "Brightside Studio",
              "Runs the portfolio review table and hires juniors twice a year.",
              "nora@brightside.example.org",
            ),
          ],
        }),
    },
  ),
  Q(
    "design",
    "redesign",
    "stretch",
    "show",
    30,
    () =>
      "Do a one-screen redesign of a local business's site and send it to them",
    () => "Unasked-for good work is the fastest route to a first client.",
    [
      "Pick a local business with a weak site",
      "Redesign the home screen only",
      "Send a friendly note with the image",
    ],
  ),
  Q(
    "design",
    "dribbble",
    "easy",
    "show",
    15,
    () => "Post one shot on Dribbble or LinkedIn with the thinking behind it",
    () =>
      "Posting process gets you found by recruiters searching for your skills.",
    [
      "Export one clean frame",
      "Write 3 lines on the decision you made",
      "Post and reply to every comment",
    ],
    { link: () => "https://dribbble.com/uploads/new" },
  ),
  Q(
    "design",
    "lead",
    "wild",
    "ask",
    15,
    () => "Ask a design lead at a studio you admire for a portfolio review",
    () =>
      "Fifteen minutes of honest feedback from a hirer beats a month of guessing.",
    [
      "Find the studio's design lead on LinkedIn",
      "Ask for 15 minutes, with a link",
      "Bring 2 specific questions",
    ],
    {
      draft: (c) =>
        `Hi,\n\nI've followed [studio]'s work on [project]. I'm a designer${c.city ? " in " + c.city : ""} and would value 15 minutes of honest feedback on my portfolio: [link]. Happy to work around your schedule.\n\n${c.name}`,
    },
  ),

  // ---------------- Founder ----------------
  Q(
    "founder",
    "10calls",
    "stretch",
    "ask",
    30,
    () => "Book 3 customer calls from people who have the problem today",
    () => "Talking to users is the only reliable way to find what to build.",
    [
      "Write who exactly has the problem",
      "Find them in Reddit, Slack or LinkedIn groups",
      "Ask for 15 minutes to learn, not to sell",
      "Book 3",
    ],
    {
      draft: (c) =>
        `Hi,\n\nI'm researching how people handle [problem]. I'm not selling anything. Could I ask you 3 questions in a 15-minute call this week?\n\n${c.name}`,
    },
  ),
  Q(
    "founder",
    "startupschool",
    "easy",
    "apply",
    15,
    () => "Sign up for YC Startup School and do this week's module",
    () => "Free structure, plus a co-founder matching pool.",
    [
      "Create a profile",
      "Fill in the co-founder matching section",
      "Watch one lecture",
    ],
    { link: () => "https://www.startupschool.org/" },
  ),
  Q(
    "founder",
    "demo",
    "wild",
    "show_up",
    20,
    (c) => `Demo at a startup night or pitch meetup in ${city(c)}`,
    () =>
      "Five minutes on stage puts you in front of investors, hires and early users.",
    [
      "Find the next startup demo night",
      "Prepare a 3-minute demo",
      "Get two names you'd follow up with",
    ],
    {
      sample: (c) =>
        sample(c, {
          events: [
            event(
              "Founders & Funders Demo Night",
              12,
              "6:00 PM",
              "Innovation Hub",
              "500 Huron St, {city}",
              "Free for founders",
            ),
          ],
          people: [
            person(
              "Jamie Chen",
              "Partner",
              "Harbor Ventures",
              "Judges the monthly demo night; invests in pre-seed.",
              "jamie@harbor-vc.example.org",
            ),
          ],
        }),
    },
  ),
  Q(
    "founder",
    "launch",
    "stretch",
    "show",
    30,
    () => "Write a launch post for Indie Hackers or Show HN",
    () => "A public launch brings your first strangers and honest feedback.",
    [
      "Write what it does in one line",
      "Explain why you built it",
      "Ask for one specific kind of feedback",
      "Post and answer every comment",
    ],
    { link: () => "https://www.indiehackers.com/" },
  ),

  // ---------------- Tech ----------------
  Q(
    "tech",
    "oss",
    "stretch",
    "show",
    45,
    () => "Open one pull request on a 'good first issue' in a project you use",
    () => "Maintainers remember contributors, and merged PRs are public proof.",
    [
      "Search GitHub for good first issue in a language you know",
      "Comment that you're taking it",
      "Open the PR with tests",
    ],
    {
      link: () =>
        "https://github.com/search?q=label%3A%22good+first+issue%22+state%3Aopen&type=issues",
    },
  ),
  Q(
    "tech",
    "meetup",
    "easy",
    "show_up",
    10,
    (c) => `Go to a tech meetup in ${city(c)} and talk to one speaker`,
    () => "Speakers are approachable, and they know who's hiring.",
    [
      "Find a meetup in your stack",
      "RSVP",
      "Ask one speaker a question afterwards",
    ],
    {
      link: (c) =>
        `https://www.meetup.com/find/?keywords=developers&location=${g(c.city)}`,
    },
  ),
  Q(
    "tech",
    "talk",
    "wild",
    "show",
    45,
    () => "Pitch a 10-minute lightning talk to a local meetup organiser",
    () => "Giving one talk makes you the person people come to.",
    [
      "Pick one thing you built or fixed",
      "Write a 3-line abstract",
      "Send it to the organiser",
    ],
  ),
  Q(
    "tech",
    "referral",
    "stretch",
    "ask",
    15,
    () => "Ask one engineer at a company you'd join how their team hires",
    () => "Referrals are the most likely way in.",
    [
      "Find someone on the team on LinkedIn",
      "Ask about the team, not for a job",
      "Follow up with a thank-you",
    ],
  ),

  // ---------------- Job ----------------
  Q(
    "job",
    "3roles",
    "stretch",
    "apply",
    45,
    () => "Apply to 3 roles you actually want, each with one tailored line",
    () => "Three targeted applications beat thirty generic ones.",
    [
      "Search LinkedIn, Wellfound and company career pages",
      "Pick 3 that match 70% of the requirements",
      "Rewrite the top of your CV for each",
      "Find one person at each company",
    ],
    { link: () => "https://www.linkedin.com/jobs/" },
  ),
  Q(
    "job",
    "info",
    "easy",
    "ask",
    10,
    () => "Ask someone in the role you want for a 15-minute chat",
    () =>
      "Informational chats turn into referrals more often than applications do.",
    [
      "Find one person 1–2 levels ahead of you",
      "Ask for 15 minutes about how they got there",
      "Prepare 3 questions",
    ],
    {
      draft: (c) =>
        `Hi,\n\nI'm working towards ${c.goalLc} and your path stood out. Could I ask you three quick questions over a 15-minute call? I'd really appreciate it.\n\n${c.name}`,
    },
  ),
  Q(
    "job",
    "fair",
    "stretch",
    "show_up",
    20,
    (c) => `Go to a hiring event or career fair in ${city(c)}`,
    () => "Recruiters at events have quotas and remember a good conversation.",
    ["Find the event", "Pick 3 employers to visit", "Bring a one-line intro"],
    {
      sample: (c) =>
        sample(c, {
          events: [
            event(
              "Tech & Design Career Fair",
              9,
              "11:00 AM",
              "Convention Center Hall A",
              "1 Center Plaza, {city}",
              "Free, register online",
            ),
          ],
        }),
    },
  ),

  // ---------------- Other goals (shorter libraries) ----------------
  Q(
    "money",
    "advisor",
    "stretch",
    "ask",
    20,
    () => "Book a free session with a fee-only financial planner",
    () => "One plan from a professional beats a year of guessing.",
    [
      "Search NAPFA for fee-only planners",
      "Book a free intro",
      "Bring your 3 biggest questions",
    ],
    { link: () => "https://www.napfa.org/find-an-advisor" },
  ),
  Q(
    "money",
    "side",
    "wild",
    "apply",
    30,
    () => "List one skill as a paid service",
    () => "Your first paid gig proves the market.",
    [
      "Pick one skill",
      "Set a starter price",
      "Post it on Upwork, Fiverr or a local board",
    ],
  ),
  Q(
    "friends",
    "club",
    "easy",
    "show_up",
    10,
    (c) => `Go to one club or class in ${city(c)} that meets weekly`,
    () => "Friendships form through repeated, unplanned time together.",
    ["Pick something you'd do anyway", "Go twice before deciding"],
    { link: (c) => `https://www.meetup.com/find/?location=${g(c.city)}` },
  ),
  Q(
    "friends",
    "host",
    "stretch",
    "give",
    30,
    () => "Host a small dinner and ask each guest to bring someone new",
    () => "Hosting makes you the connector.",
    ["Pick a date", "Invite 3 people", "Ask each to bring one new face"],
  ),
  Q(
    "love",
    "class",
    "easy",
    "show_up",
    10,
    (c) =>
      `Sign up for a social class in ${city(c)}: dance, cooking or climbing`,
    () => "Shared activities meet more people than apps do.",
    ["Pick one class", "Book the next session", "Go with an open mind"],
  ),
  Q(
    "city",
    "volunteer",
    "easy",
    "give",
    20,
    (c) => `Volunteer once in ${city(c)} this month`,
    () => "Volunteering is the fastest way to know a neighbourhood.",
    ["Check VolunteerMatch", "Pick one shift", "Go"],
    { link: (c) => `https://www.volunteermatch.org/search?l=${g(c.city)}` },
  ),
  Q(
    "health",
    "crew",
    "easy",
    "show_up",
    10,
    (c) => `Join a free run club or group class in ${city(c)}`,
    () => "A crew keeps you going and widens your circle.",
    ["Find a run club or park class", "Show up once"],
    {
      link: (c) =>
        `https://www.meetup.com/find/?keywords=run+club&location=${g(c.city)}`,
    },
  ),
  Q(
    "general",
    "3people",
    "stretch",
    "ask",
    20,
    (c) => `Find 3 people already doing "${c.goal}" and follow their work`,
    () => "Seeing real paths makes your next step obvious.",
    [
      "Search LinkedIn and YouTube",
      "Note how each got their first break",
      "Message the one most like you",
    ],
  ),
];

export const questsForDomain = (domain) =>
  GOAL_QUESTS.filter((q) => q.domains.includes(domain));
