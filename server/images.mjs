// Pictures for the vision board, found on the open internet for a goal or an aesthetic.
// Order: Unsplash (UNSPLASH_KEY), Pexels (PEXELS_KEY), then Openverse (no key, openly licensed photos).
// Every result keeps its photographer and a link back to the page, so the board can credit them.
const clean = (s = "") => String(s).replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 90);
const https = (u) => (typeof u === "string" && /^https:\/\//i.test(u) ? u : "");

export function imageSources() {
  return [
    { id: "unsplash", on: !!process.env.UNSPLASH_KEY },
    { id: "pexels", on: !!process.env.PEXELS_KEY },
    { id: "openverse", on: true },
  ];
}

async function unsplash(q, f) {
  const u = new URL("https://api.unsplash.com/search/photos");
  u.search = new URLSearchParams({ query: q, per_page: "18", content_filter: "high" });
  const r = await f(u, { headers: { Authorization: `Client-ID ${process.env.UNSPLASH_KEY}` }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error("unsplash " + r.status);
  return ((await r.json()).results || []).map((p) => ({
    id: "us-" + p.id,
    thumb: https(p.urls?.small),
    full: https(p.urls?.regular),
    title: clean(p.alt_description || p.description || q),
    by: clean(p.user?.name),
    page: https(p.links?.html),
    source: "Unsplash",
  }));
}

async function pexels(q, f) {
  const u = new URL("https://api.pexels.com/v1/search");
  u.search = new URLSearchParams({ query: q, per_page: "18", orientation: "portrait" });
  const r = await f(u, { headers: { Authorization: process.env.PEXELS_KEY }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error("pexels " + r.status);
  return ((await r.json()).photos || []).map((p) => ({
    id: "px-" + p.id,
    thumb: https(p.src?.medium),
    full: https(p.src?.large),
    title: clean(p.alt || q),
    by: clean(p.photographer),
    page: https(p.url),
    source: "Pexels",
  }));
}

async function openverse(q, f) {
  const u = new URL("https://api.openverse.org/v1/images/");
  u.search = new URLSearchParams({ q, page_size: "18", category: "photograph", mature: "false", license_type: "commercial" });
  const r = await f(u, { headers: { "User-Agent": "GYST-vision/1.0" }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error("openverse " + r.status);
  return ((await r.json()).results || []).map((p) => ({
    id: "ov-" + p.id,
    thumb: https(p.thumbnail) || https(p.url),
    full: https(p.url),
    title: clean(p.title || q),
    by: clean(p.creator),
    page: https(p.foreign_landing_url),
    source: "Openverse" + (p.license ? ` · CC ${String(p.license).toUpperCase()}` : ""),
  }));
}

// Returns {items, source}. A failing provider falls through to the next one.
export async function imageSearch(raw, { fetchImpl = fetch, env = process.env } = {}) {
  const q = String(raw || "").replace(/\s+/g, " ").trim().slice(0, 100);
  if (q.length < 2) return { items: [], source: null };
  const tries = [];
  if (env.UNSPLASH_KEY) tries.push(["Unsplash", unsplash]);
  if (env.PEXELS_KEY) tries.push(["Pexels", pexels]);
  tries.push(["Openverse", openverse]);
  const errors = [];
  for (const [name, fn] of tries) {
    try {
      const items = (await fn(q, fetchImpl)).filter((x) => x.thumb);
      if (items.length) return { items, source: name };
    } catch (e) {
      errors.push(name);
    }
  }
  return { items: [], source: null, error: errors.length ? `Couldn't reach ${errors.join(", ")}` : undefined };
}
