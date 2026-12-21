// Connection data from files you already have, read on this device and never uploaded:
// - a calendar export (.ics): who was in the room, and at what
// - an email export (.mbox or .eml, e.g. Google Takeout or Outlook): who you actually write to, how often, and when
// Each person comes back with a short story ("Met at AAFF screening, Mar 2026 · 4 meetings") and a last-contact date.
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = (t) => `${MON[new Date(t).getMonth()]} ${new Date(t).getFullYear()}`;
const BOT = /(no-?reply|donotreply|notifications?|mailer|newsletter|bounce|updates?@|news@|support@|billing@|info@|hello@|team@|alerts?@|calendar-notification|@.*(facebookmail|linkedin|github|amazon|paypal|google)\.)/i;
const MAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i;

function unfold(text) {
  return text.replace(/\r?\n[ \t]+/g, " ");
}
function addr(s) {
  // "Jane Doe <jane@x.org>, bob@y.com" -> [{name, email}]
  return (s.match(/(?:"?([^",<]*)"?\s*)?<([^>]+)>|[^\s,;<>"]+@[^\s,;<>"]+/g) || [])
    .map((part) => {
      const m = /^(?:"?([^"<]*?)"?\s*)?<([^>]+)>$/.exec(part.trim());
      const email = (m ? m[2] : part).trim().toLowerCase();
      const name = (m && m[1] ? m[1] : "").trim();
      return { email, name };
    })
    .filter((a) => MAIL.test(a.email));
}
const nameFrom = (a) => a.name && !a.name.includes("@") ? a.name : a.email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

function finish(map, selfSet, total, story) {
  const out = [];
  for (const [email, v] of map) {
    if (selfSet.has(email) || BOT.test(email)) continue;
    out.push({
      name: v.name,
      email,
      company: "",
      role: "",
      link: "",
      source: v.source,
      last: v.last,
      note: story(v),
      count: v.n,
    });
  }
  return out.sort((a, b) => b.count - a.count).slice(0, 500);
}

export function contactsFromICS(text) {
  const events = unfold(text).split(/BEGIN:VEVENT/).slice(1);
  const map = new Map();
  const seen = new Map();
  for (const ev of events) {
    const get = (k) => (new RegExp(`^${k}[^:\\n]*:(.*)$`, "m").exec(ev) || [])[1]?.trim() || "";
    const dt = /^(\d{4})(\d\d)(\d\d)/.exec(get("DTSTART"));
    const at = dt ? Date.UTC(+dt[1], +dt[2] - 1, +dt[3]) : 0;
    const title = get("SUMMARY").replace(/\\,/g, ",");
    const people = [...ev.matchAll(/^(?:ATTENDEE|ORGANIZER)([^:\n]*):mailto:(\S+)/gim)].map((m) => ({
      email: m[2].toLowerCase(),
      name: (/CN=("?)([^;":]+)\1/i.exec(m[1]) || [])[2] || "",
    }));
    for (const p of people) {
      seen.set(p.email, (seen.get(p.email) || 0) + 1);
      const v = map.get(p.email) || { name: p.name, n: 0, last: 0, title: "", source: "Calendar" };
      v.n++;
      if (p.name) v.name = v.name || p.name;
      if (at >= v.last) ((v.last = at), (v.title = title));
      map.set(p.email, v);
    }
  }
  // You are in almost every event: the most frequent address is you.
  const top = [...seen.entries()].sort((a, b) => b[1] - a[1])[0];
  const self = new Set(top && top[1] >= Math.max(3, events.length * 0.6) ? [top[0]] : []);
  for (const [e, v] of map) v.name = v.name || nameFrom({ email: e, name: "" });
  return finish(map, self, events.length, (v) => `${v.title ? `Met at ${v.title}` : "Shared events"}${v.last ? `, ${fmt(v.last)}` : ""}${v.n > 1 ? ` · ${v.n} events together` : ""}`);
}

export function contactsFromMbox(text) {
  const msgs = /^From .*\d{4}\s*$/m.test(text) ? text.split(/^From .*\d{4}\s*$/m).slice(1) : [text];
  const map = new Map();
  const seen = new Map();
  for (const m of msgs) {
    const head = unfold(m.split(/\r?\n\r?\n/)[0]);
    const h = (k) => (new RegExp(`^${k}:\\s*(.*)$`, "im").exec(head) || [])[1] || "";
    const d = Date.parse(h("Date"));
    const subj = h("Subject").slice(0, 70);
    const from = addr(h("From"));
    const all = [...from, ...addr(h("To")), ...addr(h("Cc"))];
    for (const a of all) {
      // Counting sends breaks ties: in a mailbox you are the one who writes the most.
      seen.set(a.email, (seen.get(a.email) || 0) + 1 + (from.some((f) => f.email === a.email) ? 0.01 : 0));
      const v = map.get(a.email) || { name: "", n: 0, last: 0, subj: "", source: "Email" };
      v.n++;
      if (a.name && !v.name) v.name = a.name;
      if (d && d >= v.last) ((v.last = d), (v.subj = subj));
      map.set(a.email, v);
    }
  }
  const top = [...seen.entries()].sort((a, b) => b[1] - a[1])[0];
  const self = new Set(top && top[1] >= Math.max(3, msgs.length * 0.5) ? [top[0]] : []);
  for (const [e, v] of map) v.name = v.name || nameFrom({ email: e, name: "" });
  return finish(map, self, msgs.length, (v) => `${v.n} email${v.n > 1 ? "s" : ""}${v.last ? `, last ${fmt(v.last)}` : ""}${v.subj ? ` · "${v.subj.replace(/^(re|fwd?):\s*/i, "")}"` : ""}`);
}

export const isHistoryFile = (name, text) => /\.(ics|mbox|eml)$/i.test(name) || /BEGIN:VCALENDAR/.test(text.slice(0, 300));
export function contactsFromHistory(name, text) {
  return /\.ics$/i.test(name) || /BEGIN:VCALENDAR/.test(text.slice(0, 300)) ? contactsFromICS(text) : contactsFromMbox(text);
}
