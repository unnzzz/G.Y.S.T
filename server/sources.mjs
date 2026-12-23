import { priceOf } from "./ical.mjs";
// Live opportunity sources. Each adapter returns normalised items:
// {type: event|job|grant, title, url, date?, end?, close?, place?, org?, sourceName, domains?}
// Adapters with no key configured return [] so the app still works.

const KEYWORDS = {
  film: ["film", "cinema", "screening", "documentary", "filmmaker"],
  music: ["music", "concert", "songwriter", "open mic"],
  writing: ["writing", "author", "poetry", "literary", "book"],
  design: ["design", "art", "exhibition", "illustration", "photography"],
  founder: ["startup", "entrepreneur", "founder", "pitch", "small business"],
  tech: ["tech", "software", "AI", "hackathon", "data"],
  job: ["career", "networking", "professional"],
  money: ["finance", "grant", "investing"],
  friends: ["social", "community", "club"],
  love: ["social", "class", "singles"],
  city: ["neighborhood", "community", "housing"],
  health: ["fitness", "run", "yoga", "climbing"],
  general: ["networking", "workshop", "talk"],
};
export const keywordsFor = (domain) => KEYWORDS[domain] || KEYWORDS.general;

const cache = new Map();
async function cached(key, ms, fn) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ms) return hit.value;
  try {
    const value = await fn();
    cache.set(key, { at: Date.now(), value });
    return value;
  } catch (e) {
    console.warn("source failed", key, e.message);
    return hit?.value || [];
  }
}

// Ticketmaster Discovery API: free key at developer.ticketmaster.com (5,000 calls/day).
export function ticketmaster({ city, domain }) {
  const key = process.env.TICKETMASTER_KEY;
  if (!key || !city) return [];
  const kw = keywordsFor(domain)[0];
  return cached(`tm:${city}:${kw}`, 6 * 3600e3, async () => {
    const u = new URL("https://app.ticketmaster.com/discovery/v2/events.json");
    u.search = new URLSearchParams({
      apikey: key,
      city,
      keyword: kw,
      size: "20",
      sort: "date,asc",
    });
    const r = await fetch(u, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw Error("ticketmaster " + r.status);
    const j = await r.json();
    return (j._embedded?.events || []).map((e) => {
      const v = e._embedded?.venues?.[0] || {};
      const address = [
        v.name,
        v.address?.line1,
        v.city?.name,
        v.state?.stateCode,
        v.postalCode,
      ]
        .filter(Boolean)
        .join(", ");
      const pr = e.priceRanges?.[0];
      return {
        type: "event",
        title: e.name,
        url: e.url,
        ticketUrl: e.url,
        time: e.dates?.start?.localTime || null,
        address: address || null,
        mapUrl: address
          ? "https://www.google.com/maps/search/?api=1&query=" +
            encodeURIComponent(address)
          : null,
        priceText: pr
          ? pr.min === pr.max
            ? `${pr.currency || ""} ${pr.min}`.trim()
            : `${pr.currency || ""} ${pr.min}–${pr.max}`.trim()
          : null,
        date: e.dates?.start?.dateTime || e.dates?.start?.localDate,
        place: [
          e._embedded?.venues?.[0]?.name,
          e._embedded?.venues?.[0]?.city?.name,
        ]
          .filter(Boolean)
          .join(", "),
        price: e.priceRanges?.length
          ? e.priceRanges[0].min > 0
            ? "Paid"
            : "Free"
          : "Paid",
        sourceName: "Ticketmaster",
        domains: [domain],
      };
    });
  });
}

// Grants.gov search2: no key. Federal grants and fellowships (arts and humanities included).
export function grants({ domain }) {
  if (
    ![
      "film",
      "music",
      "writing",
      "design",
      "founder",
      "money",
      "tech",
    ].includes(domain)
  )
    return [];
  const kw = {
    film: "film",
    music: "music",
    writing: "literature",
    design: "arts",
    founder: "small business",
    money: "small business",
    tech: "technology",
  }[domain];
  return cached(`grants:${kw}`, 12 * 3600e3, async () => {
    const r = await fetch("https://api.grants.gov/v1/api/search2", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        keyword: kw,
        rows: 25,
        oppStatuses: "forecasted|posted",
        // 21 = individuals. Most federal grants are for organisations, which a person can't apply to.
        eligibilities: "21",
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw Error("grants " + r.status);
    const j = await r.json();
    const us = (d) => {
      const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(d || "");
      return m ? `${m[3]}-${m[1]}-${m[2]}` : null;
    };
    return (j.data?.oppHits || [])
      .map((o) => ({
        type: "grant",
        title: o.title,
        org: o.agencyName,
        url: `https://www.grants.gov/search-results-detail/${encodeURIComponent(o.id)}`,
        close: us(o.closeDate),
        sourceName: "Grants.gov",
        domains: [domain],
      }))
      // The keyword must be in the title itself, not buried in a long description, and generic
      // agency notices (Annual Program Statements, cooperative agreements) never count.
      .filter((o) => TITLE_FIT[domain].test(o.title) && !/annual program statement|\bAPS\b|cooperative agreement|notice of funding|NOFO|forecast/i.test(o.title))
      .filter((o) => !o.close || Date.parse(o.close) > Date.now());
  });
}
const TITLE_FIT = {
  film: /\b(film|cinema|media arts|documentar|screen|moving image)/i,
  music: /\b(music|composer|song|orchestra|jazz)/i,
  writing: /\b(literature|literary|writ(er|ing)|poet|translation|creative writing)/i,
  design: /\b(arts?|artist|design|visual|craft|creative)\b/i,
  founder: /\b(small business|entrepreneur|startup|SBIR|STTR)/i,
  money: /\b(small business|entrepreneur|financial)/i,
  tech: /\b(SBIR|STTR|technology|innovation|research fellowship)/i,
};

// Remotive (already fetched by the main server) filtered by the goal's keywords.
export function jobsFor(jobs, { goal, domain }) {
  if (
    !["tech", "job", "founder", "design", "writing", "money"].includes(domain)
  )
    return [];
  const words = (goal || "")
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length > 3);
  const kws = [...words, ...keywordsFor(domain).map((k) => k.toLowerCase())];
  return jobs
    .filter((j) =>
      kws.some((k) => (j.title + " " + j.category).toLowerCase().includes(k)),
    )
    .slice(0, 10)
    .map((j) => ({
      type: "job",
      title: j.title,
      org: j.company_name,
      url: j.url,
      sourceName: "Remotive",
      domains: [domain],
    }));
}

// Campus calendars (existing feeds.mjs) filtered by keyword.
export function campusFor(events, { domain }) {
  const kws = keywordsFor(domain).map((k) => k.toLowerCase());
  return events
    .filter((e) =>
      kws.some((k) =>
        (e.title + " " + (e.tags || "")).toLowerCase().includes(k),
      ),
    )
    .slice(0, 12)
    .map((e) => {
      const [s, en] = (e.dates || "").split("/");
      const iso = (x) =>
        x
          ? x.replace(
              /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/,
              "$1-$2-$3T$4:$5:$6$7",
            )
          : null;
      return {
        type: "event",
        title: e.title,
        url: e.url,
        date: iso(s),
        end: iso(en),
        place: e.where,
        price: priceOf(e.title + " " + (e.tags || "")),
        sourceName: e.source,
        domains: [domain],
      };
    });
}

// TMDB: similar films and crew credits for daily film questions. Read token from themoviedb.org.
export function tmdbSearch(query) {
  const token = process.env.TMDB_TOKEN;
  if (!token || !query) return [];
  return cached(`tmdb:${query}`, 24 * 3600e3, async () => {
    const u = new URL("https://api.themoviedb.org/3/search/movie");
    u.search = new URLSearchParams({ query, include_adult: "false" });
    const r = await fetch(u, {
      headers: { Authorization: "Bearer " + token },
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) throw Error("tmdb " + r.status);
    const j = await r.json();
    const m = j.results?.[0];
    if (!m) return [];
    const c = await fetch(
      `https://api.themoviedb.org/3/movie/${m.id}/credits`,
      {
        headers: { Authorization: "Bearer " + token },
        signal: AbortSignal.timeout(8000),
      },
    ).then((x) => x.json());
    const crew = (c.crew || [])
      .filter((p) =>
        [
          "Director",
          "Director of Photography",
          "Editor",
          "Original Music Composer",
          "Screenplay",
          "Writer",
        ].includes(p.job),
      )
      .slice(0, 6);
    return [
      {
        title: m.title,
        year: (m.release_date || "").slice(0, 4),
        crew: crew.map((p) => ({ name: p.name, job: p.job })),
      },
    ];
  });
}
