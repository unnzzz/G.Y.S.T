// Every channel Clover can search for people, events and online opportunities.
// Each channel: {id, label, kind, key?, about, run(q, fetch) -> items}
// People items:  {type:"person", name, role, org, location, url, email?, source, sourceUrl, why}
// Opportunity items use the same shape as server/sources.mjs: {type:"event"|"job"|"online", title, url, date?, place?, org?, sourceName}
// No key, or a host that's down: the channel returns [] and reports its status. Nothing is invented:
// every item links to the public page it came from.
import { keywordsFor } from "./sources.mjs";
import { emailsIn, checkEmails } from "./emailcheck.mjs";

const UA = { "User-Agent": "GYST/1.0 (+https://github.com/unnzzz/G.Y.S.T)", Accept: "application/json" };
const T = (ms = 9000) => AbortSignal.timeout(ms);
const strip = (h = "") =>
  String(h)
    .replace(/<p>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x2F;/g, "/")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/[ \t]+/g, " ")
    .trim();
const https = (u) => (typeof u === "string" && /^https:\/\//.test(u) ? u : null);
const q1 = (q) => keywordsFor(q.domain)[0];
async function getJSON(f, url, init = {}) {
  const r = await f(url, { headers: UA, signal: T(), ...init });
  if (!r.ok) throw Error(`${new URL(url).hostname} ${r.status}`);
  return r.json();
}

// ---------- People ----------
const github = {
  id: "github",
  label: "GitHub",
  kind: "people",
  about: "Builders near you by skill. Public profile emails only.",
  async run(q, f) {
    const headers = { ...UA, Accept: "application/vnd.github+json" };
    if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    const terms = [q.name ? `"${q.name}" in:name` : q1(q), q.city && !q.name ? `location:"${q.city}"` : ""].filter(Boolean).join(" ");
    const s = await getJSON(f, `https://api.github.com/search/users?per_page=6&q=${encodeURIComponent(terms)}`, { headers });
    const out = [];
    for (const u of (s.items || []).slice(0, 6)) {
      try {
        const d = await getJSON(f, `https://api.github.com/users/${encodeURIComponent(u.login)}`, { headers });
        out.push({
          type: "person",
          name: d.name || d.login,
          role: d.bio || "",
          org: (d.company || "").replace(/^@/, ""),
          location: d.location || "",
          url: d.html_url,
          site: https(d.blog) || (d.blog && /^[\w.-]+\.[a-z]{2,}/i.test(d.blog) ? `https://${d.blog}` : null),
          email: d.email || null,
          source: "GitHub",
          sourceUrl: d.html_url,
          why: `${d.public_repos} public projects${d.followers ? `, ${d.followers} followers` : ""}`,
        });
      } catch {
        // Profile details are rate limited without a token: still show the account itself.
        out.push({ type: "person", name: u.login, role: "", org: "", location: q.name ? "" : q.city || "", url: u.html_url, email: null, source: "GitHub", sourceUrl: u.html_url, why: "GitHub account (add GITHUB_TOKEN for full profiles)" });
      }
    }
    return out;
  },
};

const bluesky = {
  id: "bluesky",
  label: "Bluesky",
  kind: "people",
  about: "Artists, writers and founders who post publicly. Emails only if they list one in their bio.",
  async run(q, f) {
    const term = q.name || [q1(q), q.city].filter(Boolean).join(" ");
    const j = await getJSON(f, `https://public.api.bsky.app/xrpc/app.bsky.actor.searchActors?limit=25&q=${encodeURIComponent(term)}`);
    // Search matches any word, so keep only bios that are actually about the field (and the city, first).
    const kws = keywordsFor(q.domain).map((k) => k.toLowerCase());
    const city = (q.city || "").toLowerCase();
    const actors = q.name
      ? j.actors || []
      : (j.actors || [])
          .filter((a) => kws.some((k) => `${a.displayName} ${a.description}`.toLowerCase().includes(k)))
          .sort((a, b) => (city && `${b.displayName} ${b.description}`.toLowerCase().includes(city) ? 1 : 0) - (city && `${a.displayName} ${a.description}`.toLowerCase().includes(city) ? 1 : 0));
    // With a city, people who mention it come first and only a few others fill in.
    const local = city ? actors.filter((a) => `${a.displayName} ${a.description}`.toLowerCase().includes(city)) : actors;
    const picked = q.name || !city ? actors.slice(0, 8) : local.length ? local : actors.slice(0, 3);
    return picked.slice(0, 8).map((a) => ({
      type: "person",
      name: a.displayName || a.handle,
      role: (a.description || "").split("\n")[0].slice(0, 120),
      org: "",
      location: "",
      url: `https://bsky.app/profile/${a.handle}`,
      email: emailsIn(a.description)[0] || null,
      source: "Bluesky",
      sourceUrl: `https://bsky.app/profile/${a.handle}`,
      why: "Posts publicly about " + (q.name ? "their work" : q1(q)),
    }));
  },
};

const orcid = {
  id: "orcid",
  label: "ORCID",
  kind: "people",
  about: "Researchers and academics, with the emails they chose to make public.",
  async run(q, f) {
    const kw = q.name ? `(given-and-family-names:"${q.name}")` : `keyword:"${q1(q)}"`;
    const aff = q.org || (q.city && !q.name ? q.city : "");
    const query = aff ? `${kw} AND affiliation-org-name:"${aff}"` : kw;
    const j = await getJSON(f, `https://pub.orcid.org/v3.0/expanded-search/?rows=8&q=${encodeURIComponent(query)}`);
    return (j["expanded-result"] || []).map((r) => ({
      type: "person",
      name: r["credit-name"] || `${r["given-names"] || ""} ${r["family-names"] || ""}`.trim(),
      role: "Researcher",
      org: (r["institution-name"] || [])[0] || "",
      location: "",
      url: `https://orcid.org/${r["orcid-id"]}`,
      email: (r.email || [])[0] || null,
      source: "ORCID",
      sourceUrl: `https://orcid.org/${r["orcid-id"]}`,
      why: (r["institution-name"] || []).slice(0, 2).join(", ") || "Public research profile",
    }));
  },
};

const openalex = {
  id: "openalex",
  label: "OpenAlex",
  kind: "people",
  about: "Published authors by topic, with their institution and ORCID.",
  async run(q, f) {
    const term = q.name || q1(q);
    const j = await getJSON(f, `https://api.openalex.org/authors?per-page=8&search=${encodeURIComponent(term)}`);
    return (j.results || [])
      .map((a) => {
        const inst = (a.last_known_institutions || [])[0] || {};
        return {
          type: "person",
          name: a.display_name,
          role: (a.topics || []).slice(0, 2).map((t) => t.display_name).join(", "),
          org: inst.display_name || "",
          location: inst.country_code || "",
          url: https(a.orcid) || `https://openalex.org/${String(a.id).split("/").pop()}`,
          email: null,
          source: "OpenAlex",
          sourceUrl: `https://openalex.org/${String(a.id).split("/").pop()}`,
          why: `${a.works_count} published works`,
        };
      });
  },
};


// ---------- More open people sources (no key unless noted) ----------
const words = (q) => (q.name || "").toLowerCase().split(/\s+/).filter(Boolean);
const nameMatches = (q, n = "") => !q.name || words(q).every((w) => String(n).toLowerCase().includes(w));

const mastodon = {
  id: "mastodon",
  label: "Mastodon",
  kind: "people",
  about: "People across the fediverse. Bios are public; emails only if they list one.",
  async run(q, f) {
    const host = process.env.MASTODON_INSTANCE || "mastodon.social";
    const term = q.name || [q1(q), q.city].filter(Boolean).join(" ");
    const j = await getJSON(f, `https://${host}/api/v2/search?type=accounts&limit=12&q=${encodeURIComponent(term)}`);
    const kws = keywordsFor(q.domain).map((k) => k.toLowerCase());
    return (j.accounts || [])
      .map((a) => ({ a, bio: strip(a.note) }))
      .filter(({ a, bio }) => (q.name ? nameMatches(q, a.display_name || a.acct) : kws.some((k) => `${a.display_name} ${bio}`.toLowerCase().includes(k))))
      .slice(0, 8)
      .map(({ a, bio }) => ({
        type: "person",
        name: a.display_name || a.username,
        role: bio.slice(0, 120),
        org: "",
        location: "",
        url: https(a.url),
        site: https((a.fields || []).find((x) => /^https?:/.test(strip(x.value)))?.value ? strip(a.fields.find((x) => /^https?:/.test(strip(x.value))).value) : ""),
        email: emailsIn(bio)[0] || null,
        source: "Mastodon",
        sourceUrl: https(a.url),
        why: `${a.followers_count} followers, posts publicly`,
      }))
      .filter((p) => p.url);
  },
};

const wikidata = {
  id: "wikidata",
  label: "Wikidata and Wikipedia",
  kind: "people",
  about: "Notable people by name, with a one-line description and their Wikipedia page.",
  async run(q, f) {
    if (!q.name) return [];
    const j = await getJSON(f, `https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=en&type=item&limit=6&search=${encodeURIComponent(q.name)}`);
    return (j.search || [])
      .filter((e) => /\b(actor|actress|director|producer|writer|author|poet|composer|musician|singer|rapper|designer|architect|engineer|scientist|researcher|professor|journalist|editor|photographer|entrepreneur|founder|businessperson|politician|artist|curator|chef|athlete)\b/i.test(e.description || ""))
      .map((e) => ({
        type: "person",
        name: e.label,
        role: e.description || "",
        org: "",
        location: "",
        url: `https://en.wikipedia.org/wiki/${encodeURIComponent(String(e.label).replace(/ /g, "_"))}`,
        email: null,
        source: "Wikidata",
        sourceUrl: `https://www.wikidata.org/wiki/${e.id}`,
        why: "Notable person with a public record",
      }));
  },
};

const stackoverflow = {
  id: "stackoverflow",
  label: "Stack Overflow",
  kind: "people",
  about: "Developers by name, with reputation and a public profile link.",
  async run(q, f) {
    if (!q.name) return [];
    const j = await getJSON(f, `https://api.stackexchange.com/2.3/users?pagesize=6&order=desc&sort=reputation&site=stackoverflow&inname=${encodeURIComponent(q.name)}`);
    return (j.items || [])
      .filter((u) => nameMatches(q, u.display_name))
      .map((u) => ({
        type: "person",
        name: strip(u.display_name),
        role: "Developer",
        org: "",
        location: strip(u.location || ""),
        url: https(u.link),
        site: https(u.website_url),
        email: null,
        source: "Stack Overflow",
        sourceUrl: https(u.link),
        why: `${u.reputation} reputation`,
      }))
      .filter((p) => p.url);
  },
};

const devto = {
  id: "devto",
  label: "Dev.to",
  kind: "people",
  about: "Writers and developers who publish on Dev.to, with their site and GitHub when they list them.",
  async run(q, f) {
    if (!q.name && !["tech", "design", "writing", "founder"].includes(q.domain)) return [];
    const url = q.name
      ? `https://dev.to/search/feed_content?per_page=10&search_fields=${encodeURIComponent(q.name)}&class_name=User`
      : `https://dev.to/api/articles?per_page=15&tag=${encodeURIComponent(String(q1(q)).split(/\s+/)[0].toLowerCase())}`;
    const j = await getJSON(f, url);
    const rows = q.name ? j.result || [] : (j.map ? j : []).map((a) => a.user).filter(Boolean);
    const seen = new Set();
    return rows
      .map((u) => ({ name: u.name, username: u.username, site: u.website_url, gh: u.github_username }))
      .filter((u) => u.username && !seen.has(u.username) && seen.add(u.username) && nameMatches(q, u.name))
      .slice(0, 8)
      .map((u) => ({
        type: "person",
        name: u.name || u.username,
        role: "Writes on Dev.to",
        org: "",
        location: "",
        url: `https://dev.to/${u.username}`,
        site: https(u.site),
        email: null,
        source: "Dev.to",
        sourceUrl: `https://dev.to/${u.username}`,
        why: u.gh ? `Also on GitHub as ${u.gh}` : "Publishes articles",
      }));
  },
};

const openlibrary = {
  id: "openlibrary",
  label: "Open Library",
  kind: "people",
  about: "Published authors, with their best-known work.",
  async run(q, f) {
    if (!q.name && q.domain !== "writing") return [];
    const url = q.name
      ? `https://openlibrary.org/search/authors.json?limit=6&q=${encodeURIComponent(q.name)}`
      : `https://openlibrary.org/search.json?limit=12&fields=author_name,author_key,title&q=${encodeURIComponent((q.city || "") + " " + q1(q)).trim()}`;
    const j = await getJSON(f, url);
    const rows = q.name
      ? (j.docs || []).map((d) => ({ name: d.name, key: d.key, top: d.top_work, n: d.work_count }))
      : (j.docs || []).flatMap((d) => (d.author_name || []).slice(0, 1).map((n, k) => ({ name: n, key: (d.author_key || [])[k], top: d.title })));
    const seen = new Set();
    return rows
      .filter((r) => r.name && r.key && !seen.has(r.key) && seen.add(r.key) && nameMatches(q, r.name))
      .slice(0, 8)
      .map((r) => ({
        type: "person",
        name: r.name,
        role: "Author",
        org: "",
        location: "",
        url: `https://openlibrary.org/authors/${r.key}`,
        email: null,
        source: "Open Library",
        sourceUrl: `https://openlibrary.org/authors/${r.key}`,
        why: r.top ? `Known for "${r.top}"${r.n ? `, ${r.n} works` : ""}` : "Published author",
      }));
  },
};

const crossref = {
  id: "crossref",
  label: "Crossref",
  kind: "people",
  about: "Authors of published papers, with their affiliation and ORCID.",
  async run(q, f) {
    if (!q.name && !["tech", "writing", "money"].includes(q.domain)) return [];
    const url = q.name
      ? `https://api.crossref.org/works?rows=6&select=author,title,DOI&query.author=${encodeURIComponent(q.name)}`
      : `https://api.crossref.org/works?rows=8&select=author,title,DOI&sort=issued&order=desc&query=${encodeURIComponent(q1(q))}`;
    const j = await getJSON(f, url);
    const seen = new Set();
    const out = [];
    for (const w of j.message?.items || [])
      for (const a of w.author || []) {
        const name = `${a.given || ""} ${a.family || ""}`.trim();
        if (!name || seen.has(name) || !nameMatches(q, name)) continue;
        seen.add(name);
        const orcid = https(a.ORCID);
        out.push({
          type: "person",
          name,
          role: "Author",
          org: (a.affiliation || [])[0]?.name || "",
          location: "",
          url: orcid || `https://doi.org/${w.DOI}`,
          email: null,
          source: "Crossref",
          sourceUrl: `https://doi.org/${w.DOI}`,
          why: `Co-author of "${String((w.title || [""])[0]).slice(0, 70)}"`,
        });
      }
    return out.slice(0, 8);
  },
};

const musicbrainz = {
  id: "musicbrainz",
  label: "MusicBrainz",
  kind: "people",
  about: "Musicians and bands by name or by city, with genre tags.",
  async run(q, f) {
    if (!q.name && q.domain !== "music") return [];
    const qs = q.name ? `artist:"${q.name}"` : q.city ? `area:"${q.city}"` : `tag:${q1(q)}`;
    const j = await getJSON(f, `https://musicbrainz.org/ws/2/artist/?fmt=json&limit=10&query=${encodeURIComponent(qs)}`);
    return (j.artists || [])
      .filter((a) => nameMatches(q, a.name))
      .slice(0, 8)
      .map((a) => ({
        type: "person",
        name: a.name,
        role: [a.type, a.disambiguation].filter(Boolean).join(", "),
        org: "",
        location: a.area?.name || "",
        url: `https://musicbrainz.org/artist/${a.id}`,
        email: null,
        source: "MusicBrainz",
        sourceUrl: `https://musicbrainz.org/artist/${a.id}`,
        why: (a.tags || []).slice(0, 3).map((t) => t.name).join(", ") || "Listed artist",
      }));
  },
};

const tmdbPeople = {
  id: "tmdb_people",
  label: "TMDB (film people)",
  kind: "people",
  key: "TMDB_KEY",
  about: "Directors, crew and actors by name, with what they're known for.",
  async run(q, f) {
    if (!q.name) return [];
    const j = await getJSON(f, `https://api.themoviedb.org/3/search/person?query=${encodeURIComponent(q.name)}&api_key=${encodeURIComponent(process.env.TMDB_KEY)}`);
    return (j.results || [])
      .slice(0, 6)
      .map((r) => ({
        type: "person",
        name: r.name,
        role: r.known_for_department || "",
        org: "",
        location: "",
        url: `https://www.themoviedb.org/person/${r.id}`,
        email: null,
        source: "TMDB",
        sourceUrl: `https://www.themoviedb.org/person/${r.id}`,
        why: (r.known_for || []).map((k) => k.title || k.name).filter(Boolean).slice(0, 3).join(", ") || "Credited on TMDB",
      }));
  },
};

// Hacker News monthly threads: "Who is hiring" (people hiring, with emails) and "Who wants to be hired".
async function hnThread(f, title) {
  const j = await getJSON(f, `https://hn.algolia.com/api/v1/search_by_date?tags=story,author_whoishiring&hitsPerPage=6&query=${encodeURIComponent(title)}`);
  return (j.hits || []).find((h) => h.title?.toLowerCase().includes(title.toLowerCase()));
}
async function hnComments(f, storyId, term) {
  const j = await getJSON(f, `https://hn.algolia.com/api/v1/search?tags=comment,story_${storyId}&hitsPerPage=20&query=${encodeURIComponent(term)}`);
  return j.hits || [];
}
const hnPeople = {
  id: "hn_hired",
  label: "Hacker News: Who wants to be hired",
  kind: "people",
  about: "Monthly thread where people post their skills and contact email.",
  async run(q, f) {
    if (!q.name && !["tech", "design", "writing", "job", "founder", "money"].includes(q.domain)) return [];
    const story = await hnThread(f, "Who wants to be hired");
    if (!story) return [];
    const kws = keywordsFor(q.domain).map((k) => k.toLowerCase());
    const hits = (await hnComments(f, story.objectID, q.name || q1(q))).filter((c) =>
      q.name ? c.author.toLowerCase().includes(q.name.toLowerCase().split(" ")[0]) || strip(c.comment_text).toLowerCase().includes(q.name.toLowerCase()) : kws.some((k) => new RegExp(`\\b${k.toLowerCase()}\\b`).test(strip(c.comment_text).toLowerCase())),
    );
    const city = (q.city || "").toLowerCase();
    hits.sort((a, b) => (city && strip(b.comment_text).toLowerCase().includes(city) ? 1 : 0) - (city && strip(a.comment_text).toLowerCase().includes(city) ? 1 : 0));
    return hits.slice(0, 10).map((c) => {
      const text = strip(c.comment_text);
      const loc = /location:\s*([^\n]+)/i.exec(text)?.[1]?.trim() || "";
      return {
        type: "person",
        name: c.author,
        role: (/technologies:\s*([^\n]+)/i.exec(text)?.[1] || text.split("\n")[0]).slice(0, 120),
        org: "",
        location: loc.slice(0, 60),
        url: `https://news.ycombinator.com/item?id=${c.objectID}`,
        email: emailsIn(text)[0] || null,
        source: "Hacker News",
        sourceUrl: `https://news.ycombinator.com/item?id=${c.objectID}`,
        why: "Looking for work or collaborators this month",
      };
    });
  },
};

// Keyed: YouTube creators by topic and city.
const youtube = {
  id: "youtube",
  label: "YouTube",
  kind: "people",
  key: "YOUTUBE_KEY",
  about: "Creators in your field. Business emails sit behind YouTube's captcha, so Clover links the About page.",
  async run(q, f) {
    const term = q.name || [q1(q), q.city].filter(Boolean).join(" ");
    const j = await getJSON(f, `https://www.googleapis.com/youtube/v3/search?part=snippet&type=channel&maxResults=8&q=${encodeURIComponent(term)}&key=${process.env.YOUTUBE_KEY}`);
    return (j.items || []).map((it) => ({
      type: "person",
      name: it.snippet.channelTitle,
      role: it.snippet.description.slice(0, 120),
      org: "",
      location: "",
      url: `https://www.youtube.com/channel/${it.snippet.channelId}/about`,
      email: emailsIn(it.snippet.description)[0] || null,
      source: "YouTube",
      sourceUrl: `https://www.youtube.com/channel/${it.snippet.channelId}`,
      why: "Makes videos about " + (q.name ? "their work" : q1(q)),
    }));
  },
};

// Keyed: Hunter finds the work email for a named person at a known company domain.
export async function hunterFind({ name, domain }, f = fetch) {
  const key = process.env.HUNTER_KEY;
  if (!key || !name || !domain) return null;
  const [first, ...rest] = name.trim().split(/\s+/);
  const u = new URL("https://api.hunter.io/v2/email-finder");
  u.search = new URLSearchParams({ domain, first_name: first, last_name: rest.join(" "), api_key: key });
  const j = await getJSON(f, u.href).catch(() => null);
  const d = j?.data;
  if (!d?.email || (d.score ?? 0) < 70) return null;
  const src = (d.sources || []).find((s) => https(s.uri));
  return { email: d.email, score: d.score, position: d.position, sourceUrl: src?.uri || `https://hunter.io/search/${domain}` };
}

// ---------- Events and online opportunities ----------
const devpost = {
  id: "devpost",
  label: "Devpost hackathons",
  kind: "online",
  about: "Upcoming hackathons and challenges, online and in person, many with prizes.",
  async run(q, f) {
    const j = await getJSON(f, `https://devpost.com/api/hackathons?status[]=upcoming&status[]=open&search=${encodeURIComponent(q1(q))}`);
    const kws = keywordsFor(q.domain).map((k) => k.toLowerCase());
    const onTopic = (h) => kws.some((k) => `${h.title} ${(h.themes || []).map((t) => t.name).join(" ")} ${h.organization_name || ""}`.toLowerCase().includes(k));
    return (j.hackathons || []).filter(onTopic).slice(0, 10).map((h) => ({
      type: "online",
      title: h.title,
      url: h.url,
      place: h.displayed_location?.location || "Online",
      org: h.organization_name || "",
      when: h.submission_period_dates || "",
      price: strip(h.prize_amount || ""),
      sourceName: "Devpost",
      domains: [q.domain],
    }));
  },
};

const hnJobs = {
  id: "hn_hiring",
  label: "Hacker News: Who is hiring",
  kind: "online",
  about: "Founders and teams hiring this month, usually with a direct email.",
  async run(q, f) {
    if (!["tech", "founder", "job", "design", "writing"].includes(q.domain)) return [];
    const story = await hnThread(f, "Who is hiring");
    if (!story) return [];
    return (await hnComments(f, story.objectID, q.city ? `${q.city} | ${q1(q)}` : q1(q))).slice(0, 10).map((c) => {
      const text = strip(c.comment_text);
      return {
        type: "job",
        title: text.split("\n")[0].slice(0, 120),
        url: `https://news.ycombinator.com/item?id=${c.objectID}`,
        org: text.split("|")[0].trim().slice(0, 60),
        email: emailsIn(text)[0] || null,
        sourceName: "Hacker News",
        domains: [q.domain],
      };
    });
  },
};

const seatgeek = {
  id: "seatgeek",
  label: "SeatGeek",
  kind: "events",
  key: "SEATGEEK_CLIENT_ID",
  about: "Concerts, comedy, theatre and sports near you, with tickets.",
  async run(q, f) {
    if (!q.city) return [];
    const j = await getJSON(f, `https://api.seatgeek.com/2/events?per_page=15&venue.city=${encodeURIComponent(q.city)}&q=${encodeURIComponent(q1(q))}&client_id=${process.env.SEATGEEK_CLIENT_ID}`);
    return (j.events || []).map((e) => ({
      type: "event",
      title: e.title,
      url: e.url,
      date: e.datetime_local,
      place: [e.venue?.name, e.venue?.address, e.venue?.city].filter(Boolean).join(", "),
      ticketUrl: e.url,
      priceText: e.stats?.lowest_price ? `From $${e.stats.lowest_price}` : null,
      sourceName: "SeatGeek",
      domains: [q.domain],
    }));
  },
};

const predicthq = {
  id: "predicthq",
  label: "PredictHQ",
  kind: "events",
  key: "PREDICTHQ_TOKEN",
  about: "Conferences, expos, festivals and community events, including small local ones.",
  async run(q, f) {
    if (!q.city) return [];
    const j = await getJSON(f, `https://api.predicthq.com/v1/events/?limit=15&sort=start&active.gte=${new Date().toISOString().slice(0, 10)}&category=conferences,expos,festivals,community,performing-arts&q=${encodeURIComponent(`${q1(q)} ${q.city}`)}`, {
      headers: { ...UA, Authorization: `Bearer ${process.env.PREDICTHQ_TOKEN}` },
    });
    return (j.results || []).map((e) => ({
      type: "event",
      title: e.title,
      url: `https://www.google.com/search?q=${encodeURIComponent(e.title + " " + q.city)}`,
      date: e.start,
      place: e.entities?.find((x) => x.type === "venue")?.formatted_address || q.city,
      sourceName: "PredictHQ",
      domains: [q.domain],
    }));
  },
};


// ---------- Places: OpenStreetMap, the open map database ----------
// Studios, venues, galleries, coworking spaces and more near the user, with whatever contact details
// the place has published on the map (website, email, phone, address).
const OSM_TAGS = {
  film: ['nwr["amenity"~"^(cinema|arts_centre|theatre)$"]', 'nwr["studio"~"^(film|video|television)$"]', 'nwr["craft"="photographer"]'],
  music: ['nwr["amenity"~"^(music_venue|arts_centre|music_school)$"]', 'nwr["studio"~"^(audio|recording)$"]', 'nwr["shop"="musical_instrument"]'],
  writing: ['nwr["shop"="books"]', 'nwr["amenity"="library"]', 'nwr["office"="publisher"]'],
  design: ['nwr["tourism"="gallery"]', 'nwr["shop"="art"]', 'nwr["amenity"="arts_centre"]', 'nwr["office"~"^(architect|graphic_design)$"]'],
  founder: ['nwr["amenity"="coworking_space"]', 'nwr["office"="coworking"]', 'nwr["office"="venture_capital"]'],
  tech: ['nwr["leisure"="hackerspace"]', 'nwr["amenity"="coworking_space"]', 'nwr["office"="it"]'],
  job: ['nwr["office"="employment_agency"]', 'nwr["amenity"="coworking_space"]', 'nwr["amenity"="library"]'],
  money: ['nwr["amenity"="coworking_space"]', 'nwr["office"~"^(financial_advisor|accountant)$"]'],
  health: ['nwr["leisure"~"^(fitness_centre|sports_centre)$"]', 'nwr["sport"="climbing"]'],
  friends: ['nwr["amenity"~"^(community_centre|social_centre)$"]', 'nwr["leisure"="hackerspace"]', 'nwr["amenity"="library"]'],
  love: ['nwr["amenity"~"^(community_centre|arts_centre)$"]', 'nwr["leisure"="dance"]'],
  city: ['nwr["amenity"~"^(community_centre|townhall)$"]', 'nwr["amenity"="library"]'],
  general: ['nwr["amenity"~"^(community_centre|library|arts_centre)$"]', 'nwr["amenity"="coworking_space"]'],
};
const geoCache = new Map();
async function geocode(f, city) {
  if (geoCache.has(city)) return geoCache.get(city);
  const j = await getJSON(f, `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(city)}`);
  const g = j[0] ? { lat: +j[0].lat, lon: +j[0].lon } : null;
  geoCache.set(city, g);
  return g;
}
const osm = {
  id: "osm",
  label: "OpenStreetMap places",
  kind: "places",
  about: "Studios, venues, galleries, coworking spaces and more near you, with the website, email and phone they publish.",
  async run(q, f) {
    if (!q.city) return [];
    const g = await geocode(f, q.city);
    if (!g) return [];
    const tags = OSM_TAGS[q.domain] || OSM_TAGS.general;
    const query = `[out:json][timeout:20];(${tags.map((t) => `${t}(around:${Math.round((q.radius || 7.5) * 1609)},${g.lat},${g.lon});`).join("")});out center tags 60;`;
    // The main Overpass server is often busy; fall back to public mirrors.
    let j = null;
    let last;
    for (const ep of (process.env.OVERPASS_URLS || "https://overpass-api.de/api/interpreter,https://overpass.kumi.systems/api/interpreter,https://overpass.private.coffee/api/interpreter").split(",")) {
      try {
        j = await getJSON(f, ep, {
          method: "POST",
          headers: { ...UA, "Content-Type": "application/x-www-form-urlencoded" },
          body: "data=" + encodeURIComponent(query),
          signal: T(25000),
        });
        break;
      } catch (e) {
        last = e;
      }
    }
    if (!j) throw last;
    return (j.elements || [])
      .filter((e) => e.tags?.name)
      .map((e) => {
        const t = e.tags;
        const site = https(t.website || t["contact:website"]) || (t.website && /^[\w.-]+\.[a-z]{2,}/i.test(t.website) ? `https://${t.website}` : null);
        const addr = [[t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" "), t["addr:city"]].filter(Boolean).join(", ");
        const kind = t.amenity || t.studio || t.tourism || t.shop || t.office || t.leisure || t.craft || t.sport || "";
        return {
          type: "place",
          name: t.name,
          role: kind.replace(/_/g, " "),
          org: "",
          location: addr,
          address: addr,
          url: site || `https://www.openstreetmap.org/${e.type}/${e.id}`,
          site,
          email: t.email || t["contact:email"] || null,
          phone: t.phone || t["contact:phone"] || null,
          hours: t.opening_hours || null,
          lat: e.lat ?? e.center?.lat,
          lon: e.lon ?? e.center?.lon,
          source: "OpenStreetMap",
          sourceUrl: `https://www.openstreetmap.org/${e.type}/${e.id}`,
          why: [t.email || t["contact:email"] ? "Lists an email" : "", site ? "Has a website" : "", t.phone ? "Lists a phone" : ""].filter(Boolean).join(" · ") || "On the map",
        };
      })
      // Places with a way to get in touch first.
      .sort((a, b) => (b.email ? 2 : 0) + (b.site ? 1 : 0) - ((a.email ? 2 : 0) + (a.site ? 1 : 0)))
      .slice(0, 24);
  },
};


// ---------- More channels from the luckmaxxing playbook ----------
const today10 = () => new Date().toISOString().slice(0, 10);
const apify = {
  id: "apify",
  label: "Eventbrite, Meetup and Luma (via Apify)",
  kind: "events",
  key: "APIFY_TOKEN",
  about: "The three big event sites have no free public search. An Apify scraper reads their public listings for your city.",
  async run(q, f) {
    if (!q.city) return [];
    const actor = (process.env.APIFY_EVENTS_ACTOR || "trendcraft~events-scraper").replace("/", "~");
    const items = await getJSON(f, `https://api.apify.com/v2/acts/${encodeURIComponent(actor)}/run-sync-get-dataset-items?token=${encodeURIComponent(process.env.APIFY_TOKEN)}&timeout=120&maxItems=30`, {
      method: "POST",
      headers: { ...UA, "Content-Type": "application/json" },
      body: JSON.stringify({ location: q.city, city: q.city, keyword: q1(q), query: q1(q), sources: ["eventbrite", "luma", "meetup"], platforms: ["eventbrite", "luma", "meetup"], maxResultsPerSource: 30, maxItems: 30 }),
      signal: T(130000),
    });
    return (items || []).map((e) => ({
      type: "event",
      title: e.title || e.name,
      url: https(e.url || e.link || e.eventUrl),
      date: e.startDate || e.start || e.date || e.startTime || null,
      place: e.venue?.name || e.venueName || e.location?.name || e.address || q.city,
      priceText: e.isFree || e.free ? "Free" : e.price ? String(e.price) : null,
      sourceName: e.source || e.platform || "Apify",
      domains: [q.domain],
    }));
  },
};
// Public Facebook events (Apify's own actor). Uses the same APIFY_TOKEN.
const apifyFacebook = {
  id: "apify_facebook",
  label: "Facebook events (via Apify)",
  kind: "events",
  key: "APIFY_TOKEN",
  about: "Public Facebook events for your field and city, with date, venue, host and ticket link.",
  async run(q, f) {
    if (!q.city || process.env.APIFY_FACEBOOK === "off") return [];
    const items = await getJSON(f, `https://api.apify.com/v2/acts/apify~facebook-events-scraper/run-sync-get-dataset-items?token=${encodeURIComponent(process.env.APIFY_TOKEN)}&timeout=120`, {
      method: "POST",
      headers: { ...UA, "Content-Type": "application/json" },
      body: JSON.stringify({ searchQueries: [`${q1(q)} ${q.city}`], maxEvents: 20 }),
      signal: T(130000),
    });
    return (items || [])
      .filter((e) => !e.isPast && !e.isCanceled && e.utcStartDate)
      .map((e) => ({
        type: "event",
        title: e.name,
        url: https(e.url),
        date: e.utcStartDate,
        place: e.isOnline ? "Online" : [e.location?.name, e.location?.streetAddress, e.location?.city].filter(Boolean).join(", ") || q.city,
        ticketUrl: https(e.ticketsInfo?.buyUrl) || null,
        priceText: e.paidContent ? "Paid" : null,
        sourceName: "Facebook",
        domains: [q.domain],
      }));
  },
};
const legistar = {
  id: "legistar",
  label: "City council and civic boards (Legistar)",
  kind: "events",
  key: "LEGISTAR_CLIENT",
  about: "Public city meetings. Developers, architects, organisers and local journalists are all in that room.",
  async run(q, f) {
    const c = encodeURIComponent(process.env.LEGISTAR_CLIENT);
    const j = await getJSON(f, `https://webapi.legistar.com/v1/${c}/events?$filter=EventDate+ge+datetime'${today10()}'&$orderby=EventDate&$top=10`);
    return (j || []).map((e) => ({
      type: "event",
      title: `${e.EventBodyName} meeting`,
      url: https(e.EventInSiteURL) || `https://${process.env.LEGISTAR_CLIENT}.legistar.com/Calendar.aspx`,
      date: e.EventDate,
      place: e.EventLocation || q.city,
      priceText: "Free",
      sourceName: "Legistar",
      domains: ["explore"],
    }));
  },
};
const places = {
  id: "places",
  label: "Google Places",
  kind: "places",
  key: "GOOGLE_PLACES_KEY",
  about: "Studios, rental houses, run clubs and cafés near where your field works, with website and phone.",
  async run(q, f) {
    if (!q.city) return [];
    const queries = [`${q1(q)} studio`, keywordsFor(q.domain)[1] || "coworking", "run club"];
    const out = [];
    for (const text of queries) {
      const j = await getJSON(f, "https://places.googleapis.com/v1/places:searchText", {
        method: "POST",
        headers: { ...UA, "Content-Type": "application/json", "X-Goog-Api-Key": process.env.GOOGLE_PLACES_KEY, "X-Goog-FieldMask": "places.displayName,places.formattedAddress,places.googleMapsUri,places.websiteUri,places.nationalPhoneNumber,places.primaryTypeDisplayName" },
        body: JSON.stringify({ textQuery: `${text} in ${q.city}`, pageSize: 5 }),
      });
      for (const p of j.places || [])
        out.push({ type: "place", name: p.displayName?.text, role: p.primaryTypeDisplayName?.text || text, org: "", location: p.formattedAddress, address: p.formattedAddress, url: https(p.websiteUri) || p.googleMapsUri, site: https(p.websiteUri), email: null, phone: p.nationalPhoneNumber || null, source: "Google Places", sourceUrl: p.googleMapsUri });
    }
    return out;
  },
};
const vimeo = {
  id: "vimeo",
  label: "Vimeo",
  kind: "people",
  key: "VIMEO_TOKEN",
  about: "Directors, cinematographers and editors who just posted a short or a reel.",
  async run(q, f) {
    const j = await getJSON(f, `https://api.vimeo.com/videos?sort=date&per_page=12&query=${encodeURIComponent([q.name || q1(q), q.name ? "" : q.city].filter(Boolean).join(" "))}`, { headers: { ...UA, Authorization: `Bearer ${process.env.VIMEO_TOKEN}` } });
    return (j.data || []).map((v) => ({
      type: "person",
      name: v.user?.name,
      role: `Posted “${v.name}”`,
      org: "",
      location: v.user?.location || "",
      url: https(v.user?.link),
      email: null,
      source: "Vimeo",
      sourceUrl: https(v.link),
      why: `New work on Vimeo · ${String(v.created_time || "").slice(0, 10)}`,
    }));
  },
};
const apollo = {
  id: "apollo",
  label: "Apollo",
  kind: "people",
  key: "APOLLO_KEY",
  about: "People by role and city from a licensed contact database, with work emails.",
  async run(q, f) {
    const j = await getJSON(f, "https://api.apollo.io/api/v1/mixed_people/search", {
      method: "POST",
      headers: { ...UA, "Content-Type": "application/json", "X-Api-Key": process.env.APOLLO_KEY },
      body: JSON.stringify({ q_keywords: q.name || q1(q), person_locations: q.city ? [q.city] : [], per_page: 8 }),
    });
    return (j.people || []).map((p) => ({ type: "person", name: p.name, role: p.title || "", org: p.organization?.name || "", location: [p.city, p.state].filter(Boolean).join(", "), url: https(p.linkedin_url) || https(p.organization?.website_url), email: p.email || null, source: "Apollo", sourceUrl: https(p.linkedin_url) || https(p.organization?.website_url), why: "Licensed contact data" }));
  },
};
const pdl = {
  id: "pdl",
  label: "People Data Labs",
  kind: "people",
  key: "PDL_KEY",
  about: "People by job, industry and city. Licensed for use inside apps.",
  async run(q, f) {
    const kw = String(q.name || q1(q)).replace(/'/g, "");
    const city = String(q.city || "").split(",")[0].replace(/'/g, "").toLowerCase();
    const sql = q.name ? `SELECT * FROM person WHERE full_name='${kw.toLowerCase()}'` : `SELECT * FROM person WHERE job_title LIKE '%${kw.toLowerCase()}%'${city ? ` AND location_locality='${city}'` : ""}`;
    const j = await getJSON(f, `https://api.peopledatalabs.com/v5/person/search?size=8&sql=${encodeURIComponent(sql)}`, { headers: { ...UA, "X-Api-Key": process.env.PDL_KEY } });
    return (j.data || []).map((p) => {
      const li = p.linkedin_url ? `https://${String(p.linkedin_url).replace(/^https?:\/\//, "")}` : null;
      return { type: "person", name: p.full_name, role: p.job_title || "", org: p.job_company_name || "", location: p.location_name || "", url: li, email: p.work_email || null, source: "People Data Labs", sourceUrl: li, why: "Licensed contact data" };
    });
  },
};
const arxiv = {
  id: "arxiv",
  label: "arXiv",
  kind: "people",
  about: "Researchers whose paper came out this week. Nobody emails on day one, so you will be the first.",
  async run(q, f) {
    const r = await f(`https://export.arxiv.org/api/query?sortBy=submittedDate&max_results=8&search_query=${encodeURIComponent(`all:${q.name || q1(q)}`)}`, { headers: UA, signal: T() });
    if (!r.ok) throw Error(`arxiv ${r.status}`);
    const xml = await r.text();
    return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => {
      const pick = (t) => (e.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)) || [])[1]?.replace(/\s+/g, " ").trim() || "";
      const link = (e.match(/<id>(https?:\/\/arxiv\.org\/abs\/[^<]+)<\/id>/) || [])[1]?.replace("http:", "https:");
      return { type: "person", name: pick("name"), role: `Author of “${pick("title")}”`, org: "", location: "", url: link, email: null, source: "arXiv", sourceUrl: link, why: `Published ${pick("published").slice(0, 10)}` };
    });
  },
};
const reddit = {
  id: "reddit",
  label: "Reddit",
  kind: "online",
  about: "New posts in your city's subreddit: people asking for collaborators, crews and coffee.",
  async run(q, f) {
    if (!q.city) return [];
    const sub = (process.env.REDDIT_SUB || q.city.split(",")[0]).replace(/\s+/g, "");
    const j = await getJSON(f, `https://www.reddit.com/r/${encodeURIComponent(sub)}/search.json?restrict_sr=1&sort=new&limit=10&q=${encodeURIComponent(q1(q))}`);
    return (j.data?.children || []).map(({ data: p }) => ({ type: "online", title: p.title, url: `https://www.reddit.com${p.permalink}`, place: `r/${p.subreddit}`, org: "", when: new Date(p.created_utc * 1000).toISOString().slice(0, 10), sourceName: "Reddit", domains: [q.domain] }));
  },
};
const tavily = {
  id: "tavily",
  label: "Tavily web search",
  kind: "online",
  key: "TAVILY_KEY",
  about: "Niche conferences, Discord directories, open calls and public contact pages that no feed lists.",
  async run(q, f) {
    const j = await getJSON(f, "https://api.tavily.com/search", {
      method: "POST",
      headers: { ...UA, "Content-Type": "application/json", Authorization: `Bearer ${process.env.TAVILY_KEY}` },
      body: JSON.stringify({ query: `${q1(q)} open call OR meetup OR workshop ${q.city || ""} upcoming`, max_results: 8 }),
    });
    return (j.results || []).map((x) => ({ type: "online", title: x.title, url: https(x.url), place: new URL(x.url).hostname, org: "", when: "", sourceName: "Tavily", domains: [q.domain] }));
  },
};

export const CHANNELS = [osm, places, github, bluesky, mastodon, orcid, openalex, crossref, arxiv, wikidata, stackoverflow, devto, openlibrary, musicbrainz, tmdbPeople, vimeo, hnPeople, youtube, apollo, pdl, devpost, hnJobs, reddit, tavily, seatgeek, predicthq, apify, apifyFacebook, legistar];

// Channels covered elsewhere, listed so the app can show the full picture.
export const OTHER_CHANNELS = [
  { id: "claude", label: "Web search (Claude)", kind: "all", key: "ANTHROPIC_API_KEY", about: "Finds named people, venues and tickets on any public page, then re-opens each page to check it." },
  { id: "gemini", label: "Gemini with Google Search", kind: "all", key: "GEMINI_API_KEY", about: "Clover's brain and quest scout on Gemini. Reads flyers and screenshots. Every page it cites is re-opened and checked." },
  { id: "ticketmaster", label: "Ticketmaster", kind: "events", key: "TICKETMASTER_KEY", about: "Concerts and shows with venue, time and price." },
  { id: "ical", label: "Library, museum, university and venue calendars", kind: "events", about: "Any public iCal feed: LibCal, Localist, WordPress event calendars, Google Calendar, Meetup groups and Luma calendars." },
  { id: "grants", label: "Grants.gov", kind: "online", about: "Federal grants and fellowships, including arts and humanities." },
  { id: "remotive", label: "Remotive", kind: "online", about: "Remote jobs in tech, design, writing and marketing." },
  { id: "tmdb", label: "TMDB (films)", kind: "online", key: "TMDB_KEY", about: "Films, for opportunities. Film people are a separate channel." },
  { id: "hunter", label: "Hunter", kind: "people", key: "HUNTER_KEY", about: "Work email for a named person at a company, plus mailbox verification." },
  { id: "linkedin_csv", label: "LinkedIn connections (CSV export)", kind: "people", about: "Your own connections, imported from LinkedIn's data export. LinkedIn offers no API for connections." },
  { id: "linkedin_signin", label: "Sign in with LinkedIn", kind: "people", key: "LINKEDIN_CLIENT_ID", about: "Fills your name, headline, photo and email. LinkedIn's open API covers only your own profile." },
  { id: "addressbook", label: "Your phone's address book", kind: "people", about: "Pick contacts straight from your phone in the iPhone app or Chrome on Android. Stays on the device." },
  { id: "contacts", label: "Google, iCloud and Outlook contacts", kind: "people", about: "CSV or vCard export, for computers." },
  { id: "gmail", label: "Gmail (send and track replies)", kind: "people", key: "GOOGLE_CLIENT_ID", about: "Sends Clover's drafts from your own address after you press send, and spots replies." },
];

export function channelStatus() {
  return [...CHANNELS, ...OTHER_CHANNELS].map((c) => ({
    id: c.id,
    label: c.label,
    kind: c.kind,
    about: c.about,
    needs: c.key || null,
    on: !c.key || Boolean(process.env[c.key]),
  }));
}

const cache = new Map();
// kind: "people" | "places" | "events" | "online". Returns {items, report:[{id,label,count,error?,off?}]}
export async function search(kind, q, f = fetch, emailOpts) {
  const list = CHANNELS.filter((c) => c.kind === kind);
  const report = [];
  const results = await Promise.all(
    list.map(async (c) => {
      if (c.key && !process.env[c.key]) {
        report.push({ id: c.id, label: c.label, off: true, needs: c.key });
        return [];
      }
      const ck = `${c.id}:${JSON.stringify(q)}`;
      const hit = cache.get(ck);
      if (hit && Date.now() - hit.at < 6 * 3600e3) {
        report.push({ id: c.id, label: c.label, count: hit.v.length });
        return hit.v;
      }
      try {
        const v = (await c.run(q, f)).filter((x) => https(x.url));
        cache.set(ck, { at: Date.now(), v });
        report.push({ id: c.id, label: c.label, count: v.length });
        return v;
      } catch (e) {
        report.push({ id: c.id, label: c.label, error: String(e.message || e).slice(0, 80) });
        return [];
      }
    }),
  );
  const items = results.flat();
  await checkEmails(items, "email", emailOpts);
  return { items, report };
}

// "Look up someone I met": name plus anything the user remembers (company, where they met, city).
export async function lookupPerson({ name, org = "", where = "", city = "", domain = "general" }, f = fetch, emailOpts) {
  const q = { name: String(name).slice(0, 80), org: String(org).slice(0, 80), city: String(city).slice(0, 60), domain };
  const { items, report } = await search("people", q, f, emailOpts);
  const words = q.name.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  const ctx = `${org} ${where} ${city}`.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3);
  const scored = items
    .map((p) => {
      const hay = `${p.name} ${p.role} ${p.org} ${p.location}`.toLowerCase();
      const nameHit = words.every((w) => hay.includes(w));
      const ctxHit = ctx.filter((w) => hay.includes(w)).length;
      return { ...p, match: nameHit ? (ctxHit ? "strong" : "name") : "weak", score: (nameHit ? 10 : 0) + ctxHit * 3 + (p.email ? 1 : 0) };
    })
    .filter((p) => p.match !== "weak")
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
  // A company website lets Hunter suggest the work email.
  const orgDomain = /^[\w-]+(\.[\w-]+)+$/.test(org.trim()) ? org.trim().toLowerCase() : null;
  const found = orgDomain ? await hunterFind({ name: q.name, domain: orgDomain }, f) : null;
  if (found) {
    const card = { type: "person", name: q.name, role: found.position || "", org, location: city, url: found.sourceUrl, email: found.email, source: "Hunter", sourceUrl: found.sourceUrl, why: `Work email, confidence ${found.score}%`, match: "strong", score: 20 };
    await checkEmails([card], "email", emailOpts);
    scored.unshift(card);
  }
  return { items: scored, report };
}
