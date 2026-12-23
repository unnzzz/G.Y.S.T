// Second check on everything the scout returns: open the page each card cites
// and confirm the name, email and event title are really on it.
// Pages that match: verified. Pages that load but don't match: card dropped.
// Pages that can't be opened (blocked, JS-only): card kept as "not checked", email removed.
import { safeUrl } from "./ical.mjs";
import { checkEmails } from "./emailcheck.mjs";

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function pageText(html = "") {
  return String(html)
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&(\w+);/g, (m, n) => ENT[n.toLowerCase()] ?? m)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ");
}

const norm = (s = "") =>
  String(s)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9@.\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const STOP = new Set(
  "the and for with from your this that night day event events live show presents at of in on a an to".split(
    " ",
  ),
);

// Every part of a person's or place's name must be on the page.
export function hasName(text, name) {
  const parts = norm(name).split(" ").filter((w) => w.length > 1);
  return parts.length > 0 && parts.every((w) => text.includes(w));
}

// Most of the meaningful words of a title must be on the page.
export function hasTitle(text, title) {
  const words = norm(title)
    .split(" ")
    .filter((w) => w.length > 2 && !STOP.has(w));
  if (!words.length) return false;
  const hit = words.filter((w) => text.includes(w)).length;
  return hit / words.length >= 0.7;
}

export function hasEmail(text, email) {
  if (!email) return false;
  const e = email.toLowerCase();
  // Pages often obfuscate: "name [at] site [dot] org"
  const [u, d] = e.split("@");
  const alt = `${u} at ${d.replace(/\./g, " dot ")}`;
  const t = text.replace(/[\[\]()]/g, " ").replace(/\s+/g, " ");
  return text.includes(e) || t.includes(alt);
}

export function hasDate(text, iso) {
  if (!iso) return false;
  const d = new Date(iso + "T12:00:00");
  if (isNaN(d)) return false;
  const month = d.toLocaleString("en-US", { month: "long" }).toLowerCase();
  const mon = month.slice(0, 3);
  const day = d.getDate();
  const forms = [
    iso,
    `${month} ${day}`,
    `${mon} ${day}`,
    `${day} ${month}`,
    `${day} ${mon}`,
    `${d.getMonth() + 1}/${day}`,
  ];
  return forms.some((f) => new RegExp(`(^|[^0-9])${f}([^0-9]|$)`).test(text));
}

async function fetchPage(url) {
  const u = await safeUrl(url);
  if (!u) return null;
  try {
    const r = await fetch(u, {
      redirect: "follow",
      signal: AbortSignal.timeout(8000),
      headers: { Accept: "text/html,text/plain", "User-Agent": "GYST-verify/1.0" },
    });
    if (!r.ok) return null;
    // Redirects could land somewhere private: check the final address too.
    if (r.url && r.url !== u.href && !(await safeUrl(r.url))) return null;
    return pageText((await r.text()).slice(0, 1_500_000));
  } catch {
    return null;
  }
}

// result: the scout's {people, places, events}. fetchText is injectable for tests.
export async function verifyScout(result, fetchText = fetchPage, emailOpts) {
  if (!result) return result;
  const urls = new Set(
    [...result.people, ...result.places, ...result.events]
      .map((x) => x.sourceUrl)
      .filter(Boolean),
  );
  const pages = new Map();
  await Promise.all(
    [...urls].slice(0, 9).map(async (u) => pages.set(u, await fetchText(u))),
  );
  const host = (u) => {
    try {
      return new URL(u).hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  };
  const mark = (x, ok, notes) => ({
    ...x,
    verified: ok ? host(x.sourceUrl) : false,
    checked: notes,
  });

  const people = [];
  for (const p of result.people) {
    const t = pages.get(p.sourceUrl);
    if (t == null) {
      people.push(mark({ ...p, email: null }, false, []));
      continue;
    }
    if (!hasName(t, p.name)) continue;
    const notes = ["name"];
    const email = hasEmail(t, p.email) ? p.email : null;
    if (email) notes.push("email");
    if (p.role && hasTitle(t, p.role)) notes.push("role");
    people.push(mark({ ...p, email }, true, notes));
  }

  const places = [];
  for (const p of result.places) {
    const t = pages.get(p.sourceUrl);
    if (t == null) {
      places.push(mark(p, false, []));
      continue;
    }
    if (!hasName(t, p.name) && !hasTitle(t, p.name)) continue;
    const notes = ["name"];
    if (p.address && hasTitle(t, p.address)) notes.push("address");
    places.push(mark(p, true, notes));
  }

  const events = [];
  for (const e of result.events) {
    const t = pages.get(e.sourceUrl);
    if (t == null) {
      events.push(mark(e, false, []));
      continue;
    }
    if (!hasTitle(t, e.title)) continue;
    const notes = ["title"];
    if (hasDate(t, e.date)) notes.push("date");
    else continue; // a wrong date sends people to an empty room
    if (e.venue && hasName(t, e.venue)) notes.push("venue");
    if (e.price && /free/i.test(e.price) === /\bfree\b/.test(t)) notes.push("price");
    events.push(mark(e, true, notes));
  }

  const keep = new Set(people.map((p) => p.name));
  // Only keep the draft if the person it is addressed to survived the check.
  // The address was on the page; now check the domain actually takes mail.
  await checkEmails(people, "email", emailOpts);
  const draft = result.draft && keep.has(result.draft.to) ? result.draft : null;
  return { ...result, people, places, events, draft, verifiedAt: Date.now() };
}

// Research items: open each cited page; keep the item only if its name (or title) is there.
// Pages that can't be opened stay, marked unchecked, with any email removed.
export async function verifyItems(items, fetchText = fetchPage) {
  const urls = [...new Set(items.map((x) => x.sourceUrl))].slice(0, 40);
  const pages = new Map();
  await Promise.all(urls.map(async (u) => pages.set(u, await fetchText(u))));
  const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
  const out = [];
  for (const x of items) {
    const t = pages.get(x.sourceUrl);
    if (t === undefined) continue;
    if (t == null) { out.push({ ...x, email: null, verified: false }); continue; }
    if (!(hasTitle(t, x.name) || hasName(t, x.name))) continue;
    const checked = ["name"];
    if (x.deadline && hasDate(t, x.deadline)) checked.push("deadline");
    if (x.date && hasDate(t, x.date)) checked.push("date");
    out.push({ ...x, email: hasEmail(t, x.email) ? x.email : null, verified: host(x.sourceUrl), checked });
  }
  return out;
}
