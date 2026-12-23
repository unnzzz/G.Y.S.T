// Connect Google: Contacts (saved and "other contacts"), Gmail (who you write to, headers only)
// and Calendar (people from past meetings; add events straight to your calendar).
// Runs in the browser with Google Identity Services: the access token stays on this device,
// lasts an hour, and nothing is sent to the GYST server. Needs GOOGLE_CLIENT_ID on the server.
import { get, set, uid } from "./store.js";
import { apiBase } from "./clover.js";
import { detect } from "./engine.js";

const SCOPES = [
  "https://www.googleapis.com/auth/contacts.readonly",
  "https://www.googleapis.com/auth/contacts.other.readonly",
  "https://www.googleapis.com/auth/calendar.readonly",
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/gmail.metadata",
].join(" ");

let token = null, tokenAt = 0, clientId = null;
async function getClientId() {
  if (clientId) return clientId;
  const r = await fetch(apiBase() + "/api/status").then((x) => x.json()).catch(() => ({}));
  return (clientId = r.googleClientId || null);
}
export const googleReady = async () => !!(await getClientId());
const loadGIS = () =>
  window.google?.accounts?.oauth2
    ? Promise.resolve()
    : new Promise((res, rej) => {
        const s = document.createElement("script");
        s.src = "https://accounts.google.com/gsi/client";
        s.onload = res;
        s.onerror = () => rej(new Error("Couldn't load Google sign-in"));
        document.head.append(s);
      });

export async function googleToken(prompt = "") {
  if (token && Date.now() - tokenAt < 50 * 60e3) return token;
  const id = await getClientId();
  if (!id) throw new Error("Google isn't set up on the server yet (GOOGLE_CLIENT_ID).");
  await loadGIS();
  return new Promise((res, rej) => {
    const c = google.accounts.oauth2.initTokenClient({
      client_id: id,
      scope: SCOPES,
      callback: (r) => (r.error ? rej(new Error(r.error_description || r.error)) : ((token = r.access_token), (tokenAt = Date.now()), res(token))),
      error_callback: (e) => rej(new Error(e?.message || "Sign-in closed")),
    });
    c.requestAccessToken({ prompt });
  });
}
const g = async (url) => {
  const r = await fetch(url, { headers: { Authorization: "Bearer " + (await googleToken()) } });
  if (!r.ok) throw new Error(`${new URL(url).hostname} ${r.status}`);
  return r.json();
};
// Run tasks a few at a time.
async function pool(items, n, fn) {
  const out = [];
  let i = 0;
  await Promise.all([...Array(n)].map(async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]).catch(() => null); } }));
  return out;
}

const parseAddr = (h = "") =>
  h.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map((x) => {
    const m = x.trim().match(/^"?([^"<]*?)"?\s*<([^>]+)>$/);
    return m ? { name: m[1].trim(), email: m[2].toLowerCase() } : { name: "", email: x.trim().toLowerCase() };
  }).filter((x) => /@/.test(x.email));
const NOREPLY = /no-?reply|notifications?|mailer|bounce|support@|info@|hello@|team@|news|updates@|calendar-notification/i;

// Pull everyone in, merge by email, and work out who is in your field.
export async function syncGoogle(onStep = () => {}) {
  await googleToken("consent");
  const found = new Map();
  const add = (email, patch) => {
    if (!email || NOREPLY.test(email)) return;
    const k = email.toLowerCase();
    const cur = found.get(k) || { email: k, name: "", role: "", org: "", sources: new Set(), count: 0, last: 0, events: [] };
    if (patch.name && !cur.name) cur.name = patch.name;
    if (patch.role && !cur.role) cur.role = patch.role;
    if (patch.org && !cur.org) cur.org = patch.org;
    if (patch.source) cur.sources.add(patch.source);
    cur.count += patch.count || 0;
    if (patch.at > cur.last) cur.last = patch.at;
    if (patch.event) cur.events.push(patch.event);
    found.set(k, cur);
  };
  const me = (await g("https://people.googleapis.com/v1/people/me?personFields=emailAddresses").catch(() => ({}))).emailAddresses?.map((e) => e.value.toLowerCase()) || [];

  onStep("Reading your contacts…");
  let page = "";
  for (let i = 0; i < 5; i++) {
    const j = await g(`https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses,organizations&pageSize=1000${page ? "&pageToken=" + page : ""}`).catch(() => ({}));
    for (const p of j.connections || []) {
      const o = p.organizations?.[0] || {};
      for (const e of p.emailAddresses || []) add(e.value, { name: p.names?.[0]?.displayName, role: o.title, org: o.name, source: "Google Contacts" });
    }
    if (!(page = j.nextPageToken)) break;
  }
  const oc = await g("https://people.googleapis.com/v1/otherContacts?readMask=names,emailAddresses&pageSize=1000").catch(() => ({}));
  for (const p of oc.otherContacts || []) for (const e of p.emailAddresses || []) add(e.value, { name: p.names?.[0]?.displayName, source: "Gmail contacts" });

  onStep("Reading who you email (headers only)…");
  const list = await g("https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=300&q=" + encodeURIComponent("in:sent newer_than:2y")).catch(() => ({}));
  await pool((list.messages || []).slice(0, 300), 8, async (m) => {
    const j = await g(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${m.id}?format=metadata&metadataHeaders=To&metadataHeaders=Cc&metadataHeaders=Date`);
    const h = Object.fromEntries((j.payload?.headers || []).map((x) => [x.name.toLowerCase(), x.value]));
    const at = Number(j.internalDate) || Date.parse(h.date) || 0;
    for (const a of [...parseAddr(h.to), ...parseAddr(h.cc)]) add(a.email, { name: a.name, source: "Gmail", count: 1, at });
  });

  onStep("Reading past meetings in your calendar…");
  const since = new Date(Date.now() - 365 * 864e5).toISOString();
  const cal = await g(`https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${since}&timeMax=${new Date().toISOString()}&singleEvents=true&maxResults=500&orderBy=startTime`).catch(() => ({}));
  for (const ev of cal.items || []) {
    const at = Date.parse(ev.start?.dateTime || ev.start?.date) || 0;
    for (const a of ev.attendees || []) if (!a.self && !a.resource) add(a.email, { name: a.displayName, source: "Calendar", count: 1, at, event: ev.summary });
  }

  for (const m of me) found.delete(m);
  const domain = get().profile.domain;
  let added = 0, updated = 0;
  set((s) => {
    for (const f of found.values()) {
      const text = [f.role, f.org, ...f.events].join(" ");
      // Love isn't a field: nobody you know gets tagged or suggested because of a love goal.
      const inField = domain !== "love" && !!text.trim() && detect(text).domain === domain;
      const where = f.events[0] ? `Met at “${f.events[0].slice(0, 60)}”` : [...f.sources][0];
      const p = s.people.find((x) => x.email && x.email.toLowerCase() === f.email);
      if (p) {
        if (f.last > (p.lastContact || 0)) p.lastContact = f.last;
        p.role ||= [f.role, f.org].filter(Boolean).join(" at ");
        p.inField ||= inField;
        p.threads = Math.max(p.threads || 0, f.count);
        updated++;
      } else {
        s.people.push({ id: uid(), name: f.name || f.email.split("@")[0], email: f.email, role: [f.role, f.org].filter(Boolean).join(" at "), where, source: [...f.sources].join(", "), warmth: f.count > 10 ? 4 : f.count > 3 ? 3 : f.count ? 2 : 1, threads: f.count, inField, lastContact: f.last || null, addedAt: Date.now() });
        added++;
      }
    }
    s.profile.google = { at: Date.now(), people: found.size };
  });
  return { added, updated, total: found.size };
}

// Put an event straight into Google Calendar (used by "Add to calendar" when connected).
export async function addToGoogleCalendar({ title, date, time, place, url }) {
  const start = time ? new Date(`${date} ${time}`) : null;
  const body = start && !isNaN(start)
    ? { summary: title, location: place || "", description: url || "", start: { dateTime: start.toISOString() }, end: { dateTime: new Date(start.getTime() + 2 * 3600e3).toISOString() } }
    : { summary: title, location: place || "", description: url || "", start: { date }, end: { date } };
  const r = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", { method: "POST", headers: { Authorization: "Bearer " + (await googleToken()), "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error("Calendar " + r.status);
  return r.json();
}
