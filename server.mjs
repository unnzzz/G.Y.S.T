import { search, lookupPerson, channelStatus } from "./server/channels.mjs";
import { eventFeed } from "./feeds.mjs";
import { placeContacts } from "./server/placecontacts.mjs";
import { contactsFor } from "./server/contacts.mjs";
import { imageSearch } from "./server/images.mjs";
import { cloverReply, breakdown, splitGoals, scout, aiEnabled, aiName, readFlyer, ecosystem, research, discoverCalendars, followUps, dailyQuestion, meditation, aboutYou, relevantItems, selfTest, aiHealth, manifestations } from "./server/clover.mjs";
import { pageText } from "./server/verify.mjs";
import { ticketmaster, grants, jobsFor, campusFor, tmdbSearch, keywordsFor } from "./server/sources.mjs";
import { icalFeed, configuredFeeds, safeUrl } from "./server/ical.mjs";
// Single-instance beta server. Keep its private data directory outside dist.
import http from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
const root = resolve("dist"),
  storage = resolve(process.env.GYST_DATA || ".data");
if (storage === root || storage.startsWith(root + sep))
  throw Error("Private storage must be outside dist");
await mkdir(storage, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(storage + "/gyst.sqlite");
db.exec(
  "CREATE TABLE IF NOT EXISTS directory(token TEXT PRIMARY KEY, id TEXT UNIQUE, offer TEXT, need TEXT, link TEXT, expires TEXT);CREATE TABLE IF NOT EXISTS responses(a TEXT REFERENCES directory(id) ON DELETE CASCADE,b TEXT REFERENCES directory(id) ON DELETE CASCADE,ans TEXT, PRIMARY KEY(a,b));",
);
const purge = () =>
  db
    .prepare("DELETE FROM directory WHERE expires<=?")
    .run(new Date().toISOString());
const allowed = new Set([
  "Directing",
  "Cinematography",
  "Editing",
  "Writing",
  "Sound",
  "Design",
  "Engineering",
  "Marketing",
  "Mentoring",
  "Photography",
  "Music",
  "Research",
]);
const find = (token) =>
  db.prepare("SELECT * FROM directory WHERE token=?").get(token);
function match(body) {
  purge();
  const { token, action, id, offer, need, link } = body;
  if (typeof token !== "string" || !/^[a-f0-9-]{72}$/.test(token))
    throw Error("invalid");
  const hash = createHash("sha256").update(token).digest("hex");
  if (action === "leave") {
    db.prepare("DELETE FROM directory WHERE token=?").run(hash);
    return { ok: true };
  }
  if (action === "join") {
    if (
      !allowed.has(offer) ||
      !allowed.has(need) ||
      typeof link !== "string" ||
      link.length > 512 ||
      new URL(link).protocol !== "https:"
    )
      throw Error("invalid");
    db.prepare("INSERT INTO directory VALUES (?,?,?,?,?,?)").run(
      hash,
      randomUUID(),
      offer,
      need,
      link,
      new Date(Date.now() + 30 * 86400000).toISOString(),
    );
  }
  const p = find(hash);
  if (!p) return {};
  if (action === "yes" || action === "no") {
    const user = db
      .prepare(
        "SELECT id FROM directory WHERE id=? AND offer=? AND need=? AND id!=?",
      )
      .get(id, p.need, p.offer, p.id);
    if (!user) throw Error("invalid");
    db.prepare("INSERT OR REPLACE INTO responses VALUES (?,?,?)").run(
      p.id,
      id,
      action,
    );
  }
  const matches = db
    .prepare(
      `SELECT d.id,d.offer,d.need, mine.ans='yes' AS yes, CASE WHEN mine.ans='yes' AND theirs.ans='yes' THEN d.link END AS link
 FROM directory d LEFT JOIN responses mine ON mine.a=? AND mine.b=d.id LEFT JOIN responses theirs ON theirs.a=d.id AND theirs.b=?
 WHERE d.offer=? AND d.need=? AND d.id!=? AND coalesce(mine.ans,'')!='no' AND coalesce(theirs.ans,'')!='no' ORDER BY yes DESC LIMIT 20`,
    )
    .all(p.id, p.id, p.need, p.offer, p.id);
  return {
    profile: { offer: p.offer, need: p.need, expires: p.expires },
    matches,
  };
}
db.exec(
  "CREATE TABLE IF NOT EXISTS feed (id INTEGER PRIMARY KEY, retrieved INTEGER, items TEXT)",
);
const events = eventFeed(db);
const cache = db.prepare("SELECT * FROM feed WHERE id=1").get();
let jobs =
  cache && Date.now() - cache.retrieved < 24 * 3600000
    ? JSON.parse(cache.items)
    : [];
let received = cache?.retrieved || 0;
async function refresh() {
  purge();
  try {
    const r = await fetch("https://remotive.com/api/remote-jobs", {
      signal: AbortSignal.timeout(16000),
    });
    if (!r.ok) return;
    const result = await r.json();
    jobs = result.jobs
      .filter(
        (j) =>
          /^https:\/\/remotive\.com\//.test(j.url) &&
          Date.parse(j.publication_date) <= Date.now(),
      )
      .map(({ title, url, company_name, publication_date, category }) => ({
        title,
        url,
        company_name,
        publication_date,
        category,
      }));
    received = Date.now();
    db.prepare("INSERT OR REPLACE INTO feed VALUES (1,?,?)").run(
      received,
      JSON.stringify(jobs),
    );
  } catch {
    console.warn("Job feed unavailable");
  }
}
if (!process.env.GYST_OFFLINE) {
  refresh();
  setInterval(refresh, 6 * 3600000).unref();
}
const types = {
  ".webmanifest": "application/manifest+json",
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".woff": "font/woff",
  ".json": "application/json",
};
const ai = aiEnabled();
async function readBody(req, limit = 20000) {
  let raw = "";
  req.setEncoding("utf8");
  for await (const c of req) {
    raw += c;
    if (raw.length > limit) throw Error("too big");
  }
  return raw;
}
// Beta guardrail: a global hourly cap. Add per-user auth and quotas before public launch.
const CAP = Number(process.env.GYST_AI_HOURLY || 200);
let remaining = CAP;
setInterval(() => {
  remaining = CAP;
}, 3600000).unref();
const counts = new Map();
// Research is shared: the same goal in the same city is researched once a day, and survives restarts,
// so the second person with a goal gets their quests instantly. Each person's answers still rank
// and filter what they see on their own device.
db.exec("CREATE TABLE IF NOT EXISTS research(key TEXT PRIMARY KEY, at INTEGER, items TEXT);CREATE TABLE IF NOT EXISTS feedback(at INTEGER, v TEXT, title TEXT, url TEXT, kind TEXT, niche INTEGER, source TEXT, goal TEXT, city TEXT, note TEXT);");
const researchCache = {
  get(key) {
    const r = db.prepare("SELECT at, items FROM research WHERE key=?").get(key);
    return r ? { at: r.at, items: JSON.parse(r.items) } : null;
  },
  set(key, v) {
    db.prepare("INSERT OR REPLACE INTO research(key, at, items) VALUES(?,?,?)").run(key, v.at, JSON.stringify(v.items));
  },
};
const calCache = new Map();
const cityCache = new Map();
// "Ann Arbor, Michigan, United States" → is this listing in the same city or state (or online)?
const STATES = { alabama: "al", alaska: "ak", arizona: "az", arkansas: "ar", california: "ca", colorado: "co", connecticut: "ct", delaware: "de", florida: "fl", georgia: "ga", hawaii: "hi", idaho: "id", illinois: "il", indiana: "in", iowa: "ia", kansas: "ks", kentucky: "ky", louisiana: "la", maine: "me", maryland: "md", massachusetts: "ma", michigan: "mi", minnesota: "mn", mississippi: "ms", missouri: "mo", montana: "mt", nebraska: "ne", nevada: "nv", "new hampshire": "nh", "new jersey": "nj", "new mexico": "nm", "new york": "ny", "north carolina": "nc", "north dakota": "nd", ohio: "oh", oklahoma: "ok", oregon: "or", pennsylvania: "pa", "rhode island": "ri", "south carolina": "sc", "south dakota": "sd", tennessee: "tn", texas: "tx", utah: "ut", vermont: "vt", virginia: "va", washington: "wa", "west virginia": "wv", wisconsin: "wi", wyoming: "wy" };
function nearby(x, city = "") {
  const where = [x.address, x.place, x.city, x.location].filter(Boolean).join(" ");
  // Virtual events are fine from anywhere: only in-person things have to be near you.
  if (/\b(online|virtual|webinar|livestream|live stream|zoom|remote|discord stage|twitch)\b/i.test(`${x.title || ""} ${x.description || ""} ${x.type || ""}`)) return true;
  if (!where || /online|virtual|remote|zoom|anywhere/i.test(where) || x.type === "online" || x.type === "job" || x.type === "grant") return true;
  const c = city.toLowerCase();
  if (!c) return true;
  const town = c.split(",")[0].trim();
  const stateName = Object.keys(STATES).find((s) => c.includes(s));
  const abbr = stateName ? STATES[stateName] : (c.match(/,\s*([a-z]{2})\b/) || [])[1];
  const w = where.toLowerCase();
  return (town && w.includes(town)) || (stateName && w.includes(stateName)) || (abbr && new RegExp(`(,|\\s)${abbr}(\\b|\\s|,|$)`, "i").test(where));
}
// The words that carry a goal: "find someone to marry… make more art" → marry, compatible, art…
const STOP = new Set("i me my to a an the and or but for of in on at with who is am are be want wanna need would like love find get make more start starting someone something some that this it into from about really just also very can will making doing going getting".split(" "));
const goalWords = (g = "") => [...new Set(String(g).toLowerCase().match(/[a-z]{3,}/g) || [])].filter((w) => !STOP.has(w)).map((w) => w.replace(/(ing|ers|er|s)$/, "")).filter((w) => w.length >= 3);
setInterval(() => counts.clear(), 60000).unref();
const srv = http
  .createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (req.headers.origin === "capacitor://localhost") {
      res.setHeader("Access-Control-Allow-Origin", "capacitor://localhost");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");
      res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    }
    const json = (v) => {
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(v));
    };
    try {
      const { pathname } = new URL(req.url, "http://localhost");
      if (req.method === "OPTIONS") {
        res.writeHead(204);
        return res.end();
      }
      if (pathname === "/api/selftest") return json(ai ? await selfTest() : { ok: false, error: "No GEMINI_API_KEY or ANTHROPIC_API_KEY in .env (start with npm start so .env is read)." });
      if (pathname === "/api/status") return json({ community: true, ai, brain: aiName(), aiHealth, googleClientId: process.env.GOOGLE_CLIENT_ID || null });
      if (pathname === "/api/events") return json(events());
      if (pathname === "/api/jobs")
        return json(Date.now() - received < 86400000 ? jobs : []);
      const url = new URL(req.url, "http://localhost");
      // Items the app fetched itself (e.g. the University of Michigan calendar), scored against the goals.
      // Quest ratings from the app: "great", "meh" (not for me) or "wrong" (wrong info).
      if (pathname === "/api/feedback" && req.method === "POST") {
        const b = JSON.parse((await readBody(req)) || "{}");
        if (!["great", "meh", "wrong"].includes(b.v)) return json({ ok: false });
        const t = (x, n = 300) => String(x || "").slice(0, n);
        db.prepare("INSERT INTO feedback VALUES(?,?,?,?,?,?,?,?,?,?)").run(Date.now(), b.v, t(b.title), t(b.url, 600), t(b.kind, 20), b.niche ? 1 : 0, t(b.source, 120), t(b.goal), t(b.city, 80), t(b.note));
        if (b.v === "wrong") console.log(`[GYST feedback] wrong info: ${t(b.title, 80)} ${t(b.url, 200)} ${t(b.note, 120)}`);
        return json({ ok: true });
      }
      // A quick quality summary for whoever runs the server (only from this machine).
      if (pathname === "/api/feedback" && /^(::1|127\.0\.0\.1|::ffff:127\.0\.0\.1)$/.test(req.socket.remoteAddress || "")) {
        const rows = db.prepare("SELECT v, niche, COUNT(*) n FROM feedback WHERE at > ? GROUP BY v, niche").all(Date.now() - 30 * 864e5);
        const wrong = db.prepare("SELECT at, title, url, note FROM feedback WHERE v='wrong' ORDER BY at DESC LIMIT 30").all();
        return json({ last30days: rows, wrong });
      }
      if (pathname === "/api/relevant" && req.method === "POST") {
        const body = JSON.parse((await readBody(req, 400000)) || "{}");
        const items = [].concat(body.items || []).slice(0, 80).filter((x) => x && typeof x.title === "string" && /^https:\/\//.test(x.url || ""));
        const goal = String(body.goal || "").slice(0, 600);
        let kept = ai && goal ? await relevantItems(items, goal).catch(() => null) : null;
        if (!kept) {
          const words = goalWords(goal);
          kept = items.filter((x) => words.some((w) => new RegExp(`\\b${w}`, "i").test(x.title)));
        }
        return json({ items: kept });
      }
      if (pathname === "/api/opportunities") {
        const q = { goal: url.searchParams.get("goal") || "", domain: url.searchParams.get("domain") || "general", city: url.searchParams.get("city") || "" };
        let userFeeds = [];
        try {
          userFeeds = JSON.parse(url.searchParams.get("feeds") || "[]").filter((f) => typeof f?.url === "string").slice(0, 16);
        } catch {}
        const feeds = [...configuredFeeds(), ...userFeeds];
        const [tm, gr, more, online, ...cals] = await Promise.all([ticketmaster(q), grants(q), search("events", q).then((r) => r.items), search("online", q).then((r) => r.items), ...feeds.map((f) => icalFeed(f.url, f.name))]);
        // Library, museum and university calendars: on-goal listings rank as fit, the rest as novelty ("explore").
        const kws = keywordsFor(q.domain).map((k) => k.toLowerCase());
        const local = cals.flat().map(({ text, tags, ...e }) => ({ ...e, domains: kws.some((k) => (e.title + " " + tags + " " + text).toLowerCase().includes(k)) ? [q.domain] : ["explore"] }));
        const all = [...campusFor(events(), q), ...jobsFor(Date.now() - received < 86400000 ? jobs : [], q), ...tm, ...more, ...gr, ...online, ...local.filter((e) => e.domains[0] !== "explore")];
        // Only items that really fit the goal become quests. With AI: scored against the goals.
        // Without AI (or if scoring fails): only items whose title names the field.
        // In-person things must be near you: a Boston course is no use in Ann Arbor.
        const near = all.filter((x) => nearby(x, q.city));
        let items = ai && q.goal ? await relevantItems(near, q.goal).catch(() => null) : null;
        // If items couldn't be scored, keep only those whose title shares a real word with your goals.
        if (!items) {
          const words = goalWords(q.goal);
          items = near.filter((x) => words.some((w) => new RegExp(`\\b${w}`, "i").test(String(x.title || ""))));
        }
        return json({ items, scored: !!(ai && q.goal && aiHealth.ok) });
      }
      if (pathname === "/api/channels") return json({ channels: channelStatus() });
      if (pathname === "/api/find") {
        const kind = url.searchParams.get("kind");
        if (!["people", "places", "events", "online"].includes(kind)) return json({ items: [], report: [] });
        const ip = req.socket.remoteAddress;
        const n = (counts.get("f" + ip) || 0) + 1;
        counts.set("f" + ip, n);
        if (n > 20) return json({ items: [], report: [], error: "slow down" });
        const q = { domain: (url.searchParams.get("domain") || "general").slice(0, 20), city: (url.searchParams.get("city") || "").slice(0, 60), radius: Math.min(100, Math.max(1, Number(url.searchParams.get("radius")) || 15)) };
        return json(await search(kind, q));
      }
      if (pathname === "/api/lookup" && req.method === "POST") {
        const ip = req.socket.remoteAddress;
        const n = (counts.get("l" + ip) || 0) + 1;
        counts.set("l" + ip, n);
        if (n > 10) return json({ items: [], report: [], error: "slow down" });
        const body = JSON.parse((await readBody(req)) || "{}");
        if (!body.name) return json({ items: [], report: [] });
        return json(await lookupPerson(body));
      }
      if (pathname === "/api/images") {
        const ip = req.socket.remoteAddress;
        const n = (counts.get("i" + ip) || 0) + 1;
        counts.set("i" + ip, n);
        if (n > 60) return json({ items: [], error: "slow down" });
        return json(await imageSearch(url.searchParams.get("q") || ""));
      }
      // People to write to near you, from the websites of local places in your field (no AI needed).
      if (pathname === "/api/people-near") {
        const q = { domain: (url.searchParams.get("domain") || "general").slice(0, 20), city: (url.searchParams.get("city") || "").slice(0, 80), goal: (url.searchParams.get("goal") || "").slice(0, 200) };
        return json({ items: await contactsFor(q).catch(() => []) });
      }
      if (pathname === "/api/contacts") {
        const ip = req.socket.remoteAddress;
        const n = (counts.get("c" + ip) || 0) + 1;
        counts.set("c" + ip, n);
        if (n > 12) return json({ items: [], pages: [], error: "slow down" });
        const site = (url.searchParams.get("url") || "").trim().slice(0, 300);
        if (!site) return json({ items: [], pages: [] });
        return json(await placeContacts(site));
      }
      // Snap a flyer or paste a link: read it into events (needs Gemini or Claude).
      if (pathname === "/api/read" && req.method === "POST") {
        if (!ai) return json({ items: [], error: "no-ai" });
        const ip = req.socket.remoteAddress;
        const n = (counts.get("r" + ip) || 0) + 1;
        counts.set("r" + ip, n);
        if (n > 30 || remaining <= 0) return json({ items: [], error: "slow down" });
        remaining--;
        let raw = "";
        req.setEncoding("utf8");
        for await (const c of req) {
          raw += c;
          if (raw.length > 8e6) throw Error();
        }
        const body = JSON.parse(raw || "{}");
        let text = "";
        const link = typeof body.url === "string" ? body.url.trim().slice(0, 400) : "";
        if (link) {
          const u = await safeUrl(link);
          if (!u) return json({ items: [], error: "Use a public https link." });
          const r = await fetch(u, { signal: AbortSignal.timeout(9000), headers: { "User-Agent": "GYST/1.0" } }).catch(() => null);
          if (r?.ok) text = pageText((await r.text()).slice(0, 400000));
        }
        const image = body.image && typeof body.image.data === "string" ? { data: body.image.data, mime: String(body.image.mime || "") } : null;
        if (!image && !text) return json({ items: [], error: "Couldn’t open that page. Try a screenshot instead." });
        return json({ items: await readFlyer({ image, text, url: link, city: String(body.city || "") }) });
      }
      // Research a goal into exact, named, checked opportunities. Cached a day per goal and city.
      if (pathname === "/api/research" && req.method === "POST") {
        const body = JSON.parse((await readBody(req)) || "{}");
        const key = `${String(body.goal || "").toLowerCase().trim()}|${String(body.city || "").toLowerCase().trim()}`;
        const hit = researchCache.get(key);
        if (hit && Date.now() - hit.at < 864e5) return json({ items: hit.items, at: hit.at, cached: true });
        if (!ai) return json({ items: [], error: "no-ai" });
        if (remaining < 3) return json({ items: [], error: "busy" });
        remaining -= 3;
        let items = [];
        try {
          items = (await research({ goal: body.goal, city: body.city, profile: body.profile || {} })) || [];
        } catch (e) {
          remaining += 3;
          return json({ items: [], error: "ai", detail: String(e?.message || e).slice(0, 300) });
        }
        if (items.length) researchCache.set(key, { at: Date.now(), items });
        return json({ items, at: Date.now() });
      }
      // Find the user's local university, library, museum and city calendars (cached a week per city).
      if (pathname === "/api/calendars" && req.method === "POST") {
        const body = JSON.parse((await readBody(req)) || "{}");
        const key = String(body.city || "").toLowerCase().trim();
        const hit = calCache.get(key);
        if (hit && Date.now() - hit.at < 7 * 864e5) return json({ calendars: hit.list });
        if (!ai || !key) return json({ calendars: [], error: ai ? "no-city" : "no-ai" });
        if (remaining < 2) return json({ calendars: [], error: "busy" });
        remaining -= 2;
        let list = [];
        try {
          list = await discoverCalendars({ city: body.city, check: icalFeed });
        } catch (e) {
          return json({ calendars: [], error: "ai", detail: String(e?.message || e).slice(0, 200) });
        }
        // Remember an empty answer too, so the app doesn't ask again on every screen.
        calCache.set(key, { at: list.length ? Date.now() : Date.now() - 6 * 864e5, list });
        return json({ calendars: list });
      }
      // City suggestions while typing (Photon, OpenStreetMap data, no key).
      if (pathname === "/api/cities") {
        const q = (new URL(req.url, "http://x").searchParams.get("q") || "").trim().slice(0, 60);
        if (q.length < 2) return json({ cities: [] });
        const hit = cityCache.get(q.toLowerCase());
        if (hit) return json({ cities: hit });
        try {
          const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=8&layer=city&lang=en`, { signal: AbortSignal.timeout(5000), headers: { "User-Agent": "GYST/1.0" } });
          const j = await r.json();
          const seen = new Set();
          const cities = (j.features || []).map((f) => f.properties).filter((p) => p.name).map((p) => [p.name, p.state, p.country].filter(Boolean).join(", ")).filter((c) => !seen.has(c) && seen.add(c)).slice(0, 6);
          cityCache.set(q.toLowerCase(), cities);
          return json({ cities });
        } catch {
          return json({ cities: [] });
        }
      }
      // All about you: read a resume, portfolio, statement or notes into facts Clover can use.
      if (pathname === "/api/about" && req.method === "POST") {
        if (!ai || remaining <= 0) return json({ error: ai ? "busy" : "no-ai" });
        remaining--;
        let body;
        try {
          body = JSON.parse((await readBody(req, 9_000_000)) || "{}");
        } catch {
          return json({ error: "That file is too big. Try one under 6 MB." });
        }
        return json((await aboutYou(body)) || { error: "Couldn't read that" });
      }
      // Follow-up questions, the daily question and the guided meditation (small, fast AI calls).
      if ((pathname === "/api/followups" || pathname === "/api/question" || pathname === "/api/meditation" || pathname === "/api/manifest") && req.method === "POST") {
        if (!ai || remaining <= 0) return json({ error: ai ? "busy" : "no-ai" });
        remaining--;
        const body = JSON.parse((await readBody(req)) || "{}");
        if (pathname === "/api/followups") return json((await followUps(body)) || { questions: [] });
        if (pathname === "/api/question") return json((await dailyQuestion(body)) || {});
        if (pathname === "/api/manifest") return json((await manifestations(body)) || {});
        return json((await meditation(body)) || {});
      }
      if (pathname === "/api/ecosystem" && req.method === "POST") {
        if (!ai || remaining <= 0) return json({ rows: [] });
        remaining--;
        const body = JSON.parse((await readBody(req)) || "{}");
        return json({ rows: await ecosystem({ goal: body.goal, city: body.city }) });
      }
      if (pathname === "/api/film") return json({ items: await tmdbSearch((url.searchParams.get("q") || "").slice(0, 80)) });
      if (pathname === "/api/match" || ((pathname === "/api/clover" || pathname === "/api/breakdown" || pathname === "/api/goals" || pathname === "/api/scout") && ai)) {
        if (
          req.method !== "POST" ||
          req.headers["content-type"] !== "application/json"
        )
          throw Error();
        const ip = req.socket.remoteAddress;
        counts.set(ip, (counts.get(ip) || 0) + 1);
        if (counts.get(ip) > 120) {
          res.writeHead(429);
          return res.end();
        }
        let raw = "";
        req.setEncoding("utf8");
        for await (const c of req) {
          raw += c;
          if (raw.length > 24000) throw Error();
        }
        if (pathname === "/api/clover" || pathname === "/api/breakdown" || pathname === "/api/goals" || pathname === "/api/scout") {
          if (remaining <= 0) {
            res.writeHead(429);
            return res.end();
          }
          remaining--;
          const body = JSON.parse(raw);
          if (pathname === "/api/breakdown") return json({ targets: await breakdown(body) });
          if (pathname === "/api/goals") return json({ goals: await splitGoals(body) });
          if (pathname === "/api/scout") return json({ scout: await scout(body) });
          if (typeof body.message !== "string" || !body.message.trim()) throw Error();
          return json(await cloverReply(body));
        }
        return json(match(JSON.parse(raw)));
      }
      const file = resolve(
        root,
        "." + (pathname === "/" || !extname(pathname) ? "/index.html" : pathname),
      );
      const mime = types[extname(file)];
      if (!file.startsWith(root + sep) || !mime || req.method !== "GET")
        throw Error();
      const content = await readFile(file);
      res.setHeader("Content-Type", mime);
      res.end(content);
    } catch (e) {
      // Say what broke in the terminal (API routes only; missing static files are normal).
      if (req.url.startsWith("/api/") && e?.message) console.error("[GYST] " + req.url.split("?")[0] + ": " + e.message);
      res.writeHead(400);
      res.end("Request unavailable");
    }
  })
  .listen(Number(process.env.PORT || 3000), "0.0.0.0");
// Research can take a few minutes (three grounded searches, then structuring), so don't cut requests off at Node's 5-minute default.
srv.requestTimeout = 600000;
srv.headersTimeout = 610000;
