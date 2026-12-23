// The University of Michigan calendar blocks servers (HTTP 403) but is open to browsers, so the app
// reads it directly when you're near Ann Arbor. Events still go through the server's relevance check.
import { apiBase } from "./clover.js";

const NEAR = /ann arbor|ypsilanti|dexter|saline|chelsea|canton|plymouth|novi|livonia|detroit|dearborn|michigan|\bmi\b/i;
// Happening @ Michigan event types: film, work/career, social, workshop, health, virtual, lecture, performance, exhibition.
const TYPES = [11, 2, 19, 21, 12, 24, 13, 5, 4];
let cache = null;

export async function umichEvents(city = "") {
  if (!NEAR.test(city)) return [];
  if (cache && Date.now() - cache.at < 3 * 3600e3) return cache.items;
  const now = new Date();
  const lists = await Promise.all(
    TYPES.map((t) =>
      fetch(`https://events.umich.edu/list/json?filter=alltypes:${t}&range=6weeks`, { signal: AbortSignal.timeout(12000) })
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({})),
    ),
  );
  const seen = new Set();
  const items = [];
  for (const e of lists.flatMap((l) => Object.values(l || {}))) {
    if (!e?.permalink || seen.has(e.permalink) || !/^https?:\/\/events\.umich\.edu\/event\/\d+/.test(e.permalink)) continue;
    seen.add(e.permalink);
    const start = new Date(`${e.date_start}T${e.time_start || "00:00:00"}`);
    if (!(start > now)) continue;
    const title = String(e.combined_title || e.event_title || "").replaceAll("*", "").trim();
    if (!title) continue;
    const virtual = !!Number(e.has_livestream) || /\b(online|virtual|zoom|webinar)\b/i.test(`${e.location_name || ""} ${title}`);
    const where = virtual ? "Online" : [e.building_name && e.building_name !== "Off Campus Location" ? e.building_name : e.location_name, e.room, "Ann Arbor, MI"].filter(Boolean).join(", ");
    items.push({
      type: "event",
      title,
      url: e.permalink.replace(/^http:/, "https:"),
      date: e.date_start,
      time: e.time_start ? e.time_start.slice(0, 5) : null,
      address: where,
      place: where,
      price: /\b(free|no cost)\b/i.test(`${e.cost || ""} ${e.description || ""}`) || !e.cost ? "Free" : null,
      priceText: e.cost || null,
      organizer: { name: e.sponsors?.[0]?.group_name || "University of Michigan" },
      why: String(e.description || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 200),
      sourceName: "Happening @ Michigan",
      domains: [],
    });
  }
  cache = { at: Date.now(), items };
  return items;
}

// Keep only the events that really fit your goals (scored on the server).
export async function relevantUmich(city, goal) {
  const all = await umichEvents(city).catch(() => []);
  if (!all.length || !goal) return [];
  try {
    const r = await fetch(apiBase() + "/api/relevant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ goal, items: all.slice(0, 80) }), signal: AbortSignal.timeout(60000) });
    const j = await r.json();
    return j.items || [];
  } catch {
    return [];
  }
}
