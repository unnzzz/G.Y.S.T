import { saveResource, isSaved } from "./saved.js";
// The concrete part of a quest: who, where, when, tickets and links.
// Event data comes from the live feeds. Named people and places come from Clover's
// scout (web search, server side); every card keeps the page it came from.
// Without AI, the quest still gets precise search links built from the quest and city.
import { testQuest } from "./library.js";
import { get, set } from "./store.js";
import {
  esc,
  icon,
  $$,
  openLink,
  calendarLink,
  mailLink,
  sendMail,
  toast,
  buzz,
} from "./ui.js";
import { aiStatus, apiBase } from "./clover.js";
import { milestonesFor } from "./engine.js";

const host = (u) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};
const mapUrl = (q) =>
  "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);
const when = (date, time) => {
  if (!date) return "";
  const d = new Date(date.length === 10 ? date + "T12:00:00" : date);
  const day = d.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const t =
    time ||
    (date.length > 10
      ? d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
      : "");
  return t ? `${day} · ${t}` : day;
};
const btn = (attrs, ic, label) =>
  `<button class="pill" ${attrs}>${icon(ic)} ${esc(label)}</button>`;
const link = (url, ic, label) =>
  url ? btn(`data-href="${esc(url)}"`, ic, label) : "";
const mail = (to, subject, body, label = "Email") =>
  to
    ? btn(
        `data-mail="${esc(to)}" data-subject="${esc(subject)}" data-body="${esc(body)}"`,
        "mail",
        label,
      )
    : "";
const cal = (title, start, place) =>
  start
    ? btn(
        `data-cal="${esc(JSON.stringify({ title, start, place }))}"`,
        "calendar",
        "Add to calendar",
      )
    : "";
// Shows whether Clover re-opened the cited page and found these details on it.
const src = (u, x = {}) => {
  if (!u) return "";
  const a = `<a class="src" data-href="${esc(u)}" role="link" tabindex="0">${esc(host(u))}</a>`;
  if (x.verified)
    return `<p class="vfy ok">${icon("check")} Checked on ${a}${x.checked?.length ? `: ${esc(x.checked.join(", "))} match` : ""}</p>`;
  if (x.verified === false)
    return `<p class="vfy">Couldn't open ${a} to double-check. Confirm before you go.</p>`;
  return `<p class="vfy">Source: ${a}</p>`;
};

function eventCard(q) {
  if (!(q.date || q.eventDate) || !q.source) return "";
  q = { ...q, date: q.date || q.eventDate };
  const where = q.address || q.place;
  const price = q.priceText || q.price;
  const o = q.organizer;
  const first = get().profile.name || "";
  return `<section class="spec">
    <h4 class="mini">The details</h4>
    <dl class="facts">
      <div><dt>${icon("calendar")} When</dt><dd>${esc(when(q.date, q.time))}</dd></div>
      ${where ? `<div><dt>${icon("pin")} Where</dt><dd>${esc(where)}</dd></div>` : ""}
      ${price ? `<div><dt>${icon("ticket")} Price</dt><dd>${esc(price)}</dd></div>` : ""}
      ${o ? `<div><dt>${icon("people")} Organiser</dt><dd>${esc(o.name || "")}${o.email ? ` <span class="em">${esc(o.email)}</span>` : ""}</dd></div>` : ""}
    </dl>
    <div class="acts">
      ${link(q.ticketUrl || q.url, "link", price === "Free" ? "RSVP" : q.ticketUrl ? "Get tickets" : "Open listing")}
      ${where ? link(q.mapUrl || mapUrl(where), "pin", "Directions") : ""}
      ${cal(q.title.replace(/^Go to /, ""), q.date, where || "")}
      ${o?.email ? mail(o.email, `Coming to ${q.title.replace(/^Go to /, "")}`, `Hi ${o.name ? o.name.split(" ")[0] : "there"},\n\nI'm planning to come to ${q.title.replace(/^Go to /, "")}. ${get().profile.goal ? `I'm working on ${get().profile.goal.toLowerCase()}, so ` : ""}I'd love to say hello on the night.\n\n${first}`, "Email organiser") : ""}
    </div>
    <p class="tiny">From ${esc(q.source)}. Check the listing before you go.</p>
  </section>`;
}

function personCard(p, q) {
  if (!p) return "";
  return `<section class="spec">
    <h4 class="mini">Who</h4>
    <div class="who"><span class="pAv">${esc(p.name[0])}</span><div><b>${esc(p.name)}</b><small>${esc([p.role, p.where].filter(Boolean).join(" · "))}</small>${p.email ? `<small class="em">${esc(p.email)}</small>` : ""}</div></div>
    <div class="acts">${mail(p.email, q.title, q.draft || "")}${link(p.link, "link", "Profile")}</div>
  </section>`;
}

function scoutCards(sc, q) {
  const first = get().profile.name || "";
  const people = sc.people.length
    ? `<h4 class="mini">Who to meet</h4>${sc.people
        .map(
          (p) => `<article class="card who">
        <span class="pAv">${esc(p.name[0])}</span>
        <div><b>${esc(p.name)}</b><small>${esc([p.role, p.org].filter(Boolean).join(" · "))}</small><p>${esc(p.why)}</p>${p.email ? `<small class="em">${esc(p.email)}</small>` : ""}
        <div class="acts">${link(p.profileUrl, "link", "Profile")}${mail(p.email, sc.draft?.subject || q.title, sc.draft?.to === p.name ? sc.draft.body : `Hi ${p.name.split(" ")[0]},\n\n\n\n${first}`)}${p.profileUrl ? "" : ""}</div>${src(p.sourceUrl, p)}</div>
      </article>`,
        )
        .join("")}`
    : "";
  const places = sc.places.length
    ? `<h4 class="mini">Where to go</h4>${sc.places
        .map(
          (p) => `<article class="card">
        <div><b>${esc(p.name)}</b><small>${esc(p.address)}</small>${p.hours ? `<small>${esc(p.hours)}</small>` : ""}<p>${esc(p.why)}</p>
        <div class="acts">${link(mapUrl(p.name + ", " + p.address), "pin", "Directions")}${link(p.url, "link", "Website")}</div>${src(p.sourceUrl, p)}</div>
      </article>`,
        )
        .join("")}`
    : "";
  const events = sc.events.length
    ? `<h4 class="mini">Coming up</h4>${sc.events
        .map(
          (e) => `<article class="card">
        <div><b>${esc(e.title)}</b><small>${esc(when(e.date, e.time))}</small><small>${esc([e.venue, e.address].filter(Boolean).join(", "))}</small><small class="price">${esc(e.price)}</small>
        <div class="acts">${link(e.ticketUrl, "link", /free/i.test(e.price) ? "RSVP" : "Tickets")}${link(mapUrl(e.venue + ", " + e.address), "pin", "Directions")}${cal(e.title, e.date, e.venue + ", " + e.address)}</div>${src(e.sourceUrl, e)}</div>
      </article>`,
        )
        .join("")}`
    : "";
  if (!people && !places && !events)
    return `<p class="tiny">Clover couldn't find anything specific it could verify for this one. Try the search links below.</p>`;
  return people + places + events;
}

function searchLinks(q) {
  const p = get().profile;
  const city = p.city || "";
  const topic = q.title.replace(/^(Go to|Apply:)\s*/i, "");
  const goal = p.goal || topic;
  const links = [
    [
      "Events near you",
      `https://www.eventbrite.com/d/${encodeURIComponent(city || "online")}/${encodeURIComponent(goal.split(" ").slice(-2).join("-"))}/`,
    ],
    [
      "Meetup groups",
      `https://www.meetup.com/find/?keywords=${encodeURIComponent(goal)}&location=${encodeURIComponent(city)}`,
    ],
    [
      "People in this field",
      `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(goal + " " + city)}`,
    ],
    [
      "Search this quest",
      `https://www.google.com/search?q=${encodeURIComponent(topic + " " + city)}`,
    ],
  ];
  return `<div class="acts wrap">${links.map(([l, u]) => link(u, "link", l)).join("")}</div>`;
}

// The researched item itself: its name, the deadline, and the exact page to act on.
function researchedCard(q) {
  const r = q.researched;
  if (!r) return "";
  const due = q.deadline ? new Date(q.deadline + "T12:00:00") : null;
  const day = q.date || q.eventDate;
  return `<section class="spec">
    <h4 class="mini">The exact thing</h4>
    <dl class="facts">
      <div><dt>${icon("target")} What</dt><dd>${esc(r.name)}${q.person?.role ? ` · ${esc(q.person.role)}` : r.org && r.org !== r.name ? ` · ${esc(r.org)}` : ""}</dd></div>
      ${day ? `<div><dt>${icon("calendar")} When</dt><dd>${esc(when(day, q.time))}</dd></div>` : ""}
      ${q.address ? `<div><dt>${icon("pin")} Where</dt><dd>${esc(q.address)}</dd></div>` : ""}
      ${q.priceText ? `<div><dt>${icon("ticket")} Price</dt><dd>${esc(q.priceText)}</dd></div>` : ""}
      ${due ? `<div><dt>${icon("calendar")} Deadline</dt><dd>${esc(due.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" }))}</dd></div>` : ""}
      ${q.organizer?.email ? `<div><dt>${icon("mail")} Contact</dt><dd><span class="em">${esc(q.organizer.email)}</span></dd></div>` : ""}
    </dl>
    <div class="acts">
      ${link(q.url, "link", r.kind === "event" ? (/free/i.test(q.priceText || "") ? "RSVP" : q.priceText ? "Get tickets" : "Event page") : r.kind === "community" ? "Join" : r.kind === "person" ? "Their page" : "Open the application")}
      ${day ? cal(r.name, day, q.address || "") : ""}
      ${q.address ? link(mapUrl(q.address), "pin", "Directions") : ""}
      ${due ? cal(`Deadline: ${r.name}`, q.deadline, "") : ""}
      ${q.organizer?.email ? mail(q.organizer.email, r.name, q.draft || "", "Email them") : ""}
    </div>
    ${src(q.url, { verified: q.verified, checked: [] })}
  </section>`;
}

export function renderSpecifics(q, person) {
  const sc = q.scout;
  // Every quest with a page can be saved for later, straight from the quest.
  const saveBtn = q.url ? `<button class="pill" data-qsave>${icon(isSaved(q.url) ? "check" : "plus")} ${isSaved(q.url) ? "Saved" : "Save for later"}</button>` : "";
  // Implementation intentions (Gollwitzer): deciding when and where makes people far more likely to follow through.
  const ii = q.status === "open" ? `<section class="spec iiSpec"><h4 class="mini">When and where will you do it?</h4>
    <div class="chips">${["This morning", "At lunch", "After work", "Tonight", "This weekend"].map((w) => `<button type="button" class="chip ${q.ii?.when === w ? "on" : ""}" data-iiw="${w}" aria-pressed="${q.ii?.when === w}">${w}</button>`).join("")}</div>
    <label class="field"><input id="iiWhere" maxlength="80" placeholder="Where? e.g. at my desk, the library, the venue" value="${esc(q.ii?.where || "")}"></label>
    <p class="tiny">People who decide when and where are much more likely to follow through.</p></section>` : "";
  return `<div class="specifics">
    ${saveBtn ? `<div class="specBtns qSaveRow">${saveBtn}</div>` : ""}
    ${ii}
    ${researchedCard(q)}
    ${q.researched ? "" : eventCard(q)}
    ${personCard(person, q)}
    <section class="spec scout" id="scout">
      ${
        sc
          ? scoutCards(sc, q)
          : `${q.sample ? `<p class="sampleNote"><b>Sample</b> Example people and venues to show how a quest looks. Real quests use live listings and Clover's sourced search.</p>${scoutCards(q.sample, q)}` : ""}<div class="scouting" hidden><div class="dots"><i></i><i></i><i></i></div><span>Clover is finding real people, places and tickets${get().profile.city ? " in " + esc(get().profile.city) : ""}…</span></div>
      <div class="scoutOff" hidden></div>`
      }
    </section>
  </div>`;
}

export function wireSpecifics(el, id) {
  const q = get().quests[id];
  el.querySelectorAll("[data-iiw]").forEach((b) => (b.onclick = () => {
    set((s) => void (s.quests[id].ii = { ...(s.quests[id].ii || {}), when: b.dataset.iiw }));
    el.querySelectorAll("[data-iiw]").forEach((x) => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
    buzz("light");
  }));
  const iw = el.querySelector("#iiWhere");
  if (iw) iw.onchange = () => set((s) => void (s.quests[id].ii = { ...(s.quests[id].ii || {}), where: iw.value.trim() }));
  const sv = el.querySelector("[data-qsave]");
  if (sv)
    sv.onclick = () => {
      if (isSaved(q.url)) return toast("Already in Saved");
      saveResource({ url: q.url, title: q.researched?.name || q.title, from: id });
      sv.innerHTML = `${icon("check")} Saved`;
      buzz("success");
    };
  el.addEventListener("click", (e) => {
    const t = e.target.closest("[data-href],[data-mail],[data-cal]");
    if (!t || !el.contains(t)) return;
    buzz("light");
    if (t.dataset.href) return openLink(t.dataset.href);
    if (t.dataset.mail)
      return sendMail(
        t.dataset.mail,
        t.dataset.subject,
        t.dataset.body,
      );
    const c = JSON.parse(t.dataset.cal);
    // Connected to Google: put it straight into the calendar.
    if (get().profile.google)
      return import("./google.js")
        .then((m) => m.addToGoogleCalendar({ title: c.title, date: String(c.start).slice(0, 10), time: q?.time, place: c.place, url: q?.url }))
        .then(() => toast("Added to your Google Calendar", "good"))
        .catch(() => openLink(calendarLink({ title: c.title, details: "From GYST", start: c.start, place: c.place })));
    openLink(
      calendarLink({
        title: c.title,
        details: "From GYST",
        start: c.start,
        place: c.place,
      }),
    );
  });
  $$("[data-test3]", el).forEach((b) => (b.onclick = () => (testQuest(get().quests[id]), (b.disabled = true))));
  if (q.scout) return;
  const box = $$("#scout", el)[0];
  if (!box) return;
  aiStatus().then((ok) => {
    if (!ok) return ($$(".scoutOff", box)[0].hidden = false);
    $$(".scouting", box)[0].hidden = false;
    scoutQuest(id)
      .then((sc) => {
        if (!sc) throw Error();
        if (box.isConnected) box.innerHTML = scoutCards(sc, get().quests[id]);
      })
      .catch(() => {
        $$(".scouting", box)[0].hidden = true;
        $$(".scoutOff", box)[0].hidden = false;
      });
  });
}

const inflight = {};
export function scoutQuest(id) {
  const q = get().quests[id];
  if (!q || q.scout) return Promise.resolve(q?.scout);
  if (inflight[id]) return inflight[id];
  const p = get().profile;
  inflight[id] = fetch(apiBase() + "/api/scout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      quest: { title: q.title, why: q.why, kind: q.kind },
      profile: {
        name: p.name,
        goal: p.goal,
        city: p.city,
        doneText: milestonesFor(p.domain)
          .filter((m) => (p.done || []).includes(m.id))
          .map((m) => m.done),
      },
    }),
    signal: AbortSignal.timeout(90000),
  })
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => {
      const sc = j?.scout;
      if (!sc) return null;
      set((s) => {
        const qq = s.quests[id];
        if (!qq) return;
        qq.scout = sc;
        // Clover's steps name real people and places, so they replace the generic ones.
        if (sc.steps?.length && !qq.source) {
          qq.steps = sc.steps;
          qq.done = [];
        }
        if (!qq.draft && sc.draft?.body) qq.draft = sc.draft.body;
      });
      toast("Clover found specifics for “" + esc(q.title) + "”", "good");
      return sc;
    })
    .finally(() => delete inflight[id]);
  return inflight[id];
}
