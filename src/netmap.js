// People as a map instead of a list. You are in the middle. Closer in means they could help with your
// goal (or you're close). Each wedge is how you know them. Around the edge are the organisations
// your people work at: that is the honest "connections of connections" view. It only shows what you
// imported or told us. LinkedIn does not share who your contacts know, so the next step is always
// "ask the person you know there for an intro".
import { get } from "./store.js";
import { esc, icon, sheet, toast, buzz, sendMail, $, $$ } from "./ui.js";
import { HOW } from "./context.js";
import { openPerson } from "./views.js";

const C = 180;
const MAX = 36;
const COLORS = {
  school: "#8f6ee0",
  work: "#5a6bd6",
  friend: "#d6456b",
  family: "#e08a00",
  event: "#2f9e6b",
  online: "#19a3c4",
  fof: "#b8892b",
  local: "#6f8f2e",
  "": "#8f9be6",
};
export const orgOf = (p) => {
  const m = String(p.role || "").match(/ at (.+)$/i);
  return (m ? m[1] : p.org || "").trim();
};
const helps = (p) => (p.help && p.help !== "none") || (p.warmth || 1) >= 4;
const pt = (r, deg) => [C + r * Math.cos((deg * Math.PI) / 180), C + r * Math.sin((deg * Math.PI) / 180)];

export function orgsOf(people) {
  const m = new Map();
  for (const p of people) {
    const o = orgOf(p);
    if (o) (m.get(o) || m.set(o, []).get(o)).push(p);
  }
  return [...m.entries()]
    .map(([name, ps]) => ({ name, people: ps, field: ps.some((p) => p.inField) }))
    .sort((a, b) => Number(b.field) - Number(a.field) || b.people.length - a.people.length);
}

export function peopleMapHTML(all, shown) {
  const people = shown.slice(0, MAX);
  const groups = [...HOW.map(([k, l]) => ({ k, l, items: [] })), { k: "", l: "Not sorted yet", items: [] }];
  for (const p of people) (groups.find((g) => g.k === (p.how || "")) || groups.at(-1)).items.push(p);
  const used = groups.filter((g) => g.items.length);
  const weight = used.reduce((n, g) => n + Math.max(2, g.items.length), 0) || 1;
  let a0 = -90;
  const pos = new Map();
  const wedges = [];
  for (const g of used) {
    const span = (Math.max(2, g.items.length) / weight) * 360;
    g.items.forEach((p, i) => {
      const deg = a0 + (span * (i + 0.5)) / g.items.length;
      const r = helps(p) ? 72 : i % 2 ? 118 : 104;
      pos.set(p.id, [...pt(r, deg), deg]);
    });
    wedges.push({ g, from: a0, to: a0 + span });
    a0 += span;
  }
  const orgs = orgsOf(people).slice(0, 7);
  const orgPos = orgs.map((o, i) => {
    const degs = o.people.map((p) => pos.get(p.id)?.[2]).filter((x) => x !== undefined);
    const deg = degs.length ? degs.reduce((n, x) => n + x, 0) / degs.length : -90 + (i * 360) / orgs.length;
    return { o, xy: pt(160, deg) };
  });
  const lines = orgPos
    .flatMap(({ o, xy }) => o.people.filter((p) => pos.has(p.id)).map((p) => `<line x1="${pos.get(p.id)[0].toFixed(1)}" y1="${pos.get(p.id)[1].toFixed(1)}" x2="${xy[0].toFixed(1)}" y2="${xy[1].toFixed(1)}"/>`))
    .join("");
  const sep = wedges
    .map(({ from }) => {
      const [x, y] = pt(132, from);
      return `<line x1="${C}" y1="${C}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`;
    })
    .join("");
  const nodes = people
    .map((p) => {
      const [x, y] = pos.get(p.id);
      const r = 7 + (p.warmth || 1) * 1.3;
      const due = p.lastContact ? false : true;
      return `<g class="nd ${p.inField ? "field" : ""} ${due ? "new" : ""}" data-p="${p.id}" tabindex="0" role="button" aria-label="${esc(p.name)}${p.role ? ", " + esc(p.role) : ""}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="${r.toFixed(1)}" fill="${COLORS[p.how || ""] || COLORS[""]}"/><text y="3.5">${esc(p.name[0])}</text><text class="nlab" y="${(r + 10).toFixed(1)}">${esc(p.name.split(" ")[0].slice(0, 9))}</text><title>${esc(p.name)}${p.role ? ", " + esc(p.role) : ""}</title></g>`;
    })
    .join("");
  const og = orgPos
    .map(({ o, xy }) => `<g class="og ${o.field ? "field" : ""}" data-org="${esc(o.name)}" tabindex="0" role="button" aria-label="${esc(o.name)}, ${o.people.length} you know" transform="translate(${xy[0].toFixed(1)} ${xy[1].toFixed(1)})"><rect x="-12" y="-12" width="24" height="24" rx="8"/><text y="4">${o.people.length}</text><text class="olab" y="${xy[1] > 2 * C - 44 ? -16 : 25}" ${xy[0] < 70 ? 'x="-12" style="text-anchor:start"' : xy[0] > 2 * C - 70 ? 'x="12" style="text-anchor:end"' : ""}>${esc(o.name.slice(0, 11))}</text><title>${esc(o.name)}</title></g>`)
    .join("");
  const warm = orgs.filter((o) => o.field).slice(0, 3);
  return `<section class="netWrap">
    <svg class="netMap" viewBox="0 0 360 360" role="group" aria-label="Your network map">
      <circle class="ring" cx="${C}" cy="${C}" r="72"/><circle class="ring" cx="${C}" cy="${C}" r="118"/><circle class="ring out" cx="${C}" cy="${C}" r="160"/>
      <g class="sep">${sep}</g><g class="links">${lines}</g>${og}${nodes}
      <g class="meNode"><circle cx="${C}" cy="${C}" r="24"/><text x="${C}" y="${C + 4}">You</text></g>
    </svg>
    <div class="mapKey">
      <span><i class="k in"></i>Close in: could help, or you're close</span><span><i class="k mid"></i>Everyone else you know</span><span><i class="k org"></i>Square = a place your people work, with how many you know there</span>
    </div>
    <div class="mapLegend">${used.map((x) => `<span><i style="background:${COLORS[x.k]}"></i>${esc(x.l)} ${x.items.length}</span>`).join("")}</div>
    ${all.length > MAX ? `<p class="tiny center">Showing the ${MAX} closest of ${shown.length}. Use the filters or search to pick who to see.</p>` : ""}
    ${warm.length ? `<div class="card warmPaths"><h3>Warm paths in</h3><p class="sub">People you know already work at these places in your field. Ask them for an intro.</p>${warm.map((o) => `<button class="wp" data-org="${esc(o.name)}"><span class="wpI">${icon("link")}</span><span><b>${esc(o.name)}</b><small>You know ${o.people.map((p) => esc(p.name.split(" ")[0])).join(", ")}</small></span>${icon("chevron")}</button>`).join("")}</div>` : ""}
    <p class="tiny center">Second-degree links only show what you've imported or told me. LinkedIn doesn't share who your contacts know, so the way in is a polite intro request.</p>
  </section>`;
}

export function wirePeopleMap(v) {
  $$(".nd", v).forEach((g) => {
    const open = () => openPerson(g.dataset.p);
    g.onclick = open;
    g.onkeydown = (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), open());
  });
  $$("[data-org]", v).forEach((g) => {
    const open = () => openOrg(g.dataset.org);
    g.onclick = open;
    g.onkeydown = (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), open());
  });
}

const introDraft = (p, org) => {
  const s = get();
  const goal = (s.profile.goal || "my next project").replace(/^./, (c) => c.toLowerCase());
  return `Hi ${p.name.split(" ")[0]},\n\nI'm working on ${goal}. I saw you're at ${org}. Is there someone there you'd point me to? Even a name helps, and I'm happy to keep it short.\n\nThanks,\n${s.profile.name || ""}`;
};

function openOrg(name) {
  const people = get().people.filter((p) => orgOf(p) === name);
  const { el } = sheet(`<div class="formSheet orgSheet"><p class="eyebrow">${icon("link")} Way in</p><h2>${esc(name)}</h2>
    <p class="sub">You know ${people.length} ${people.length === 1 ? "person" : "people"} here. The best way in is a warm intro from one of them.</p>
    ${people.map((p) => `<div class="orgP"><button class="pmain" data-p="${p.id}"><span class="pAv ${p.inField ? "field" : ""}">${esc(p.name[0])}</span><span class="pt"><b>${esc(p.name)}</b><small>${esc(p.role || "")}</small></span></button>
      <details><summary>Ask ${esc(p.name.split(" ")[0])} for an intro</summary><textarea rows="6" data-d="${p.id}">${esc(introDraft(p, name))}</textarea>
      <div class="dActs"><button class="pill" data-copy="${p.id}">${icon("copy")} Copy</button>${p.email ? `<button class="pill" data-mail="${p.id}">${icon("mail")} Open in mail</button>` : ""}</div></details></div>`).join("")}
    <p class="tiny">You always press send. One polite ask per person.</p></div>`, { tall: true });
  $$("[data-p]", el).forEach((b) => (b.onclick = () => openPerson(b.dataset.p)));
  $$("[data-copy]", el).forEach((b) => (b.onclick = async () => {
    try {
      await navigator.clipboard.writeText($(`[data-d="${b.dataset.copy}"]`, el).value);
      toast("Draft copied", "good");
    } catch {
      toast("Select the text to copy it");
    }
  }));
  $$("[data-mail]", el).forEach((b) => (b.onclick = () => {
    const p = people.find((x) => x.id === b.dataset.mail);
    buzz("light");
    sendMail(p.email, `Quick question about ${name}`, $(`[data-d="${p.id}"]`, el).value);
  }));
}
