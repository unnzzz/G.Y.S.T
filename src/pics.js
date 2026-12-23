// Pictures for the vision board: search the open internet for your goal's look and feel,
// tap the ones that feel like you, and they join the board (and the 30-second visualisation).
import { get, set, uid } from "./store.js";
import { esc, icon, $, $$, buzz, toast, sheet, openLink } from "./ui.js";
import { apiBase } from "./clover.js";
import { detect } from "./engine.js";

// Search words that find pictures of the feeling, not stock clip-art.
const LOOK = {
  film: ["cinematic film set golden hour", "director with camera on location", "film festival red carpet", "movie theatre dark velvet seats"],
  music: ["recording studio neon light", "live concert crowd lights", "vinyl records and headphones", "musician on stage silhouette"],
  writing: ["writing desk notebook warm light", "bookshelf cozy library", "typewriter and coffee", "author book signing"],
  design: ["design studio moodboard", "colourful sketchbook and pens", "architecture minimal light", "creative workspace plants"],
  founder: ["startup team whiteboard", "city skyline sunrise office", "launch day celebration team", "modern coworking space"],
  tech: ["developer workspace night", "hackathon team building", "code on screen dark desk", "tech conference stage"],
  job: ["confident professional interview", "bright modern office window", "handshake new job", "city commute morning"],
  money: ["savings jar growing plant", "calm budget planning desk", "debt free celebration", "small business owner shop"],
  friends: ["friends laughing dinner table", "picnic in the park friends", "group hike sunset", "board game night friends"],
  love: ["couple walking golden hour", "cosy date night candlelight", "handwritten love letter", "wedding flowers soft light"],
  city: ["cosy apartment plants sunlight", "neighbourhood street cafe", "moving day boxes new home", "city park morning"],
  health: ["sunrise run trail", "yoga mat morning light", "mountain climbing summit", "healthy colourful food"],
  general: ["sunrise over mountains", "open road adventure", "person smiling at sunrise", "colourful abstract inspiration"],
};
export const lookFor = (domain) => LOOK[domain] || LOOK.general;

// One row per goal, each with a few search ideas.
export function pictureIdeas(s) {
  const goals = (s.profile.goals || []).filter((g) => g.on !== false);
  const rows = goals.length
    ? goals.map((g) => ({ label: g.text, domain: g.domain || detect(g.text).domain }))
    : [{ label: s.profile.goal || "Your goal", domain: s.profile.domain || detect(s.profile.goal || "").domain }];
  const seen = new Set();
  return rows
    .filter((r) => !seen.has(r.domain) && seen.add(r.domain))
    .slice(0, 4)
    .map((r) => ({ label: r.label, ideas: lookFor(r.domain).slice(0, 3) }));
}

const credit = (p) => [p.by && `Photo: ${p.by}`, p.source].filter(Boolean).join(" · ");

export function openPictures(after = () => {}) {
  const s = get();
  const rows = pictureIdeas(s);
  const first = rows[0]?.ideas[0] || "sunrise over mountains";
  const { el, close } = sheet(
    `<div class="formSheet picSheet"><h2>Find pictures for <em>your goals</em></h2>
    <p class="sub">Tap a look, or search your own. Pick the ones that make you feel it. They go on your board and show up when you visualize.</p>
    ${rows.map((r) => `<div class="picRow"><b>${esc(r.label.slice(0, 60))}</b><div class="chips">${r.ideas.map((t) => `<button class="chip" data-idea="${esc(t)}">${esc(t)}</button>`).join("")}</div></div>`).join("")}
    <div class="lkForm"><input id="picQ" class="setIn" maxlength="100" value="${esc(first)}" aria-label="Search pictures"><button class="btn ghost" id="picGo">${icon("search")} Search</button></div>
    <div id="picOut" class="picGrid" aria-live="polite"></div>
    <p class="tiny" id="picNote">Photos come from open libraries, each credited to its photographer.</p>
    <button class="btn primary wide" id="picDone" hidden>Done</button></div>`,
    { tall: true },
  );
  let added = 0;
  const out = $("#picOut", el);
  async function search(q) {
    q = q.trim();
    if (!q) return $("#picQ", el).focus();
    out.innerHTML = `<div class="scouting wide"><div class="dots"><i></i><i></i><i></i></div><span>Looking for “${esc(q)}”…</span></div>`;
    let res = null;
    try {
      const r = await fetch(`${apiBase()}/api/images?q=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(20000) });
      if (r.ok) res = await r.json();
    } catch {}
    if (!res || !res.items?.length) {
      out.innerHTML = `<p class="tiny wide">${res ? esc(res.error || "No pictures found for that. Try fewer words.") : "Picture search needs the GYST server, which isn't reachable from this preview."} You can also search the web and save an image to your phone, then use Add photo.</p>
      <div class="lkManual wide"><button class="pill sm" data-ext="https://unsplash.com/s/photos/${encodeURIComponent(q)}">Unsplash</button><button class="pill sm" data-ext="https://www.pinterest.com/search/pins/?q=${encodeURIComponent(q)}">Pinterest</button><button class="pill sm" data-ext="https://www.pexels.com/search/${encodeURIComponent(q)}/">Pexels</button></div>`;
      $$("[data-ext]", out).forEach((b) => (b.onclick = () => openLink(b.dataset.ext)));
      return;
    }
    out.innerHTML = res.items
      .map((p, k) => `<button class="picTile" data-k="${k}" aria-label="Add: ${esc(p.title)}"><img src="${esc(p.thumb)}" alt="${esc(p.title)}" loading="lazy"><span class="picAdd">${icon("plus")}</span><small>${esc(credit(p))}</small></button>`)
      .join("");
    $$(".picTile img", out).forEach((im) => (im.onerror = () => im.closest(".picTile").remove()));
    $$(".picTile", out).forEach(
      (b) =>
        (b.onclick = () => {
          const p = res.items[+b.dataset.k];
          if (b.classList.contains("on")) return;
          set((st) => void (st.board ||= []).push({ id: uid(), at: Date.now(), size: "m", type: "photo", img: p.thumb, full: p.full, text: "", credit: credit(p), creditUrl: p.page || "" }));
          b.classList.add("on");
          b.querySelector(".picAdd").innerHTML = icon("check");
          added++;
          buzz("success");
          $("#picDone", el).hidden = false;
          $("#picDone", el).textContent = `Done · ${added} added`;
        }),
    );
  }
  $$("[data-idea]", el).forEach((b) => (b.onclick = () => (($("#picQ", el).value = b.dataset.idea), search(b.dataset.idea))));
  $("#picGo", el).onclick = () => search($("#picQ", el).value);
  $("#picQ", el).onkeydown = (e) => e.key === "Enter" && search($("#picQ", el).value);
  $("#picDone", el).onclick = () => {
    close();
    toast(`${added} picture${added === 1 ? "" : "s"} on your board`, "good");
    after();
  };
  search(first);
}
