// Finding people and contacts across every channel the server can reach.
// - lookupBlock(p): "Find their contact" inside a person's sheet.
// - discoverBlock(): "People in your field near you" on the People tab.
// - channelsBlock(): the full channel list for Settings → Connections.
// Nothing is invented: each result links to the public page it came from, and emails show how they were checked.
import { get, set, uid } from "./store.js";
import { esc, icon, $, $$, toast, buzz, openLink } from "./ui.js";
import { apiBase, aiStatus } from "./clover.js";
import { detect } from "./engine.js";

const CHECK = {
  deliverable: ["ok", "Mailbox confirmed"],
  mail_server: ["ok", "Mail server checked"],
  risky: ["warn", "Can't confirm mailbox"],
  unchecked: ["warn", "Mail server not checked"],
};
export const emailBadge = (c) =>
  c && CHECK[c.status] ? `<span class="mailChk ${CHECK[c.status][0]}">${icon("check")} ${esc(c.note || CHECK[c.status][1])}</span>` : "";

const host = (u) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

function resultCard(r, actions) {
  return `<article class="fCard">
    <span class="pAv">${esc((r.name || "?")[0])}</span>
    <div class="fBody">
      <b>${esc(r.name)}</b>${r.match === "strong" ? `<span class="mTag">Strong match</span>` : r.match === "name" ? `<span class="mTag soft">Name match</span>` : ""}
      <small>${esc([r.role, r.org, r.location].filter(Boolean).join(" · ").slice(0, 160))}</small>
      ${r.email ? `<small class="em">${esc(r.email)} ${emailBadge(r.emailCheck)}</small>` : ""}
      <small class="fSrc">${esc(r.source)} · <a data-href="${esc(r.sourceUrl || r.url)}" role="link" tabindex="0">${esc(host(r.sourceUrl || r.url))}</a>${r.why ? ` · ${esc(r.why)}` : ""}</small>
      <div class="acts">${actions}</div>
    </div>
  </article>`;
}

// Links that work with no server: they open the user's own signed-in LinkedIn, Google and so on.
export function manualLinks(name, extra = "") {
  const q = encodeURIComponent(`${name} ${extra}`.trim());
  return [
    ["LinkedIn", `https://www.linkedin.com/search/results/people/?keywords=${q}`],
    ["Google", `https://www.google.com/search?q=${encodeURIComponent(`"${name}" ${extra}`.trim())}`],
    ["GitHub", `https://github.com/search?type=users&q=${encodeURIComponent(name)}`],
    ["Bluesky", `https://bsky.app/search?q=${q}`],
    ["ORCID", `https://orcid.org/orcid-search/search?searchQuery=${q}`],
    ["Instagram", `https://www.google.com/search?q=${encodeURIComponent(`site:instagram.com "${name}" ${extra}`.trim())}`],
  ]
    .map(([l, u]) => `<button class="pill sm" data-href="${esc(u)}">${l}</button>`)
    .join("");
}

function wireHrefs(el) {
  $$("[data-href]", el).forEach((a) => {
    a.onclick = (e) => (e.preventDefault(), openLink(a.dataset.href));
    a.onkeydown = (e) => {
      if (e.key === "Enter") openLink(a.dataset.href);
    };
  });
}

// ---------- Look up someone you met ----------
export function lookupBlock(p) {
  return `<section class="lookup" id="lookup">
    <div class="lkHead"><b>${icon("search")} Find ${esc(p.name.split(" ")[0])}'s contact</b><small>Searches GitHub, ORCID, Bluesky, OpenAlex and Hacker News${get().profile.city ? "" : ""}. Every email is checked before it's shown.</small></div>
    <div class="lkForm"><input id="lkOrg" class="setIn" placeholder="Company or website (optional)" value="${esc(p.org || "")}"><button class="btn ghost" id="lkGo">${icon("search")} Look up</button></div>
    <div id="lkOut"></div>
    <div class="lkManual"><small>Or search yourself:</small>${manualLinks(p.name, p.org || p.where || "")}</div>
  </section>`;
}

export function wireLookup(el, p, onSaved = () => {}) {
  wireHrefs($("#lookup", el));
  const out = $("#lkOut", el);
  $("#lkGo", el).onclick = async () => {
    const org = $("#lkOrg", el).value.trim();
    out.innerHTML = `<div class="scouting"><div class="dots"><i></i><i></i><i></i></div><span>Searching every channel for ${esc(p.name)}…</span></div>`;
    let res = null;
    try {
      const r = await fetch(apiBase() + "/api/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: p.name, org, where: p.where || "", city: get().profile.city || "", domain: get().profile.domain }),
        signal: AbortSignal.timeout(30000),
      });
      if (r.ok) res = await r.json();
    } catch {}
    if (!res) {
      out.innerHTML = `<p class="tiny">Lookup needs the GYST server, which isn't reachable from this preview. Use the search links below; they open your own accounts.</p>`;
      return;
    }
    const ai = await aiStatus();
    const list = res.items || [];
    out.innerHTML =
      (list.length
        ? list.map((r, k) => resultCard(r, `<button class="pill strong" data-pick="${k}">${icon("check")} This is them</button>`)).join("")
        : `<p class="tiny">No public profile matched ${esc(p.name)}${org ? ` at ${esc(org)}` : ""}. Adding a company website helps.</p>`) +
      `<p class="tiny">${esc(reportLine(res.report))}</p>` +
      (ai ? `<button class="pill" id="lkWeb">${icon("spark")} Search the whole web with Clover</button>` : "");
    wireHrefs(out);
    $$("[data-pick]", out).forEach(
      (b) =>
        (b.onclick = () => {
          const r = list[+b.dataset.pick];
          set((s) => {
            const x = s.people.find((y) => y.id === p.id);
            if (!x) return;
            if (r.email) ((x.email = r.email), (x.emailCheck = r.emailCheck || null));
            x.link = x.link || r.url;
            if (r.site) x.site = r.site;
            if (!x.role && r.role) x.role = r.role.slice(0, 80);
            if (!x.org && r.org) x.org = r.org;
            (x.profiles ||= []).push({ source: r.source, url: r.url });
          });
          buzz("success");
          toast(r.email ? `Saved ${r.email}` : `Saved their ${r.source} profile`, "good");
          onSaved();
        }),
    );
    $("#lkWeb", out) &&
      ($("#lkWeb", out).onclick = async () => {
        $("#lkWeb", out).disabled = true;
        $("#lkWeb", out).textContent = "Searching the web…";
        try {
          const r = await fetch(apiBase() + "/api/scout", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ quest: { title: `Find the public profile and work email of ${p.name}${org ? " at " + org : ""}${p.where ? ", met at " + p.where : ""}`, kind: "ask", why: "Look up a person the user met" }, profile: { ...get().profile } }),
            signal: AbortSignal.timeout(90000),
          });
          const sc = (await r.json()).scout;
          const ppl = (sc?.people || []).map((x) => ({ ...x, source: "Web", url: x.profileUrl || x.sourceUrl, why: x.verified ? `Checked on ${x.verified}` : "Couldn't open the page to double-check" }));
          out.insertAdjacentHTML("beforeend", ppl.length ? ppl.map((x, k) => resultCard(x, `<button class="pill strong" data-wpick="${k}">${icon("check")} This is them</button>`)).join("") : `<p class="tiny">The web search found nothing it could verify.</p>`);
          wireHrefs(out);
          $$("[data-wpick]", out).forEach(
            (b) =>
              (b.onclick = () => {
                const x = ppl[+b.dataset.wpick];
                set((s) => {
                  const y = s.people.find((z) => z.id === p.id);
                  if (x.email) ((y.email = x.email), (y.emailCheck = x.emailCheck || null));
                  y.link = y.link || x.url;
                });
                toast("Saved", "good");
                onSaved();
              }),
          );
        } catch {
          toast("Web search didn't finish. Try again in a minute.");
        }
        $("#lkWeb", out)?.remove();
      });
  };
}

const reportLine = (report = []) => {
  const ok = report.filter((r) => r.count != null).map((r) => `${r.label} ${r.count}`);
  const off = report.filter((r) => r.off).map((r) => r.label);
  const err = report.filter((r) => r.error).map((r) => r.label);
  return [ok.length ? `Searched ${ok.join(", ")}` : "", off.length ? `Needs a key: ${off.join(", ")}` : "", err.length ? `Unreachable right now: ${err.join(", ")}` : ""].filter(Boolean).join(". ");
};

// ---------- People and places in your field ----------
export function discoverBlock() {
  const city = get().profile.city;
  return `<section class="card discover" id="discover">
    <div class="dsHead"><div><h3>Find people and places</h3><p class="sub">Public profiles from GitHub, Bluesky, ORCID, OpenAlex and Hacker News, and places on OpenStreetMap${city ? ` near ${esc(city)}` : ""}: studios, venues, galleries and spaces in your field, with their contact details.</p></div>
    <div class="dsBtns"><button class="pill strong" id="dsGo" data-kind="people">${icon("people")} People</button><button class="pill" id="dsPl" data-kind="places">${icon("pin")} Places near me</button></div></div>
    <div id="dsOut"></div>
  </section>`;
}

const mapsUrl = (r) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${r.name}, ${r.address}`)}`;
const telUrl = (phone) => "tel:" + String(phone).replace(/[^+0-9]/g, "");

export function wireDiscover(v) {
  if (!$("#dsGo", v)) return;
  const out = $("#dsOut", v);
  $$(".dsBtns [data-kind]", v).forEach((b) => (b.onclick = () => run(b.dataset.kind)));
  async function run(kind) {
    const p = get().profile;
    if (kind === "places" && !p.city) {
      out.innerHTML = `<p class="tiny">Add your city in Settings → Preferences to find places near you.</p>`;
      return;
    }
    out.innerHTML = `<div class="scouting"><div class="dots"><i></i><i></i><i></i></div><span>${kind === "places" ? `Looking up places near ${esc(p.city)}…` : "Searching every channel…"}</span></div>`;
    let res = null;
    try {
      const r = await fetch(
        `${apiBase()}/api/find?kind=${kind}&domain=${encodeURIComponent(p.domain)}&city=${encodeURIComponent(p.city || "")}&radius=${encodeURIComponent(p.radius || "15")}`,
        { signal: AbortSignal.timeout(40000) },
      );
      if (r.ok) res = await r.json();
    } catch {}
    if (!res) {
      out.innerHTML = `<p class="tiny">This needs the GYST server, which isn't reachable from this preview.</p><div class="lkManual">${manualLinks(p.goal || "", p.city || "")}</div>`;
      wireHrefs(out);
      return;
    }
    const have = new Set(get().people.map((x) => x.name.toLowerCase()));
    const list = (res.items || []).filter((x) => !have.has(x.name.toLowerCase())).slice(0, 24);
    const acts = (r, k) =>
      kind === "places"
        ? `<button class="pill strong" data-add="${k}">${icon("plus")} Save</button>` +
          (r.site ? `<button class="pill" data-href="${esc(r.site)}">${icon("link")} Website</button>` : "") +
          (r.address ? `<button class="pill" data-href="${esc(mapsUrl(r))}">${icon("pin")} Directions</button>` : "") +
          (r.phone ? `<button class="pill" data-href="${esc(telUrl(r.phone))}">Call</button>` : "")
        : `<button class="pill strong" data-add="${k}">${icon("plus")} Add</button>`;
    out.innerHTML =
      (list.length ? list.map((r, k) => resultCard(r, acts(r, k))).join("") : `<p class="tiny">Nothing new right now.</p>`) +
      `<p class="tiny">${esc(reportLine(res.report))}</p>`;
    wireHrefs(out);
    $$("[data-add]", out).forEach(
      (btn) =>
        (btn.onclick = () => {
          const r = list[+btn.dataset.add];
          const goal = get().profile.domain;
          set((s) => {
            s.people.push({
              id: uid(),
              name: r.name,
              role: (r.role || "").slice(0, 80),
              org: r.org || "",
              where: kind === "places" ? r.address || get().profile.city : `Found on ${r.source}`,
              email: r.email || "",
              emailCheck: r.emailCheck || null,
              phone: r.phone || "",
              link: r.site || r.url,
              place: kind === "places",
              warmth: 1,
              inField: kind === "places" || detect(`${r.role} ${r.org}`).domain === goal,
              source: r.source,
              addedAt: Date.now(),
            });
          });
          btn.replaceWith(Object.assign(document.createElement("span"), { className: "mTag", textContent: "Saved" }));
          buzz("success");
        }),
    );
  }
}

// ---------- Every channel ----------
const STATIC_CHANNELS = [
  ["people", "Your phone's address book, Google/iCloud/Outlook contacts, LinkedIn connections export, GitHub, Bluesky, ORCID, OpenAlex, Hacker News, YouTube, Hunter, web search"],
  ["places", "OpenStreetMap: studios, venues, galleries, coworking and community spaces with their published contacts"],
  ["events", "Library, museum, university and venue calendars (iCal, including Meetup and Luma), Ticketmaster, SeatGeek, PredictHQ"],
  ["online", "Devpost hackathons, Hacker News jobs, Grants.gov, Remotive"],
];
export function channelsBlock() {
  return `<div class="chanList" id="chanList">${STATIC_CHANNELS.map(([k, t]) => `<div class="chanGroup"><b>${{ people: "People", places: "Places", events: "Events", online: "Online and opportunities" }[k]}</b><small>${esc(t)}</small></div>`).join("")}</div>`;
}
export async function loadChannels(el) {
  const box = $("#chanList", el);
  if (!box) return;
  try {
    const r = await fetch(apiBase() + "/api/channels", { signal: AbortSignal.timeout(4000) });
    const { channels } = await r.json();
    const groups = { people: "People", places: "Places", events: "Events", online: "Online and opportunities", all: "Everything" };
    box.innerHTML = Object.entries(groups)
      .map(([k, label]) => {
        const cs = channels.filter((c) => c.kind === k);
        if (!cs.length) return "";
        return `<div class="chanGroup"><b>${label}</b>${cs
          .map((c) => `<div class="chan ${c.on ? "on" : ""}"><span class="cDot"></span><div><b>${esc(c.label)}</b><small>${esc(c.about)}${c.on ? "" : ` Add ${esc(c.needs)} on the server.`}</small></div><span class="cSt">${c.on ? "On" : "Needs a key"}</span></div>`)
          .join("")}</div>`;
      })
      .join("");
  } catch {}
}
