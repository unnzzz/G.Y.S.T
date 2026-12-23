// Exact, named opportunities for built-in quests: who runs it, what it gives, the real
// deadline and the page to act on. Checked by hand on CHECKED; dates drive the status shown.
// near: only shown when the user's city matches (local programs).
export const CHECKED = "2026-12-22";
const MI = /ann arbor|ypsilanti|detroit|michigan|dearborn|lansing|grand rapids|royal oak|ferndale|birmingham|troy|novi|south lyon|\bmi\b/i;
const METRO_DETROIT = /detroit|dearborn|royal oak|ferndale|birmingham|troy|novi|southfield|warren|pontiac|livonia|hamtramck/i;

const E = {
  "film:grant": [
    { name: "Sundance Institute Ignite x Adobe Fellowship", what: "Year-long fellowship with mentorship for emerging filmmakers aged 18 to 25.", closes: "2027-02-11", url: "https://www.sundance.org/deadlines" },
    { name: "Roy W. Dean Short Film Grant 2027", what: "$3,000 cash plus donated services for a narrative short under 40 minutes. Open to any country; a past film is required.", note: "2027 round is open now.", url: "https://fromtheheartproductions.com/roy-w-dean-short-film-grant/" },
    { name: "Roy W. Dean Spring Grant 2027", what: "For films of any length at any stage, from development to post. Small application fee.", closes: "2027-05-31", url: "https://fromtheheartproductions.com/roy-w-dean-film-grants-and-awards/" },
    { name: "Kresge Artist Fellowship, Film & Music", what: "$50,000, no strings attached, for artists living in Wayne, Oakland or Macomb County.", note: "The 2027 round is for literary and visual arts. Film & Music reopens in fall 2027.", url: "https://kresgeartsindetroit.org/apply/", near: METRO_DETROIT },
    { name: "Sundance Documentary Fund", what: "Grants for feature documentaries (52 minutes or longer), from development to release. Free to apply.", note: "Next open call is announced in early 2027.", url: "https://www.sundance.org/documentary" },
    { name: "Film Independent Project Involve", what: "Free-tuition fellowship in Los Angeles where teams make a short together, January to October.", note: "2027 applications closed in July 2026. The next round usually opens in May.", url: "https://www.filmindependent.org/programs/applications/" },
    { name: "Michigan Arts and Culture Council", action: "Ask one Michigan film nonprofit to be your fiscal sponsor for a Michigan Arts and Culture Council grant", what: "Funds nonprofits only, not individual artists. Apply through a nonprofit partner or a fiscal sponsor.", note: "Good to know before you spend time on it.", url: "https://www.michiganbusiness.org/industries/macc/macc-grants/", near: MI },
  ],
  "film:festivals3": [
    { name: "Ann Arbor Film Festival (65th)", what: "The oldest experimental film festival, Oscar-qualifying for shorts. Festival runs March 23 to 28, 2027.", note: "Submissions closed Sept 30, 2026. Next call opens July 1, 2027.", url: "https://www.aafilmfest.org/call-for-entries", near: MI },
    { name: "Detroit International Festival of Animation", what: "Animated shorts. Screens April 3, 2027 at the Senate Theater, Detroit.", closes: "2027-02-01", url: "https://filmfreeway.com/difestofanim", near: MI },
    { name: "MOMO Film Festival, South Lyon", what: "Shorts from 1 to 31 minutes and features. Festival October 9 to 11, 2027.", closes: "2027-04-30", url: "https://filmmakers.festhome.com/en/festival/7216", near: MI },
    { name: "Michigan International Film Festival", what: "Shorts up to 45 minutes. Festival June 25 to 27, 2027.", url: "https://filmfreeway.com/MichiganInternationalFilmFestival", near: MI },
    { name: "Festival of Darkness", what: "Horror and macabre shorts. Screens October 9, 2027 at the Redford Theatre, Detroit.", closes: "2027-08-01", url: "https://filmfreeway.com/FestivalofDarkness", near: MI },
    { name: "Cinema North, Traverse City", what: "Free to submit in every category for 2027.", url: "https://filmfreeway.com/cinemanorth", near: MI },
    { name: "Open Projector Night, Grand Rapids", what: "Michigan-related films under 20 minutes, with an audience vote.", url: "https://filmfreeway.com/OpenProjectorNight", near: MI },
    { name: "Freep Film Festival", what: "Documentaries, curated by the Detroit Free Press. Has a Michigan director award and a short doc award.", url: "https://filmfreeway.com/FreepFilmFestival", near: MI },
    { name: "Cleveland International Film Festival (CIFF51)", what: "One of the largest Midwest festivals, spring 2027. Films finished after June 1, 2024 are eligible.", url: "https://filmfreeway.com/ClevelandInternationalFilmFestival" },
  ],
  "film:programmer": [
    { name: "Ann Arbor Film Festival programming team", what: "Submission questions go to submissions@aafilmfest.org. Ask about runtime or fit, one question only.", url: "https://www.aafilmfest.org/call-for-entries", near: MI },
    { name: "Freep Film Festival", what: "Curated by Detroit Free Press staff. Their FilmFreeway page says how to tell them about a doc that fits.", url: "https://filmfreeway.com/FreepFilmFestival", near: MI },
    { name: "Cleveland International Film Festival", what: "Their FilmFreeway page links the Call for Entries FAQ and the programming contact.", url: "https://filmfreeway.com/ClevelandInternationalFilmFestival" },
  ],
  "film:crewcall": [
    { name: "Filmmakers Helping Filmmakers (Detroit)", what: "Local Meetup group for crew, shoots and screenings.", url: "https://www.meetup.com/filmmakers-helping-filmmakers/", near: MI },
    { name: "Fylm TV Discord", what: "Online community run by Detroit's Fylm TV Film Festival. Crew calls get posted here.", url: "https://www.fylmtv.com/discord", near: MI },
    { name: "ProductionHub jobs", what: "Paid crew listings by city. Filter to your area and PA, grip or camera roles.", url: "https://www.productionhub.com/jobs" },
    { name: "Staff Me Up", what: "Production crew jobs, mostly paid TV and commercial work.", url: "https://www.staffmeup.com/" },
  ],
  "film:screening": [
    { name: "Ann Arbor Film Festival", what: "March 23 to 28, 2027. Filmmakers do Q&As after most programs.", url: "https://www.aafilmfest.org/", near: /ann arbor|ypsilanti|detroit|michigan/i },
    { name: "Michigan Theater and State Theatre", what: "Ann Arbor's main arthouse screens. Check their calendar for nights with a filmmaker present.", url: "https://www.michtheater.org/", near: /ann arbor|ypsilanti/i },
    { name: "Detroit Film Theatre at the DIA", what: "Detroit's arthouse cinema inside the Detroit Institute of Arts.", url: "https://www.dia.org/", near: METRO_DETROIT },
  ],
  "film:society": [
    { name: "Filmmakers Helping Filmmakers (Detroit)", what: "Monthly meetups for local filmmakers.", url: "https://www.meetup.com/filmmakers-helping-filmmakers/", near: MI },
    { name: "Fylm TV Discord", what: "Online filmmaker community tied to a Detroit festival.", url: "https://www.fylmtv.com/discord", near: MI },
  ],
  "film:teaser": [
    { name: "Vimeo Staff Picks", what: "Study 3 recent picks for how long their teasers are and what the first shot is.", url: "https://vimeo.com/channels/staffpicks" },
  ],
  "film:editor": [
    { name: "Short of the Week", what: "Each featured short lists its full crew. Pick an editor whose cut you admire.", url: "https://www.shortoftheweek.com/" },
    { name: "Vimeo Staff Picks", what: "Editors are credited in the description of most picks.", url: "https://vimeo.com/channels/staffpicks" },
  ],
  "film:producer": [
    { name: "Short of the Week", what: "Producers of featured shorts often have a feature in development. Credits are on each page.", url: "https://www.shortoftheweek.com/" },
  ],
  "film:letterboxd": [
    { name: "Letterboxd", what: "Write your review and tag the film's director if they have an account.", url: "https://letterboxd.com/" },
  ],
};
// Generic quests point at the same lists when the goal is film.
const ALIAS = { "film:apply_long": "film:grant", "film:workshop": "film:society", "film:meetup": "film:society", "film:volunteer": "film:festivals3", "film:credit": "film:editor" };

export function exactFor(q, profile = {}) {
  if (!q) return [];
  const key = q.template && q.template.includes(":") ? q.template : `${profile.domain || "general"}:${q.template || ""}`;
  const list = E[key] || E[ALIAS[key]] || [];
  const city = `${profile.city || ""}`;
  return list.filter((x) => !x.near || x.near.test(city));
}

export function statusOf(x, now = new Date()) {
  if (!x.closes) return { open: null, text: x.note || "" };
  const end = new Date(x.closes + "T23:59:59");
  const days = Math.ceil((end - now) / 86400000);
  const date = end.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  if (days < 0) return { open: false, text: `Closed ${date}.${x.note ? " " + x.note : ""}` };
  return { open: true, days, text: `Closes ${date}${days <= 30 ? `, in ${days} day${days === 1 ? "" : "s"}` : ""}.${x.note ? " " + x.note : ""}` };
}

// Hand-checked items become research items for matching goals, so a film goal in Michigan
// has exact cards even before (or without) live research.
const KIND = { "film:grant": "grant", "film:festivals3": "festival", "film:programmer": "person", "film:crewcall": "community", "film:screening": "event", "film:society": "community", "film:teaser": "place", "film:editor": "place", "film:producer": "place", "film:letterboxd": "place" };
const ACTION = {
  grant: (x) => `Start your application to ${x.name}`,
  festival: (x) => `Submit your short to ${x.name}`,
  person: (x) => `Write to ${x.name} with one question`,
  community: (x) => `Join ${x.name} and reply to one post`,
  event: (x) => `Pick a screening at ${x.name} and go`,
  place: (x) => `Open ${x.name} and pick one person to write to`,
};
export function seedItems(goal = "", city = "") {
  if (!/film|direct|cinema|movie|screen|documentar|filmmak/i.test(goal)) return [];
  const out = [];
  for (const [key, list] of Object.entries(E)) {
    const kind = KIND[key];
    for (const x of list) {
      if (x.near && !x.near.test(city)) continue;
      const st = statusOf(x);
      if (st.open === false && !x.note) continue;
      out.push({
        kind, name: x.name, org: "", what: [x.what, st.text].filter(Boolean).join(" "),
        deadline: x.closes && st.open ? x.closes : null, date: null, place: "",
        url: x.url, email: null, action: x.action || (st.open === false || (/opens|reopens|next/i.test(x.note || "") && !x.closes) ? `Save ${x.name} and put its next round in your calendar` : ACTION[kind](x)),
        sourceUrl: x.url, verified: `checked ${CHECKED}`,
      });
    }
  }
  return out;
}
