// "Contacts for this place": opens a venue or organisation website and reads the people and
// emails the site itself publishes (contact, about, staff pages linked from it).
// Rules: only addresses that appear on a page, each with the page it came from;
// every address goes through the working-email check; nothing is guessed.
import { safeUrl } from "./ical.mjs";
import { checkEmails, emailsIn } from "./emailcheck.mjs";

const PAGE_WORDS = /(contact|about|staff|team|people|who-we-are|our-team|leadership|board|programming|press|volunteer|get-involved)/i;
const NOISE_DOMAIN = /(sentry|wixpress|example|schema\.org|domain\.com|yourdomain|email\.com|godaddy|squarespace|w3\.org)/i;
const NOT_NAME = new Set(
  "contact us email mail call phone press general inquiries inquiry for to at office team staff the our your info information sales support box tickets ticket general manager media questions join send write reach follow visit hours address find more read click here follow facebook instagram twitter".split(" "),
);
const ROLE_SHARED = /^(info|contact|hello|hi|admin|office|office|mail|team|press|media|events|programming|tickets|box|boxoffice|bookings|booking|volunteer|volunteers|membership|marketing|support|general|enquiries|inquiries|rentals|education)\b/i;

async function getHtml(raw, f, safe) {
  const u = await safe(raw);
  if (!u) return null;
  try {
    const r = await f(u, {
      redirect: "follow",
      signal: AbortSignal.timeout(8000),
      headers: { Accept: "text/html", "User-Agent": "GYST-contacts/1.0" },
    });
    if (!r.ok) return null;
    if (r.url && r.url !== u.href && !(await safe(r.url))) return null;
    const type = r.headers.get("content-type") || "";
    if (type && !/html|text/i.test(type)) return null;
    return { url: r.url || u.href, html: (await r.text()).slice(0, 1_000_000) };
  } catch {
    return null;
  }
}

const decode = (s = "") =>
  s
    .replace(/&#x40;|&#64;/g, "@")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&mdash;/g, "\u2014")
    .replace(/&ndash;/g, "\u2013")
    .replace(/&middot;|&bull;/g, "\u00b7")
    .replace(/&rsquo;/g, "\u2019")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)));

const textOf = (html = "") =>
  decode(
    html
      .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<\/(p|div|li|br|h\d|tr|td|section)>|<br\s*\/?>/gi, " | ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s*[\[(<{]\s*at\s*[\])>}]\s*/gi, "@")
    .replace(/\s*[\[(<{]\s*dot\s*[\])>}]\s*/gi, ".")
    .replace(/\s+/g, " ")
    .trim();

const NAME = /([A-Z][\p{L}'’.-]+(?:\s+[A-Z][\p{L}'’.-]+){1,3})/gu;

const TITLE_WORD = /^(director|manager|coordinator|curator|producer|programmer|officer|head|lead|chair|president|founder|editor|assistant|associate|executive|owner|librarian|professor|dean|chief|programming|marketing|development|education|operations|artistic|managing|senior|general|film|festival|community|outreach|events|event|box|office)$/i;
function goodName(n = "") {
  const parts = n.trim().split(/\s+/);
  if (parts.length < 2 || parts.length > 4) return false;
  if (parts.some((w) => TITLE_WORD.test(w.replace(/[^A-Za-z]/g, "")))) return false;
  return !parts.some((w) => NOT_NAME.has(w.toLowerCase().replace(/[^a-z]/g, "")));
}

// Name and role written just before the address, e.g. "Jordan Lee, Programming Director — jordan@x.org".
export function nameBefore(text, email) {
  const i = text.toLowerCase().indexOf(email);
  if (i < 0) return {};
  const seg = text.slice(Math.max(0, i - 110), i).split("|").pop();
  const names = [...seg.matchAll(NAME)].map((m) => ({ n: m[1].trim(), at: m.index, end: m.index + m[1].length })).filter((x) => goodName(x.n));
  const last = names[names.length - 1];
  if (!last) return {};
  let role = seg
    .slice(last.end)
    .replace(/^[\s,:;–—\-·•(]+/, "")
    .replace(/[\s,:;–—\-·•)(]*(email|e-mail|mail|contact)?[\s,:;–—\-·•)(]*$/i, "")
    .trim();
  if (role.length > 60 || /\d|@/.test(role)) role = "";
  return { name: last.n, role };
}

// Reads one page's HTML. Returns [{name, role, email, sourceUrl}].
export function contactsFromHtml(html, pageUrl) {
  const out = new Map();
  const text = textOf(html);
  const add = (email, name = "", role = "") => {
    email = email.toLowerCase();
    if (NOISE_DOMAIN.test(email.split("@")[1] || "") || /\.(png|jpe?g|gif|webp|svg)$/.test(email)) return;
    const prev = out.get(email);
    if (prev && (prev.name || !name)) return;
    out.set(email, { email, name, role, sourceUrl: pageUrl });
  };
  for (const m of html.matchAll(/<a\b[^>]*href=["']mailto:([^"'?]+)[^>]*>([\s\S]*?)<\/a>/gi)) {
    const email = decode(m[1]).trim().toLowerCase();
    if (!emailsIn(email).length) continue;
    const label = textOf(m[2]);
    if (goodName(label) && !/@/.test(label)) add(email, label);
    else {
      const b = nameBefore(text, email);
      add(email, b.name || "", b.role || "");
    }
  }
  for (const email of emailsIn(text)) {
    if (out.has(email)) continue;
    const b = nameBefore(text, email);
    add(email, b.name || "", b.role || "");
  }
  return [...out.values()].map((x) => ({
    ...x,
    shared: !x.name,
    role: x.role || (!x.name ? (ROLE_SHARED.test(x.email) ? "Shared inbox" : "") : ""),
  }));
}

function linkedPages(html, base) {
  const found = new Set();
  let b;
  try {
    b = new URL(base);
  } catch {
    return [];
  }
  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    try {
      const u = new URL(decode(m[1]), b);
      if (u.hostname.replace(/^www\./, "") !== b.hostname.replace(/^www\./, "")) continue;
      if (!/^https?:$/.test(u.protocol) || /\.(pdf|jpe?g|png|zip)$/i.test(u.pathname)) continue;
      if (PAGE_WORDS.test(u.pathname) || PAGE_WORDS.test(textOf(m[2]).slice(0, 40))) found.add(u.origin + u.pathname);
    } catch {}
  }
  return [...found].slice(0, 3);
}

export async function placeContacts(raw, { fetchImpl = fetch, emailOpts, safe = safeUrl } = {}) {
  const start = await safe(String(raw).trim().replace(/^http:\/\//i, "https://").replace(/^(?!https:\/\/)/i, "https://"));
  if (!start) return { items: [], pages: [], error: "That address can't be opened." };
  const first = await getHtml(start.href, fetchImpl, safe);
  if (!first) return { items: [], pages: [], error: "Couldn't open that website." };
  const pages = [first];
  for (const link of linkedPages(first.html, first.url)) {
    if (pages.some((p) => p.url.replace(/\/$/, "") === link.replace(/\/$/, ""))) continue;
    const p = await getHtml(link, fetchImpl, safe);
    if (p) pages.push(p);
  }
  const all = new Map();
  for (const p of pages)
    for (const c of contactsFromHtml(p.html, p.url)) {
      const prev = all.get(c.email);
      if (!prev || (!prev.name && c.name)) all.set(c.email, c);
    }
  const items = await checkEmails([...all.values()], "email", emailOpts);
  const good = items.filter((x) => x.email);
  good.sort((a, b) => Number(!!b.name) - Number(!!a.name));
  return {
    items: good.slice(0, 20),
    pages: pages.map((p) => p.url),
    site: new URL(first.url).hostname.replace(/^www\./, ""),
  };
}
