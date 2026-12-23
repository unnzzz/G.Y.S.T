// Saved: links, PDFs and notes to come back to. From quests, the day log, or added by hand.
// state.saved = [{ id, url?, file? (data URL), mime?, title, note?, from? (quest id), at }]
import { get, set, uid } from "./store.js";
import { esc, icon, $, $$, buzz, toast, sheet, openLink } from "./ui.js";

const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const fix = (u) => (/^[a-z]+:\/\//i.test(u) ? u : "https://" + u);

export function saveResource({ url = "", file = "", mime = "", title = "", note = "", from = null }) {
  const s = get();
  url = url ? fix(url.trim()) : "";
  if (url && (s.saved || []).some((x) => x.url === url)) return;
  set((st) => {
    (st.saved ||= []).unshift({ id: uid(), url, file, mime, title: title || (url ? host(url) : "File"), note, from, at: Date.now() });
  });
}
export const isSaved = (url) => (get().saved || []).some((x) => x.url === url);

export function openSaved(after = () => {}) {
  const { el, close } = sheet(`<div class="formSheet savedSheet"><h2>Saved</h2><p class="sub">Links, PDFs and notes to come back to.</p>
    <div class="metAdd"><input id="svU" class="setIn" maxlength="500" placeholder="Paste a link" aria-label="Link"><input id="svT" class="setIn" maxlength="100" placeholder="What it is (optional)" aria-label="What it is"><input id="svN" class="setIn" maxlength="300" placeholder="Note (optional)" aria-label="Note">
    <label class="pill sm">${icon("plus")} PDF or file<input type="file" id="svF" hidden></label><button class="btn primary" id="svAdd">Save</button></div>
    <ul class="savedList"></ul></div>`, { tall: true, onClose: after });
  const list = $(".savedList", el);
  const draw = () => {
    const items = get().saved || [];
    list.innerHTML = items.length
      ? items.map((x) => `<li><button class="svOpen" data-o="${x.id}"><span class="svIc">${icon(x.file ? "write" : "link")}</span><span><b>${esc(x.title)}</b><small>${esc([x.url ? host(x.url) : x.mime || "File", x.from && get().quests[x.from] ? "from " + get().quests[x.from].title.slice(0, 40) : "", new Date(x.at).toLocaleDateString()].filter(Boolean).join(" · "))}</small>${x.note ? `<small>${esc(x.note)}</small>` : ""}</span></button><button class="iconBtn sm" data-d="${x.id}" aria-label="Delete ${esc(x.title)}">${icon("trash")}</button></li>`).join("")
      : `<li class="tiny">Nothing saved yet. Save pages from a quest, or paste a link above.</li>`;
    $$("[data-o]", list).forEach((b) => (b.onclick = () => {
      const x = get().saved.find((y) => y.id === b.dataset.o);
      if (x.url) return openLink(x.url);
      const a = document.createElement("a");
      a.href = x.file;
      a.download = x.title;
      a.click();
    }));
    $$("[data-d]", list).forEach((b) => (b.onclick = () => (set((s) => void (s.saved = s.saved.filter((y) => y.id !== b.dataset.d))), draw())));
  };
  $("#svAdd", el).onclick = () => {
    const url = $("#svU", el).value.trim();
    if (!url) return $("#svU", el).focus();
    saveResource({ url, title: $("#svT", el).value.trim(), note: $("#svN", el).value.trim() });
    for (const k of ["svU", "svT", "svN"]) $("#" + k, el).value = "";
    buzz("success");
    draw();
  };
  $("#svF", el).onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 3e6) return toast("Files up to 3 MB. Save a link instead.");
    const data = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
    saveResource({ title: f.name, file: data, mime: f.type, note: $("#svN", el).value.trim() });
    buzz("success");
    draw();
  };
  draw();
}
