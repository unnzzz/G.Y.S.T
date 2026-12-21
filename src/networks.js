// Connect your networks. Everything here works without app keys and stays on the device:
// - LinkedIn connections (the official "Get a copy of your data" Connections.csv)
// - Contacts from Google, iPhone or Outlook (.csv or .vcf export)
// - GitHub (public profile and repos, by username)
// - Calendar feeds (.ics links, see Profile > Local calendars)
// - A link to your work
// Sign-in integrations (Google Calendar/Gmail, LinkedIn, Instagram, Eventbrite, Meetup)
// need the app's own API keys; they're listed in docs/APIS.md.
import { get, set, uid, addXP, XP } from "./store.js";
import { detect } from "./engine.js";
import { esc, glyph, toast, buzz, native } from "./ui.js";
import { guessFromEmail } from "./context.js";
import { contactsFromHistory, isHistoryFile } from "./history.js";

// Reads the device address book: the Contacts plugin in the iOS app, the Contact Picker in
// browsers that have it (Chrome on Android). Desktop browsers don't expose contacts.
export const canReadBook = () => native || (typeof navigator !== "undefined" && "contacts" in navigator && "select" in navigator.contacts);
export async function readAddressBook() {
  if (native) {
    const { Contacts } = await import("@capacitor-community/contacts");
    const perm = await Contacts.requestPermissions();
    if (perm.contacts !== "granted") throw Error("Contacts permission was not given. You can allow it in iPhone Settings → GYST.");
    const { contacts } = await Contacts.getContacts({
      projection: { name: true, emails: true, organization: true, urls: true },
    });
    return contacts.map((c) => ({
      name: c.name?.display || [c.name?.given, c.name?.family].filter(Boolean).join(" "),
      email: c.emails?.[0]?.address || "",
      company: c.organization?.company || "",
      role: c.organization?.jobTitle || "",
      link: c.urls?.[0] || "",
      source: "AddressBook",
    })).filter((c) => c.name);
  }
  const picked = await navigator.contacts.select(["name", "email"], { multiple: true });
  return picked.map((c) => ({ name: (c.name || [])[0] || "", email: (c.email || [])[0] || "", company: "", role: "", link: "", source: "AddressBook" })).filter((c) => c.name);
}

// RFC 4180-ish CSV: quotes, escaped quotes, commas and newlines inside quotes.
export function parseCSV(text) {
  const rows = [];
  let row = [],
    cell = "",
    q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') ((cell += '"'), i++);
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") (row.push(cell), (cell = ""));
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      ((row = []), (cell = ""));
    } else cell += ch;
  }
  if (cell || row.length) (row.push(cell), rows.push(row));
  return rows.filter((r) => r.some((c) => c.trim()));
}

const pick = (h, row, ...names) => {
  for (const n of names) {
    const k = h.findIndex((x) => x.trim().toLowerCase() === n);
    if (k >= 0 && row[k]?.trim()) return row[k].trim();
  }
  return "";
};

// LinkedIn and Google/Outlook CSV exports. LinkedIn puts a few note lines above the header.
export function contactsFromCSV(text, source) {
  const rows = parseCSV(text);
  const mi = rows.findIndex((r) => r.some((c) => /^conversation id$/i.test(c.trim())));
  if (mi >= 0) return contactsFromMessages(rows, mi);
  const at = rows.findIndex((r) =>
    r.some((c) => /^(first name|name|given name)$/i.test(c.trim())),
  );
  if (at < 0) return [];
  const h = rows[at];
  if (h.some((c) => /^conversation id$/i.test(c.trim()))) return contactsFromMessages(rows, at);
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return rows.slice(at + 1).map((r) => {
    const on = pick(h, r, "connected on");
    const d = on ? new Date(on) : null;
    const when = d && !isNaN(d) ? `${MON[d.getMonth()]} ${d.getFullYear()}` : "";
    const first = pick(h, r, "first name", "given name");
    const last = pick(h, r, "last name", "family name");
    return {
      name: (first + " " + last).trim() || pick(h, r, "name"),
      email: pick(
        h,
        r,
        "email address",
        "e-mail 1 - value",
        "e-mail address",
        "email",
      ),
      company: pick(
        h,
        r,
        "company",
        "organization name",
        "organization 1 - name",
      ),
      role: pick(
        h,
        r,
        "position",
        "organization title",
        "organization 1 - title",
        "job title",
      ),
      link: pick(h, r, "url", "profile url", "website 1 - value"),
      source,
      note: when ? `Connected on LinkedIn, ${when}` : "",
    };
  });
}

// LinkedIn's messages.csv: who you actually talk to, and when. Merged into people already imported.
function contactsFromMessages(rows, at) {
  const h = rows[at];
  const idx = (n) => h.findIndex((c) => c.trim().toLowerCase() === n);
  const [iF, iT, iD, iU] = [idx("from"), idx("to"), idx("date"), idx("recipient profile urls")];
  const seen = new Map();
  const msgs = rows.slice(at + 1);
  for (const r of msgs) for (const n of [r[iF], r[iT]]) if (n && !n.includes(",")) seen.set(n.trim(), (seen.get(n.trim()) || 0) + 1);
  const me = [...seen.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const by = new Map();
  for (const r of msgs) {
    const other = (r[iF]?.trim() === me ? r[iT] : r[iF])?.trim();
    if (!other || other.includes(",") || other === me) continue;
    const t = Date.parse((r[iD] || "").replace(" UTC", "Z").replace(" ", "T"));
    const v = by.get(other) || { n: 0, last: 0, link: "" };
    v.n++;
    if (t && t > v.last) v.last = t;
    if (iU >= 0 && r[iF]?.trim() === me && /^https:/.test(r[iU] || "")) v.link = r[iU].split(",")[0];
    by.set(other, v);
  }
  return [...by.entries()].map(([name, v]) => ({
    name, email: "", company: "", role: "", link: v.link, source: "LinkedIn", last: v.last,
    note: `${v.n} LinkedIn message${v.n > 1 ? "s" : ""}`, merge: true,
  }));
}

// vCard (.vcf) from iPhone, Google or Outlook.
export function contactsFromVCF(text) {
  return text
    .replace(/\r?\n[ \t]/g, "")
    .split(/BEGIN:VCARD/i)
    .slice(1)
    .map((card) => {
      const f = (k) =>
        (card.match(new RegExp(`^${k}(?:;[^:\\n]*)?:(.*)$`, "im")) ||
          [])[1]?.trim() || "";
      return {
        name:
          f("FN") || f("N").split(";").slice(0, 2).reverse().join(" ").trim(),
        email: f("EMAIL"),
        company: f("ORG").split(";")[0],
        role: f("TITLE"),
        link: f("URL"),
        source: "Contacts",
      };
    });
}

// Add contacts to People. Skips duplicates by email or name. Flags people in your field.
export function importContacts(list, source, domain) {
  const s = get();
  const goalDomain = domain || s.profile.domain;
  const have = new Set(
    s.people
      .flatMap((p) => [p.email?.toLowerCase(), p.name.toLowerCase()])
      .filter(Boolean),
  );
  const merged = new Set();
  set((st) => {
    for (const c of list) {
      if (!c.merge) continue;
      const p = st.people.find((x) => x.name.toLowerCase() === c.name.toLowerCase());
      if (!p) continue;
      if (c.last && (!p.lastContact || c.last > p.lastContact)) p.lastContact = c.last;
      p.story = [p.story, c.note].filter(Boolean).join(" · ");
      if (!p.link && c.link) p.link = c.link;
      merged.add(c.name);
    }
  });
  const fresh = list
    .filter((c) => !merged.has(c.name))
    .filter((c) => c.name && c.name.length < 80)
    .filter(
      (c) =>
        !have.has(c.name.toLowerCase()) &&
        !(c.email && have.has(c.email.toLowerCase())),
    )
    .slice(0, 2000)
    .map((c) => {
      // No typing needed: a work or school email already says where they are.
      const g = !c.company && !c.role ? guessFromEmail(c.email) : null;
      if (g) c = { ...c, company: g.org };
      const inField =
        goalDomain !== "general" &&
        detect(`${c.role} ${c.company}`).domain === goalDomain;
      return {
        how: g ? g.kind : "",
        guessed: !!g,
        id: uid(),
        name: c.name,
        role: g ? `Works at ${g.org}` : [c.role, c.company].filter(Boolean).join(" at "),
        where: source,
        hook: "",
        link: /^https:\/\//.test(c.link) ? c.link : "",
        email: /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(c.email) ? c.email : "",
        lastContact: c.last || null,
        story: c.note || "",
        addedAt: Date.now(),
        warmth: 1,
        imported: source,
        inField,
      };
    });
  const inField = fresh.filter((p) => p.inField).length;
  set((st) => {
    st.people.push(...fresh);
    st.networks = {
      ...(st.networks || {}),
      [source]: { at: Date.now(), count: fresh.length },
    };
    if (inField && !st.profile.circle.includes("peers"))
      st.profile.circle = [...st.profile.circle, "peers"];
    if (fresh.length) addXP(st, XP.person);
  });
  return { added: fresh.length, inField, merged: merged.size };
}

// GitHub: public profile and top repos tell Clover what you've already shipped.
export async function connectGitHub(username) {
  const u = String(username || "")
    .trim()
    .replace(/^@/, "")
    .replace(/^https:\/\/github\.com\//, "")
    .split("/")[0];
  if (!/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(u))
    throw Error("That doesn't look like a GitHub username.");
  const [profile, repos] = await Promise.all([
    fetch(`https://api.github.com/users/${u}`).then((r) =>
      r.ok ? r.json() : Promise.reject(Error("GitHub user not found.")),
    ),
    fetch(
      `https://api.github.com/users/${u}/repos?sort=updated&per_page=10`,
    ).then((r) => (r.ok ? r.json() : [])),
  ]);
  const top = repos
    .filter((r) => !r.fork)
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, 5)
    .map((r) => ({
      name: r.name,
      url: r.html_url,
      stars: r.stargazers_count,
      desc: r.description || "",
    }));
  set((s) => {
    s.networks = {
      ...(s.networks || {}),
      GitHub: {
        at: Date.now(),
        user: u,
        url: profile.html_url,
        repos: top,
        followers: profile.followers,
      },
    };
    if (
      top.length &&
      s.profile.domain === "tech" &&
      !s.profile.done.includes("m0")
    )
      s.profile.done = [...s.profile.done, "m0"]; // shipped a side project
  });
  return { user: u, repos: top.length };
}

export const NETWORKS = [
  {
    id: "LinkedIn",
    icon: "in",
    label: "LinkedIn connections",
    how: "LinkedIn → Settings → Data privacy → Get a copy of your data → pick Connections and Messages. Upload Connections.csv and messages.csv together: you get who they are and when you last spoke.",
    help: "https://www.linkedin.com/mypreferences/d/download-my-data",
    accept: ".csv",
    kind: "file",
  },
  {
    id: "AddressBook",
    icon: "addressbook",
    label: "Your address book",
    how: "Pick people straight from your phone's contacts. Nothing leaves your device.",
    kind: "book",
  },
  {
    id: "History",
    icon: "calendar",
    label: "Calendar or email history",
    how: "Best for how you know people. Upload a calendar (.ics) or email export (.mbox, e.g. Google Takeout). Read on your device only.",
    help: "https://takeout.google.com/",
    accept: ".ics,.mbox,.eml",
    kind: "file",
  },
  {
    id: "Contacts",
    icon: "users",
    label: "Google, iCloud or Outlook contacts file",
    how: "Export from Google Contacts (CSV), iPhone (vCard) or Outlook (CSV).",
    help: "https://contacts.google.com/",
    accept: ".csv,.vcf",
    kind: "file",
  },
  {
    id: "GitHub",
    icon: "code",
    label: "GitHub",
    how: "Your public repos tell Clover what you've shipped.",
    kind: "github",
  },
];
export const NEEDS_KEYS = [
  "Google Calendar & Gmail",
  "LinkedIn sign-in",
  "Instagram",
  "Eventbrite",
  "Meetup",
];

export async function readFile(file) {
  const text = await file.text();
  if (isHistoryFile(file.name, text)) return contactsFromHistory(file.name, text);
  return /\.vcf$/i.test(file.name) || /BEGIN:VCARD/i.test(text.slice(0, 200))
    ? contactsFromVCF(text)
    : contactsFromCSV(text, "");
}

// ---------- UI shared by onboarding and Profile ----------

const status = (n) => {
  const c = get().networks?.[n.id];
  if (n.kind === "feeds") {
    const f = get().profile.feeds?.length || 0;
    return f ? `${f} connected` : "";
  }
  if (!c) return "";
  if (n.id === "GitHub") return `@${esc(c.user)} · ${c.repos.length} repos`;
  return `${c.count} people`;
};

// GitHub is for people who ship code; everyone else never sees it.
const DEV = new Set(["tech", "design", "founder", "builder", "job"]);
const visible = (n) => n.id !== "GitHub" || DEV.has(get().profile.domain) || get().networks?.GitHub;

export function networkRows({ compact = false } = {}) {
  return `<div class="nets">${NETWORKS.filter(visible).map(
    (n) => `<div class="net ${status(n) ? "on" : ""}" data-net="${n.id}">
      <span class="netIc">${n.icon === "in" ? "in" : glyph(n.icon)}</span>
      <div class="netTx"><b>${esc(n.label)}</b><small class="st">${status(n) || esc(n.how)}</small>
      ${n.kind === "github" ? `<div class="ghRow"><input class="ghIn" placeholder="GitHub username" autocomplete="off" value="${esc(get().networks?.GitHub?.user || "")}"><button class="pill ghGo">Connect</button></div>` : ""}</div>
      ${n.kind === "book" ? (canReadBook() ? `<button class="pill bookBtn">${status(n) ? "Pick more" : "Pick contacts"}</button>` : `<small class="bookNa">On a computer, export a contacts file below. The iPhone app and Chrome on Android can pick directly.</small>`) : ""}
      ${n.kind === "file" ? `<label class="pill fileBtn">${status(n) ? "Add more" : "Upload"}<input type="file" accept="${n.accept}" multiple hidden></label>${compact ? "" : `<button class="textBtn helpBtn" data-help="${n.help}">How</button>`}` : ""}
    </div>`,
  ).join("")}</div>
  ${compact ? "" : `<p class="tiny">Imports stay on this device.</p>`}`;
}

export function wireNetworks(
  el,
  onChange = () => {},
  openLink = (u) => window.open(u, "_blank"),
  domain = null,
) {
  el.querySelectorAll(".net").forEach((row) => {
    const n = NETWORKS.find((x) => x.id === row.dataset.net);
    const st = row.querySelector(".st");
    const file = row.querySelector("input[type=file]");
    if (file)
      file.onchange = async () => {
        const fs = [...file.files];
        if (!fs.length) return;
        st.textContent = "Reading…";
        try {
          let r = { added: 0, inField: 0, merged: 0 };
          // Connections first, so messages and calendars can merge into them.
          for (const f of fs.sort((a, b) => /messag/i.test(a.name) - /messag/i.test(b.name))) {
            const x = importContacts(await readFile(f), n.id, domain);
            r = { added: r.added + x.added, inField: r.inField + x.inField, merged: r.merged + x.merged };
          }
          buzz("success");
          st.textContent = `${r.added} people added${r.merged ? ` · ${r.merged} updated` : ""}${r.inField ? ` · ${r.inField} in your field` : ""}`;
          row.classList.add("on");
          toast(
            r.inField
              ? `${r.inField} people in your network already work in your field`
              : `${r.added} people added to your constellation`,
            "good",
          );
          onChange(r);
        } catch {
          st.textContent =
            "Couldn't read that file. Try the CSV or vCard export.";
        }
      };
    const book = row.querySelector(".bookBtn");
    if (book)
      book.onclick = async () => {
        st.textContent = "Opening your contacts…";
        try {
          const r = importContacts(await readAddressBook(), n.id, domain);
          buzz("success");
          st.textContent = `${r.added} people added${r.inField ? ` · ${r.inField} in your field` : ""}`;
          row.classList.add("on");
          onChange(r);
        } catch (e) {
          st.textContent = e.message || "Couldn't open contacts.";
        }
      };
    const help = row.querySelector(".helpBtn");
    if (help) help.onclick = () => openLink(help.dataset.help);
    const go = row.querySelector(".ghGo");
    if (go)
      go.onclick = async () => {
        st.textContent = "Connecting…";
        try {
          const r = await connectGitHub(row.querySelector(".ghIn").value);
          st.textContent = `@${r.user} · ${r.repos} repos`;
          row.classList.add("on");
          buzz("success");
          onChange(r);
        } catch (e) {
          st.textContent = e.message || "Couldn't reach GitHub.";
        }
      };
  });
}
