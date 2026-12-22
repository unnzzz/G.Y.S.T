// Live connectors. Each one runs on the device with the user's own key from
// Settings; keys never leave the device except to that service.
// run(ctx) returns normalized items:
// { kind, title, url, date, where, cost, note, source }
const json = async (url, opts) => {
  const r = await fetch(url, opts);
  if (!r.ok) throw new Error(r.status + " " + (await r.text()).slice(0, 140));
  return r.json();
};
const https = (u) => (/^https:\/\//i.test(u || "") ? u : "");
const ymd = (t) => (t ? String(t).slice(0, 10) : "");
const words = (s, n = 4) =>
  String(s || "")
    .replace(/[^\p{L}\p{N} ]/gu, " ")
    .split(/\s+/)
    .filter(
      (w) => w.length > 2 && !/become|want|get|my|the|and|for|more/i.test(w),
    )
    .slice(0, n)
    .join(" ");
let geo = {};
export async function locate(city) {
  if (!city) throw new Error("Add your city in Settings first.");
  if (geo[city]) return geo[city];
  const [hit] = await json(
    "https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" +
      encodeURIComponent(city),
  );
  if (!hit) throw new Error("Couldn’t find " + city + " on the map.");
  return (geo[city] = { lat: +hit.lat, lon: +hit.lon });
}
const miles = (a, b) => {
  const r = (x) => (x * Math.PI) / 180,
    d =
      Math.sin(r(b.lat - a.lat) / 2) ** 2 +
      Math.cos(r(a.lat)) *
        Math.cos(r(b.lat)) *
        Math.sin(r(b.lon - a.lon) / 2) ** 2;
  return Math.round(7918 * Math.asin(Math.sqrt(d)));
};
const osmTags = {
  film: [
    'amenity"="cinema',
    'amenity"="arts_centre',
    'shop"="books',
    'amenity"="library',
  ],
  tech: ['leisure"="hackerspace', 'office"="coworking', 'amenity"="library'],
  design: ['tourism"="gallery', 'amenity"="arts_centre', 'shop"="books'],
  science: ['amenity"="library', 'amenity"="university'],
  money: ['office"="coworking', 'amenity"="library'],
  love: [
    'sport"="climbing',
    'amenity"="community_centre',
    'leisure"="sports_centre',
  ],
  all: [
    'amenity"="library',
    'amenity"="community_centre',
    'leisure"="hackerspace',
    'sport"="climbing',
  ],
};
export const sources = [
  {
    id: "gemini",
    name: "Gemini",
    group: "AI brain",
    what: "Smart deals, the coach, reading flyers and links, finding events and people with Google Search",
    cost: "Free tier, then paid",
    signup: "https://aistudio.google.com/apikey",
    keys: [
      ["gemini", "API key"],
      ["geminiModel", "Model (optional)", "gemini-3.5-flash"],
    ],
  },
  {
    id: "osm",
    name: "OpenStreetMap places",
    group: "Places",
    what: "Libraries, cinemas, makerspaces, coworking, climbing gyms and community centres near you",
    cost: "Free, no key",
    async run(c) {
      const at = await locate(c.city),
        r = Math.min(80, +c.radius || 10) * 1609;
      const q = (osmTags[c.lane] || osmTags.all)
        .map((t) => `nwr["${t}"](around:${r},${at.lat},${at.lon});`)
        .join("");
      const res = await json("https://overpass-api.de/api/interpreter", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body:
          "data=" +
          encodeURIComponent(`[out:json][timeout:20];(${q});out center 40;`),
      });
      return res.elements
        .filter((e) => e.tags?.name)
        .map((e) => {
          const p = {
              lat: e.lat ?? e.center?.lat,
              lon: e.lon ?? e.center?.lon,
            },
            kind = Object.entries(e.tags).find(([k]) =>
              [
                "amenity",
                "leisure",
                "office",
                "shop",
                "sport",
                "tourism",
              ].includes(k),
            );
          return {
            kind: "place",
            title: e.tags.name,
            url:
              https(e.tags.website) ||
              `https://www.openstreetmap.org/${e.type}/${e.id}`,
            where:
              (kind?.[1] || "").replaceAll("_", " ") +
              " · " +
              miles(at, p) +
              " mi",
            cost: "Free to visit",
            note: "Always-on collision spot. Check its events page.",
            dist: miles(at, p),
          };
        })
        .sort((a, b) => a.dist - b.dist)
        .slice(0, 20);
    },
  },
  {
    id: "feeds",
    name: "Library, campus and venue feeds",
    group: "Events",
    what: "Any iCal (.ics) or RSS calendar: libraries, universities, museums, newsletters",
    cost: "Free, no key",
    keys: [["feeds", "Feed URLs, one per line"]],
    async run(c) {
      const urls = (c.keys.feeds || "").split(/\s+/).filter(https);
      if (!urls.length)
        throw new Error("Add at least one feed URL in Settings.");
      const out = [];
      for (const u of urls) {
        const text = await (await fetch(u)).text();
        if (/BEGIN:VEVENT/.test(text)) {
          for (const ev of text.split("BEGIN:VEVENT").slice(1)) {
            const g = (k) =>
              (ev.match(new RegExp("\\n" + k + "[^:\\n]*:([^\\n]*)")) ||
                [])[1]?.trim();
            const dt = g("DTSTART") || "";
            out.push({
              kind: "event",
              title: (g("SUMMARY") || "Event").replace(/\\,/g, ","),
              url: https(g("URL")) || u,
              date: dt
                ? `${dt.slice(0, 4)}-${dt.slice(4, 6)}-${dt.slice(6, 8)}`
                : "",
              where: (g("LOCATION") || "").replace(/\\,/g, ","),
              cost: "",
              source: new URL(u).hostname,
            });
          }
        } else {
          const doc = new DOMParser().parseFromString(text, "text/xml");
          for (const it of [...doc.querySelectorAll("item, entry")].slice(
            0,
            25,
          )) {
            const t = (s) => it.querySelector(s)?.textContent?.trim() || "";
            out.push({
              kind: "event",
              title: t("title"),
              url:
                https(
                  t("link") || it.querySelector("link")?.getAttribute("href"),
                ) || u,
              date: ymd(
                new Date(
                  t("pubDate") || t("updated") || Date.now(),
                ).toISOString(),
              ),
              where: "",
              source: new URL(u).hostname,
            });
          }
        }
      }
      return out.filter((e) => !e.date || e.date >= c.today).slice(0, 40);
    },
  },
  {
    id: "legistar",
    name: "City council meetings (Legistar)",
    group: "Events",
    what: "Upcoming public city meetings, where developers, architects and journalists gather",
    cost: "Free, no key",
    keys: [["legistar", "Your city’s Legistar name (e.g. a2gov)"]],
    async run(c) {
      if (!c.keys.legistar)
        throw new Error("Add your city’s Legistar name in Settings.");
      const r = await json(
        `https://webapi.legistar.com/v1/${encodeURIComponent(c.keys.legistar)}/events?$filter=EventDate+ge+datetime'${c.today}'&$orderby=EventDate&$top=15`,
      );
      return r.map((e) => ({
        kind: "event",
        title: e.EventBodyName + " meeting",
        url: https(e.EventInSiteURL) || "",
        date: ymd(e.EventDate),
        where: e.EventLocation || "",
        cost: "Free",
        source: "Legistar",
      }));
    },
  },
  {
    id: "remotive",
    name: "Remotive jobs",
    group: "Jobs and grants",
    what: "Remote job listings",
    cost: "Free, no key",
    async run(c) {
      const r = await json(
        "https://remotive.com/api/remote-jobs?limit=30&search=" +
          encodeURIComponent(words(c.goal, 2)),
      );
      return r.jobs.map((j) => ({
        kind: "job",
        title: j.title + " · " + j.company_name,
        url: https(j.url),
        date: ymd(j.publication_date),
        where: j.candidate_required_location,
        cost: "Apply",
        source: "Remotive",
      }));
    },
  },
  {
    id: "grants",
    name: "Grants.gov",
    group: "Jobs and grants",
    what: "Open and forecast federal grants, including arts and humanities",
    cost: "Free, no key",
    async run(c) {
      const r = await json("https://api.grants.gov/v1/api/search2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          keyword: words(c.goal, 3),
          oppStatuses: "forecasted|posted",
          rows: 20,
        }),
      });
      return (r.data?.oppHits || []).map((g) => ({
        kind: "grant",
        title: g.title,
        url: "https://www.grants.gov/search-results-detail/" + g.id,
        date: g.closeDate
          ? g.closeDate.replace(/(\d+)\/(\d+)\/(\d+)/, "$3-$1-$2")
          : "",
        where: g.agency || g.agencyCode,
        cost: "Closes " + (g.closeDate || "TBD"),
        source: "Grants.gov",
      }));
    },
  },
  {
    id: "hn",
    name: "Hacker News",
    group: "Communities",
    what: "Who is Hiring threads and recent posts about your goal",
    cost: "Free, no key",
    async run(c) {
      const r = await json(
        "https://hn.algolia.com/api/v1/search_by_date?tags=story&hitsPerPage=20&query=" +
          encodeURIComponent(words(c.goal, 3)),
      );
      return r.hits.map((h) => ({
        kind: "post",
        title: h.title,
        url: "https://news.ycombinator.com/item?id=" + h.objectID,
        date: ymd(h.created_at),
        where: h.num_comments + " comments",
        source: "Hacker News",
      }));
    },
  },
  {
    id: "reddit",
    name: "Reddit",
    group: "Communities",
    what: "New posts in your city’s subreddit about your goal",
    cost: "Free, no key",
    keys: [["subreddit", "Subreddit (optional, e.g. AnnArbor)", ""]],
    async run(c) {
      const sub = (c.keys.subreddit || c.city.split(",")[0]).replace(
        /\s+/g,
        "",
      );
      const r = await json(
        `https://www.reddit.com/r/${encodeURIComponent(sub)}/search.json?restrict_sr=1&sort=new&limit=20&q=` +
          encodeURIComponent(words(c.goal, 2) || "meetup"),
      );
      return r.data.children.map(({ data: p }) => ({
        kind: "post",
        title: p.title,
        url: "https://www.reddit.com" + p.permalink,
        date: ymd(new Date(p.created_utc * 1000).toISOString()),
        where: "r/" + p.subreddit,
        source: "Reddit",
      }));
    },
  },
  {
    id: "github",
    name: "GitHub",
    group: "Communities",
    what: "Good first issues in projects near your goal",
    cost: "Free, no key",
    async run(c) {
      const r = await json(
        "https://api.github.com/search/issues?sort=created&per_page=20&q=" +
          encodeURIComponent(
            `${words(c.goal, 2)} label:"good first issue" state:open`,
          ),
      );
      return r.items.map((i) => ({
        kind: "post",
        title: i.title,
        url: https(i.html_url),
        date: ymd(i.created_at),
        where: i.repository_url.split("/").slice(-2).join("/"),
        source: "GitHub",
      }));
    },
  },
  {
    id: "arxiv",
    name: "arXiv",
    group: "Communities",
    what: "Papers published this week, so you can write to researchers on day one",
    cost: "Free, no key",
    async run(c) {
      const text = await (
        await fetch(
          "https://export.arxiv.org/api/query?sortBy=submittedDate&max_results=15&search_query=all:" +
            encodeURIComponent(words(c.goal, 2)),
        )
      ).text();
      const doc = new DOMParser().parseFromString(text, "text/xml");
      return [...doc.querySelectorAll("entry")].map((e) => ({
        kind: "paper",
        title: e.querySelector("title")?.textContent.replace(/\s+/g, " "),
        url: https(e.querySelector("id")?.textContent),
        date: ymd(e.querySelector("published")?.textContent),
        where: [...e.querySelectorAll("author name")]
          .map((n) => n.textContent)
          .slice(0, 3)
          .join(", "),
        source: "arXiv",
      }));
    },
  },
  {
    id: "ticketmaster",
    name: "Ticketmaster",
    group: "Events",
    what: "Concerts, theatre, screenings and festivals near you",
    cost: "Free key",
    signup: "https://developer.ticketmaster.com/",
    keys: [["ticketmaster", "Consumer key"]],
    async run(c) {
      const at = await locate(c.city);
      const r = await json(
        `https://app.ticketmaster.com/discovery/v2/events.json?size=20&sort=date,asc&apikey=${encodeURIComponent(c.keys.ticketmaster)}&latlong=${at.lat},${at.lon}&radius=${+c.radius || 25}&unit=miles&keyword=${encodeURIComponent(words(c.goal, 1))}`,
      );
      return (r._embedded?.events || []).map((e) => ({
        kind: "event",
        title: e.name,
        url: https(e.url),
        date: e.dates?.start?.localDate,
        where: e._embedded?.venues?.[0]?.name || "",
        cost: e.priceRanges
          ? "From $" + Math.round(e.priceRanges[0].min)
          : "Paid",
        source: "Ticketmaster",
      }));
    },
  },
  {
    id: "seatgeek",
    name: "SeatGeek",
    group: "Events",
    what: "Shows, comedy, talks and theatre",
    cost: "Free key",
    signup: "https://seatgeek.com/account/develop",
    keys: [["seatgeek", "Client ID"]],
    async run(c) {
      const at = await locate(c.city);
      const r = await json(
        `https://api.seatgeek.com/2/events?per_page=20&client_id=${encodeURIComponent(c.keys.seatgeek)}&lat=${at.lat}&lon=${at.lon}&range=${+c.radius || 25}mi`,
      );
      return r.events.map((e) => ({
        kind: "event",
        title: e.title,
        url: https(e.url),
        date: ymd(e.datetime_local),
        where: e.venue?.name,
        cost: e.stats?.lowest_price ? "From $" + e.stats.lowest_price : "Paid",
        source: "SeatGeek",
      }));
    },
  },
  {
    id: "predicthq",
    name: "PredictHQ",
    group: "Events",
    what: "Conferences, expos, festivals and community events in one feed",
    cost: "Paid (14-day trial)",
    signup: "https://www.predicthq.com/",
    keys: [["predicthq", "Access token"]],
    async run(c) {
      const at = await locate(c.city);
      const r = await json(
        `https://api.predicthq.com/v1/events/?limit=20&sort=start&active.gte=${c.today}&within=${+c.radius || 25}mi@${at.lat},${at.lon}&category=conferences,expos,festivals,community,performing-arts&q=${encodeURIComponent(words(c.goal, 1))}`,
        {
          headers: {
            Authorization: "Bearer " + c.keys.predicthq,
            Accept: "application/json",
          },
        },
      );
      return r.results.map((e) => ({
        kind: "event",
        title: e.title,
        url: "",
        date: ymd(e.start),
        where: e.entities?.[0]?.name || e.category,
        cost: "",
        source: "PredictHQ",
      }));
    },
  },
  {
    id: "apify",
    name: "Apify scrapers",
    group: "Events",
    what: "Eventbrite, Meetup and Luma (no free public search), plus public Facebook events",
    cost: "Paid ($5 monthly free credit)",
    signup: "https://console.apify.com/settings/integrations",
    keys: [
      ["apify", "API token"],
      ["apifyActor", "Events actor", "trendcraft~events-scraper"],
    ],
    async run(c) {
      const actor = (c.keys.apifyActor || "trendcraft~events-scraper").replace(
        "/",
        "~",
      );
      const items = await json(
        `https://api.apify.com/v2/acts/${encodeURIComponent(actor)}/run-sync-get-dataset-items?token=${encodeURIComponent(c.keys.apify)}&timeout=120&maxItems=40`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            location: c.city,
            city: c.city,
            keyword: words(c.goal, 2),
            query: words(c.goal, 2),
            sources: ["eventbrite", "luma", "meetup"],
            platforms: ["eventbrite", "luma", "meetup"],
            maxItems: 40,
          }),
        },
      );
      return items.map((e) => ({
        kind: "event",
        title: e.title || e.name,
        url: https(e.url || e.link || e.eventUrl),
        date: ymd(e.startDate || e.start || e.date || e.startTime),
        where:
          e.venue?.name || e.venueName || e.location?.name || e.address || "",
        cost: e.isFree || e.free ? "Free" : e.price ? String(e.price) : "",
        source: e.source || e.platform || "Apify",
      }));
    },
  },
  {
    id: "places",
    name: "Google Places",
    group: "Places",
    what: "Collision spots by goal: run clubs, rental houses, studios, cafés near your industry",
    cost: "Free monthly cap, then paid",
    signup: "https://console.cloud.google.com/google/maps-apis/credentials",
    keys: [["places", "API key"]],
    async run(c) {
      const out = [];
      for (const q of [
        words(c.goal, 2) + " studio",
        c.lane === "film" ? "camera rental house" : "coworking",
        "run club",
      ]) {
        const r = await json(
          "https://places.googleapis.com/v1/places:searchText",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Goog-Api-Key": c.keys.places,
              "X-Goog-FieldMask":
                "places.displayName,places.formattedAddress,places.googleMapsUri",
            },
            body: JSON.stringify({
              textQuery: q + " in " + c.city,
              pageSize: 6,
            }),
          },
        );
        for (const p of r.places || [])
          out.push({
            kind: "place",
            title: p.displayName?.text,
            url: https(p.googleMapsUri),
            where: p.formattedAddress,
            cost: "",
            note: "Found for “" + q + "”",
            source: "Google Places",
          });
      }
      return out;
    },
  },
  {
    id: "tmdb",
    name: "TMDB",
    group: "Film",
    what: "Film recommendations and full crew credits for the daily film question",
    cost: "Free key (non-commercial)",
    signup: "https://www.themoviedb.org/settings/api",
    keys: [["tmdb", "API key (v3)"]],
  },
  {
    id: "youtube",
    name: "YouTube",
    group: "Video",
    what: "New uploads about your goal, and channels of people you meet",
    cost: "Free key",
    signup:
      "https://console.cloud.google.com/apis/library/youtube.googleapis.com",
    keys: [["youtube", "API key"]],
    async run(c) {
      const r = await json(
        `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&order=date&maxResults=15&key=${encodeURIComponent(c.keys.youtube)}&q=${encodeURIComponent(words(c.goal, 3) + " " + c.city)}`,
      );
      return r.items.map((v) => ({
        kind: "video",
        title: v.snippet.title,
        url: "https://www.youtube.com/watch?v=" + v.id.videoId,
        date: ymd(v.snippet.publishedAt),
        where: v.snippet.channelTitle,
        note: "Leave one specific comment. Small creators answer.",
        source: "YouTube",
      }));
    },
  },
  {
    id: "vimeo",
    name: "Vimeo",
    group: "Video",
    what: "New shorts and reels to find rising directors, DPs and editors",
    cost: "Free token",
    signup: "https://developer.vimeo.com/apps",
    keys: [["vimeo", "Access token"]],
    async run(c) {
      const r = await json(
        `https://api.vimeo.com/videos?sort=date&per_page=15&query=${encodeURIComponent(words(c.goal, 2) + " " + c.city)}`,
        { headers: { Authorization: "Bearer " + c.keys.vimeo } },
      );
      return r.data.map((v) => ({
        kind: "video",
        title: v.name,
        url: https(v.link),
        date: ymd(v.created_time),
        where: v.user?.name,
        note: "Check the credits, then follow the trail.",
        source: "Vimeo",
      }));
    },
  },
  {
    id: "tavily",
    name: "Tavily search",
    group: "People and search",
    what: "Web search for niche conferences, Discord directories and public contact pages",
    cost: "Free tier",
    signup: "https://app.tavily.com/",
    keys: [["tavily", "API key"]],
    async run(c) {
      const r = await json("https://api.tavily.com/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + c.keys.tavily,
        },
        body: JSON.stringify({
          query: `${words(c.goal, 3)} events meetups ${c.city} upcoming`,
          max_results: 10,
        }),
      });
      return r.results.map((x) => ({
        kind: "event",
        title: x.title,
        url: https(x.url),
        where: new URL(x.url).hostname,
        note: (x.content || "").slice(0, 140),
        source: "Tavily",
      }));
    },
  },
  {
    id: "hunter",
    name: "Hunter.io",
    group: "People and search",
    what: "Verified public work emails from a company domain",
    cost: "Free 50 credits a month",
    signup: "https://hunter.io/api-keys",
    keys: [["hunter", "API key"]],
  },
  {
    id: "apollo",
    name: "Apollo",
    group: "People and search",
    what: "People by role and city, with work emails (licensed data)",
    cost: "Free credits, then paid",
    signup: "https://app.apollo.io/#/settings/integrations/api",
    keys: [["apollo", "API key"]],
  },
  {
    id: "pdl",
    name: "People Data Labs",
    group: "People and search",
    what: "People by role, industry and city; licensed for use inside apps",
    cost: "Free 100 a month, then paid",
    signup: "https://dashboard.peopledatalabs.com/",
    keys: [["pdl", "API key"]],
  },
  {
    id: "contacts",
    name: "Google Contacts",
    group: "Your network",
    what: "Find dormant ties in your own contacts (read-only)",
    cost: "Free, needs a Google OAuth client ID",
    signup: "https://console.cloud.google.com/apis/credentials",
    keys: [["googleClient", "OAuth client ID (web)"]],
  },
];
export const byId = Object.fromEntries(sources.map((s) => [s.id, s]));
export const ready = (s, keys) =>
  !s.keys ||
  s.keys.every(([k, , dflt]) => dflt !== undefined || (keys[k] || "").trim());
export function tellCors(e) {
  return e instanceof TypeError
    ? "Couldn’t reach it. Check your connection. If it keeps failing in a web browser, the service may block browsers; it works in the iOS app."
    : e.message;
}

// People finders
export async function hunterDomain(keys, domain) {
  const r = await json(
    `https://api.hunter.io/v2/domain-search?limit=10&domain=${encodeURIComponent(domain)}&api_key=${encodeURIComponent(keys.hunter)}`,
  );
  return r.data.emails.map((e) => ({
    name: [e.first_name, e.last_name].filter(Boolean).join(" ") || e.value,
    role: e.position || "",
    contact: e.value,
    link: https(e.linkedin) || "https://" + domain,
    why: "Public work address · " + e.confidence + "% confidence",
  }));
}
export async function apolloSearch(keys, title, city) {
  const r = await json("https://api.apollo.io/api/v1/mixed_people/search", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Api-Key": keys.apollo },
    body: JSON.stringify({
      person_titles: [title],
      person_locations: [city],
      per_page: 10,
    }),
  });
  return (r.people || []).map((p) => ({
    name: p.name,
    role:
      (p.title || "") +
      (p.organization?.name ? " · " + p.organization.name : ""),
    contact: p.email || "",
    link: https(p.linkedin_url),
    why: "Apollo · " + (p.city || city),
  }));
}
export async function pdlSearch(keys, title, city) {
  const sql = `SELECT * FROM person WHERE job_title='${title.replace(/'/g, "")}' AND location_locality='${city.split(",")[0].replace(/'/g, "").toLowerCase()}'`;
  const r = await json(
    "https://api.peopledatalabs.com/v5/person/search?size=10&sql=" +
      encodeURIComponent(sql),
    { headers: { "X-Api-Key": keys.pdl } },
  );
  return (r.data || []).map((p) => ({
    name: p.full_name,
    role:
      (p.job_title || "") +
      (p.job_company_name ? " · " + p.job_company_name : ""),
    contact: p.work_email || "",
    link: https(p.linkedin_url ? "https://" + p.linkedin_url : ""),
    why: "People Data Labs",
  }));
}
// TMDB: similar films and the crew behind them, for the daily film question
export async function tmdbFilm(keys, title) {
  const k = encodeURIComponent(keys.tmdb),
    base = "https://api.themoviedb.org/3";
  const s = await json(
    `${base}/search/movie?api_key=${k}&query=${encodeURIComponent(title)}`,
  );
  const film = s.results[0];
  if (!film) throw new Error("TMDB couldn’t find “" + title + "”.");
  const [credits, recs] = await Promise.all([
    json(`${base}/movie/${film.id}/credits?api_key=${k}`),
    json(`${base}/movie/${film.id}/recommendations?api_key=${k}`),
  ]);
  const crew = [
    "Director",
    "Director of Photography",
    "Editor",
    "Original Music Composer",
    "Screenplay",
    "Producer",
  ]
    .map((job) => credits.crew.find((c) => c.job === job))
    .filter(Boolean)
    .map((c) => ({
      name: c.name,
      job: c.job,
      url: "https://www.themoviedb.org/person/" + c.id,
    }));
  return {
    film:
      film.title +
      (film.release_date ? " (" + film.release_date.slice(0, 4) + ")" : ""),
    crew,
    next: recs.results.slice(0, 3).map((r) => r.title),
  };
}
// Google Contacts via Google Identity Services (read-only scope)
export async function googleContacts(keys) {
  if (!window.google?.accounts)
    await new Promise((ok, no) => {
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.onload = ok;
      s.onerror = () => no(new Error("Couldn’t load Google sign-in."));
      document.head.append(s);
    });
  const token = await new Promise((ok, no) =>
    google.accounts.oauth2
      .initTokenClient({
        client_id: keys.googleClient,
        scope: "https://www.googleapis.com/auth/contacts.readonly",
        callback: (r) =>
          r.error ? no(new Error(r.error)) : ok(r.access_token),
      })
      .requestAccessToken(),
  );
  const r = await json(
    "https://people.googleapis.com/v1/people/me/connections?pageSize=500&personFields=names,emailAddresses,organizations,urls",
    { headers: { Authorization: "Bearer " + token } },
  );
  return (r.connections || []).map((p) => ({
    name: p.names?.[0]?.displayName || p.emailAddresses?.[0]?.value || "",
    role: [p.organizations?.[0]?.title, p.organizations?.[0]?.name]
      .filter(Boolean)
      .join(" · "),
    contact: p.emailAddresses?.[0]?.value || "",
    link: https(p.urls?.[0]?.value),
  }));
}
