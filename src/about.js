// All about you: anything a person wants Clover to know. A resume, portfolio, reel, artist statement,
// transcript, screenshots, links or plain notes become short facts, kept on this device, that shape
// the follow-up questions, research, drafted emails and replies to people looking for someone like you.
// state.profile.about = { notes, summary, facts: [{ id, kind, text, from }], links: [{ label, url }], files: [{ name, at, n }] }
import { get, set, uid } from "./store.js";
import { esc, icon, $, $$, buzz, toast } from "./ui.js";
import { dictate } from "./voice.js";
import { apiBase } from "./clover.js";

const KINDS = { work: "Work", credit: "Credits and projects", skill: "Skills", education: "Education", award: "Awards and selections", gear: "Gear and tools", place: "Places", interest: "Interests", goal: "Goals", other: "Other" };
const about = () => get().profile.about || { notes: "", summary: "", facts: [], links: [], files: [] };
const fix = (u) => { try { return new URL(/^[a-z]+:\/\//i.test(u) ? u : "https://" + u).href; } catch { return null; } };
const toB64 = (f) => new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(",")[1]); fr.readAsDataURL(f); });

// The best link to send with a reply: a reel or portfolio first.
export function reelLink() {
  const l = about().links || [];
  return (l.find((x) => /reel|portfolio|vimeo|youtu|showreel|work/i.test(x.label + " " + x.url)) || l[0])?.url || "";
}
// A compact version for the server: what research, questions and drafts read.
export function aboutForAI() {
  const a = about();
  return { summary: a.summary || "", facts: (a.facts || []).slice(0, 40).map((f) => f.text), links: (a.links || []).slice(0, 6).map((l) => l.url), notes: (a.notes || "").slice(0, 1200) };
}

function merge(res, from) {
  set((s) => {
    const a = (s.profile.about ||= { notes: "", summary: "", facts: [], links: [], files: [] });
    const seen = new Set(a.facts.map((f) => f.text.toLowerCase()));
    for (const f of res.facts || []) if (!seen.has(f.text.toLowerCase())) (seen.add(f.text.toLowerCase()), a.facts.push({ id: uid(), kind: f.kind, text: f.text, from }));
    for (const l of res.links || []) if (!a.links.some((x) => x.url === l.url)) a.links.push(l);
    if (res.summary) a.summary = res.summary;
  });
}

// Read one file or the notes through Clover. Returns the number of new facts.
export async function readIntoAbout({ file = null, text = "" }) {
  const before = about().facts.length;
  let payload = { text, known: about().facts.map((f) => f.text) };
  if (file) {
    if (file.size > 6e6) throw new Error("That file is over 6 MB. Try a smaller PDF or a screenshot.");
    if (/^text\/|\.(txt|md|csv)$/i.test(file.type + file.name)) payload.text = (await file.text()).slice(0, 15000);
    else if (/pdf|image\//.test(file.type)) ((payload.file = { mime: file.type, data: await toB64(file) }), (payload.name = file.name));
    else throw new Error("Use a PDF, an image or a text file. For Word files, save as PDF first.");
  }
  const r = await fetch(apiBase() + "/api/about", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: AbortSignal.timeout(60000) });
  const j = await r.json();
  if (j.error) throw new Error(j.error === "no-ai" ? "Clover's AI isn't switched on, so files can't be read yet. Your notes and links are still saved." : j.error);
  merge(j, file ? file.name : "Your notes");
  if (file) set((s) => void s.profile.about.files.push({ name: file.name, at: Date.now(), n: about().facts.length - before }));
  return about().facts.length - before;
}

export function aboutPane() {
  const a = about();
  const groups = Object.keys(KINDS).map((k) => [k, a.facts.filter((f) => f.kind === k)]).filter(([, l]) => l.length);
  return `
  <h3 class="setH">All about you</h3>
  <p class="setP">Add anything: a resume, portfolio, reel, artist statement, transcript, screenshots or just notes. The more Clover knows, the more specific your quests, emails and matches get. It stays on this device; files are read once and not kept.</p>
  <div class="abDrop">
    <label class="btn primary">${icon("plus")} Add files<input type="file" id="abFile" accept="application/pdf,image/*,.txt,.md,.csv" multiple hidden></label>
    <p class="tiny" id="abMsg" aria-live="polite">${a.files.length ? `Read so far: ${a.files.map((f) => esc(f.name)).join(", ")}` : "PDF, images or text, up to 6 MB each"}</p>
  </div>
  <label class="field area"><span>In your own words</span><textarea id="abNotes" rows="6" maxlength="4000" placeholder="What you've made, where you've worked, what you're great at, what you're looking for, who you'd love to work with…">${esc(a.notes || "")}</textarea></label>
  <div class="row abRow"><button class="btn ghost micBtn" id="abMic">${icon("mic")} <span class="vOff">Say it</span><span class="vOn">Listening</span></button><button class="btn coral" id="abRead">Save</button></div>
  <h3 class="setH">Links</h3>
  <ul class="abLinks">${a.links.map((l, k) => `<li><span>${icon("link")}</span><b>${esc(l.label || "Link")}</b><small>${esc(l.url.replace(/^https?:\/\/(www\.)?/, "").slice(0, 50))}</small><button class="iconBtn sm" data-rl="${k}" aria-label="Remove ${esc(l.label || "link")}">${icon("close")}</button></li>`).join("")}</ul>
  <div class="feedAdd"><input id="abLl" class="setIn" maxlength="30" placeholder="Reel, website, Instagram…"><input id="abLu" class="setIn" maxlength="300" placeholder="https://…"><button class="btn ghost" id="abLa">${icon("plus")} Add</button></div>
  ${a.summary ? `<h3 class="setH">How Clover sees you</h3><p class="setP abSum">${esc(a.summary)}</p>` : ""}
  ${groups.map(([k, l]) => `<h4 class="mini">${KINDS[k]}</h4><ul class="abFacts">${l.map((f) => `<li><span>${esc(f.text)}</span><button class="iconBtn sm" data-rf="${f.id}" aria-label="Remove">${icon("close")}</button></li>`).join("")}</ul>`).join("")}
  ${a.facts.length || a.notes || a.links.length ? `<button class="textBtn" id="abClear">Clear everything here</button>` : ""}`;
}

export function wireAbout(el, redraw) {
  const msg = $("#abMsg", el);
  $("#abFile", el).onchange = async (e) => {
    const files = [...e.target.files];
    let n = 0;
    for (const [k, f] of files.entries()) {
      msg.textContent = `Reading ${f.name}${files.length > 1 ? ` (${k + 1} of ${files.length})` : ""}…`;
      try {
        n += await readIntoAbout({ file: f });
      } catch (err) {
        toast(String(err.message || err));
      }
    }
    if (n) (buzz("success"), toast(`${n} new things Clover knows about you`, "good"));
    redraw();
  };
  const notes = $("#abNotes", el);
  dictate($("#abMic", el), notes, () => {});
  $("#abRead", el).onclick = async () => {
    const t = notes.value.trim();
    set((s) => void ((s.profile.about ||= { notes: "", summary: "", facts: [], links: [], files: [] }).notes = t));
    if (!t) return redraw();
    const b = $("#abRead", el);
    b.disabled = true;
    msg.textContent = "Reading your notes…";
    try {
      const n = await readIntoAbout({ text: t });
      toast(n ? `${n} new things Clover knows about you` : "Saved", "good");
    } catch (err) {
      toast("Saved. " + String(err.message || err));
    }
    redraw();
  };
  $("#abLa", el).onclick = () => {
    const url = fix($("#abLu", el).value.trim());
    if (!url) return $("#abLu", el).focus();
    set((s) => void (s.profile.about ||= { notes: "", summary: "", facts: [], links: [], files: [] }).links.push({ label: $("#abLl", el).value.trim() || new URL(url).hostname.replace(/^www\./, ""), url }));
    buzz("light");
    redraw();
  };
  $$("[data-rl]", el).forEach((b) => (b.onclick = () => (set((s) => void s.profile.about.links.splice(+b.dataset.rl, 1)), redraw())));
  $$("[data-rf]", el).forEach((b) => (b.onclick = () => (set((s) => void (s.profile.about.facts = s.profile.about.facts.filter((f) => f.id !== b.dataset.rf))), redraw())));
  $("#abClear", el) && ($("#abClear", el).onclick = () => (set((s) => void (s.profile.about = { notes: "", summary: "", facts: [], links: [], files: [] })), toast("Cleared"), redraw()));
}
