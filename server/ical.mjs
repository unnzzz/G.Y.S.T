// Public calendars from libraries, museums, universities and venues.
// Almost all of them publish iCal (.ics): LibCal (libraries), Localist (universities),
// The Events Calendar / WordPress "?ical=1" (museums, galleries), Google Calendar public links.
// Configure a city-wide list with GYST_ICAL_FEEDS="Ann Arbor District Library|https://...ics,UMMA|https://...ics"
// and users can add their own in Profile → Local calendars.
import { isIP } from "node:net";
import { lookup } from "node:dns/promises";

const cache = new Map();

function unfold(text) {
  return text.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "");
}
const unescape = (v = "") =>
  v
    .replace(/\\n/gi, "\n")
    .replace(/\\([,;\\])/g, "$1")
    .trim();

function icsDate(v, params = "") {
  if (!v) return null;
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(
    v.trim(),
  );
  if (!m) return null;
  const [, y, mo, d, h = "00", mi = "00", s = "00", z] = m;
  // Floating or TZID times are treated as local to the server; good enough for ranking and holds.
  return `${y}-${mo}-${d}T${h}:${mi}:${s}${z ? "Z" : ""}`;
}

// Free / paid detection from the listing text. Null when unclear: verify with the organiser.
export function priceOf(text = "") {
  const t = text.toLowerCase();
  if (
    /\b(free( admission| entry| event| and open| to (attend|the public))?|no (cost|charge)|free!?)\b/.test(
      t,
    ) &&
    !/\bfree (shipping|parking only)\b/.test(t)
  ) {
    if (/\$\s?\d|tickets? (are|cost)|admission:? \$/.test(t)) return "Paid";
    return "Free";
  }
  if (
    /\$\s?\d|\btickets?\b|\badmission\b|\bregistration fee\b|\bsuggested donation\b/.test(
      t,
    )
  )
    return "Paid";
  return null;
}

export function parseICS(text, sourceName) {
  const out = [];
  const body = unfold(text);
  for (const block of body.split("BEGIN:VEVENT").slice(1)) {
    const ev = {};
    for (const line of block.split("\n")) {
      const i = line.indexOf(":");
      if (i < 0) continue;
      const [key, ...params] = line.slice(0, i).split(";");
      ev[key.toUpperCase()] = { v: line.slice(i + 1), p: params.join(";") };
    }
    const start = icsDate(ev.DTSTART?.v, ev.DTSTART?.p);
    if (!start || !ev.SUMMARY) continue;
    const title = unescape(ev.SUMMARY.v);
    const desc = unescape(ev.DESCRIPTION?.v || "").slice(0, 600);
    let url = unescape(ev.URL?.v || "");
    if (!/^https:\/\//.test(url))
      url = (desc.match(/https:\/\/[^\s<>"]+/) || [""])[0];
    // Organiser: ORGANIZER;CN=Jane Doe:mailto:jane@museum.org (a published work contact).
    const org = ev.ORGANIZER;
    const orgName = unescape((org?.p.match(/CN="?([^";]+)"?/i) || [])[1] || "");
    const orgEmail =
      (org?.v.match(/mailto:([^\s@]+@[^\s@]+\.[a-z]{2,})/i) || [])[1] ||
      (unescape(ev.CONTACT?.v || "").match(
        /[^\s@<>(),;]+@[^\s@<>(),;]+\.[a-z]{2,}/i,
      ) || [])[0] ||
      null;
    const place = unescape(ev.LOCATION?.v || "");
    out.push({
      type: "event",
      title,
      url: url || null,
      organizer:
        orgName || orgEmail ? { name: orgName || null, email: orgEmail } : null,
      address: place || null,
      mapUrl: place
        ? "https://www.google.com/maps/search/?api=1&query=" +
          encodeURIComponent(place)
        : null,
      date: start,
      end: icsDate(ev.DTEND?.v, ev.DTEND?.p),
      place,
      price: priceOf(title + " " + desc),
      tags: unescape(ev.CATEGORIES?.v || ""),
      text: desc,
      sourceName,
    });
  }
  const now = Date.now();
  return out
    .filter(
      (e) =>
        Date.parse(e.date) > now && Date.parse(e.date) < now + 90 * 86400000,
    )
    .sort((a, b) => a.date.localeCompare(b.date));
}

// Only public https hosts. Blocks localhost and private ranges so user-added URLs can't probe the server's network.
export async function safeUrl(raw) {
  let u;
  try {
    u = new URL(raw.replace(/^webcal:/, "https:"));
  } catch {
    return null;
  }
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    (u.port && u.port !== "443")
  )
    return null;
  const host = u.hostname;
  const ips = isIP(host)
    ? [host]
    : (await lookup(host, { all: true }).catch(() => [])).map((a) => a.address);
  if (
    !ips.length ||
    ips.some((ip) =>
      /^(10\.|127\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1|f[cd]|fe80)/i.test(
        ip,
      ),
    )
  )
    return null;
  return u;
}

export async function icalFeed(url, name) {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < 6 * 3600e3) return hit.items;
  const u = await safeUrl(url);
  if (!u) return [];
  try {
    const r = await fetch(u, {
      redirect: "error",
      signal: AbortSignal.timeout(9000),
      headers: { Accept: "text/calendar, text/plain" },
    });
    if (!r.ok) throw Error(String(r.status));
    const text = (await r.text()).slice(0, 3_000_000);
    if (!text.includes("BEGIN:VCALENDAR")) throw Error("not ical");
    const items = parseICS(text, name || u.hostname);
    cache.set(url, { at: Date.now(), items });
    return items;
  } catch (e) {
    console.warn("ical failed", u.hostname, e.message);
    return hit?.items || [];
  }
}

export function configuredFeeds() {
  return (process.env.GYST_ICAL_FEEDS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const [name, url] = s.includes("|") ? s.split("|") : [null, s];
      return { name, url };
    });
}
