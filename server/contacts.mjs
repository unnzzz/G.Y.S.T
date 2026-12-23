// Real people to write to, without the AI: local studios, venues, galleries, schools and groups
// for the goal's field (from OpenStreetMap), then the people and work emails their own websites
// publish, plus Hunter's public work emails for that organisation when HUNTER_KEY is set.
// Nothing is guessed: every email was printed on a page or found by Hunter with a source.
import { search } from "./channels.mjs";
import { placeContacts } from "./placecontacts.mjs";

const cache = new Map();
const DAY = 864e5;
const USEFUL = /(program|curat|event|director|education|community|outreach|manager|coordinator|producer|organi[sz]er|founder|owner|editor|booking|talent|volunteer|engagement|partnership|membership|studio|gallery|artistic)/i;
const SHARED_OK = /^(programming|programs|events|education|community|volunteer|volunteers|bookings|booking|gallery|studio|artists|submissions|membership|hello)@/i;
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };

async function hunterDomain(domain) {
  const key = process.env.HUNTER_KEY;
  if (!key || !domain) return [];
  const u = new URL("https://api.hunter.io/v2/domain-search");
  u.search = new URLSearchParams({ domain, type: "personal", limit: "3", api_key: key });
  try {
    const r = await fetch(u, { signal: AbortSignal.timeout(10000) });
    const j = await r.json();
    return (j.data?.emails || [])
      .filter((e) => (e.confidence ?? 0) >= 80 && e.first_name && (USEFUL.test(e.position || "") || USEFUL.test(e.department || "")))
      .map((e) => ({ email: e.value, name: [e.first_name, e.last_name].filter(Boolean).join(" "), role: e.position || "", page: e.sources?.find((s) => /^https:/.test(s.uri))?.uri || `https://hunter.io/search/${domain}`, source: "Hunter" }));
  } catch {
    return [];
  }
}

export async function contactsFor({ domain = "general", city = "", goal = "" }) {
  if (!city || domain === "love") return [];
  const key = `${domain}|${city.toLowerCase()}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < DAY) return hit.items;
  const places = (await search("places", { domain, city, radius: 15 }).catch(() => ({ items: [] }))).items || [];
  const orgs = places.filter((p) => p.site || p.email).slice(0, 8);
  const out = [];
  let hunterBudget = 4;
  await Promise.all(
    orgs.map(async (o) => {
      const found = [];
      if (o.site) {
        const r = await Promise.race([placeContacts(o.site).catch(() => null), new Promise((res) => setTimeout(() => res(null), 20000))]);
        for (const c of r?.items || []) {
          // Named people first; shared inboxes only if they're for programs, events or artists.
          if (c.name || SHARED_OK.test(c.email)) found.push({ email: c.email, name: c.name || "", role: c.role || "", page: c.sourceUrl || o.site, source: "their website" });
        }
        // Hunter only when the site itself names nobody, and for at most 4 places a run: each email
        // Hunter returns costs a credit, and the free plan has 50 a month.
        if (!found.some((c) => c.name) && hunterBudget-- > 0) found.push(...(await hunterDomain(host(o.site))));
      }
      if (!found.length && o.email && SHARED_OK.test(o.email)) found.push({ email: o.email, name: "", role: "", page: o.sourceUrl, source: "OpenStreetMap" });
      const seen = new Set();
      for (const c of found.sort((a, b) => Number(!!b.name) - Number(!!a.name)).slice(0, 3)) {
        if (seen.has(c.email)) continue;
        seen.add(c.email);
        out.push({ type: "contact", ...c, org: o.name, orgKind: o.role, orgUrl: o.site || o.url, address: o.address || "", domains: [domain] });
      }
    }),
  );
  const items = out.sort((a, b) => Number(!!b.name) - Number(!!a.name)).slice(0, 16);
  cache.set(key, { at: Date.now(), items });
  return items;
}
