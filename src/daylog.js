// End-of-day log: one page per quest (did it, how it went, who you met with a photo of their badge
// or card, pictures, things to save), then the day itself. Opened from the Today card, the calendar,
// or the evening notification. "Do it" only marks a quest done; the details wait for tonight.
import { get, set, today, uid, addXP } from "./store.js";
import { esc, icon, $, $$, buzz, toast, sheet } from "./ui.js";
import { shrink, questsOn, pretty } from "./journal.js";
import { addMet } from "./questnotes.js";
import { saveResource } from "./saved.js";
import { openWrapped } from "./wrapped.js";

const FEELS = ["Rough", "Meh", "Okay", "Good", "Amazing"];
export const unlogged = (s = get(), day = today()) => questsOn(s, day).filter((q) => q.status === "done" && !q.debrief);

let markDoneFn = null;
export const useMarkDone = (fn) => (markDoneFn = fn);

function questPage(q, k, n) {
  const met = q.met || [];
  const done = q.status === "done";
  return `<p class="mini">Quest ${k + 1} of ${n}</p>
  <h2 class="lgTitle">${esc(q.title)}</h2>
  <div class="seg2" role="group" aria-label="Did you do it?"><button data-did="1" class="${done ? "on" : ""}" aria-pressed="${done}">${icon("check")} Did it</button><button data-did="0" class="${q.status === "skipped" ? "on" : ""}" aria-pressed="${q.status === "skipped"}">Didn't get to it</button></div>
  <div class="lgBody" ${done ? "" : "hidden"}>
    <h4 class="mini">How did it feel?</h4>
    <div class="feels">${FEELS.map((n, i) => `<button data-f="${i + 1}" class="${q.debrief?.feel === i + 1 ? "on" : ""}" aria-pressed="${q.debrief?.feel === i + 1}">${icon("face" + (i + 1))}<small>${n}</small></button>`).join("")}</div>
    <label class="field"><span>What happened</span><textarea data-how rows="3" maxlength="800" placeholder="What you did, what surprised you, what's next">${esc(q.debrief?.how || "")}</textarea></label>
    <h4 class="mini">People you met</h4>
    <ul class="metList">${met.map((m) => `<li>${m.photo ? `<img class="pAv img" src="${m.photo}" alt="">` : `<span class="pAv">${esc((m.name || "?")[0])}</span>`}<span class="mT"><b>${esc(m.name)}</b><small>${esc([m.role, m.email].filter(Boolean).join(" · "))}</small></span></li>`).join("")}</ul>
    <div class="metAdd">
      <input data-pn class="setIn" maxlength="60" placeholder="Name" aria-label="Name">
      <input data-pr class="setIn" maxlength="80" placeholder="What they do" aria-label="What they do">
      <input data-pe class="setIn" type="email" maxlength="80" placeholder="Email or handle (optional)" aria-label="Email">
      <label class="pill sm">${icon("camera")} <span data-pphl>Photo of badge or card</span><input type="file" accept="image/*" capture="environment" data-pp hidden></label>
      <button class="btn ghost" data-padd>${icon("plus")} Save person</button>
    </div>
    <h4 class="mini">Pictures</h4>
    <div class="lgDay">${(q.photos || []).map((p) => `<span class="thumb big"><img src="${p}" alt=""></span>`).join("")}
      <label class="addPh">${icon("camera")}<span>Add photos</span><input type="file" accept="image/*" multiple data-ph hidden></label></div>
    <h4 class="mini">Save something from it</h4>
    <div class="metAdd"><input data-su class="setIn" maxlength="500" placeholder="Link, e.g. the submission page or a reel" aria-label="Link"><input data-st class="setIn" maxlength="100" placeholder="What it is (optional)" aria-label="What it is">
      <label class="pill sm">${icon("plus")} PDF or file<input type="file" data-sf hidden></label><button class="btn ghost" data-sadd>${icon("plus")} Save</button></div>
  </div>`;
}

function dayPage(day) {
  const j = get().journal?.[day] || { note: "", photos: [] };
  return `<p class="mini">The rest of the day</p>
  <h2 class="lgTitle">Anything else?</h2>
  <div class="lkForm"><input data-new class="setIn" maxlength="100" placeholder="Something else I did" aria-label="Something else I did"><button class="btn ghost" data-addq>${icon("plus")} Add</button></div>
  <div class="lgDay">${j.photos.map((p) => `<span class="thumb big"><img src="${p}" alt=""></span>`).join("")}
    <label class="addPh">${icon("camera")}<span>Day photos</span><input type="file" accept="image/*" multiple data-dp hidden></label></div>
  <label class="field"><span>What went well today, and why?</span><textarea data-note rows="3" maxlength="400" placeholder="Met two people at the screening, because I stayed for the Q&A instead of leaving.">${esc(j.note || "")}</textarea></label>`;
}

export function openLogDay(day = today(), after = () => {}) {
  const future = day > today();
  // Done quests first (they need details), then the ones still open.
  const qs = () => questsOn(get(), day).filter((q) => q.status !== "skipped" || q.debrief).sort((a, b) => (b.status === "done") - (a.status === "done"));
  let k = 0;
  const { el, close } = sheet(`<div class="formSheet logSheet"><header class="lgHead"><b>Log ${day === today() ? "today" : pretty(day, { weekday: "long", month: "short", day: "numeric" })}</b><span class="lgDots"></span></header><div class="lgPage"></div><footer class="lgFoot"><button class="btn ghost" data-prev>Back</button><button class="btn primary" data-next>Next</button></footer></div>`, { tall: true, onClose: after });
  const page = $(".lgPage", el);
  const files = (input) => Promise.all([...input.files].map((f) => shrink(f)));
  const draw = () => {
    const list = future ? [] : qs();
    const n = list.length;
    k = Math.min(k, n);
    $(".lgDots", el).innerHTML = [...Array(n + 1)].map((_, i) => `<i class="${i === k ? "on" : i < k ? "past" : ""}"></i>`).join("");
    page.innerHTML = k < n ? questPage(list[k], k, n) : dayPage(day);
    $("[data-prev]", el).style.visibility = k ? "visible" : "hidden";
    $("[data-next]", el).textContent = k < n ? "Next" : "Save the day";
    page.scrollTop = 0;
    if (k < n) wireQuest(list[k].id);
    else wireDay();
  };
  const wireQuest = (id) => {
    const patch = (fn) => set((s) => void fn(s.quests[id]));
    $$("[data-did]", page).forEach((b) => (b.onclick = () => {
      const q = get().quests[id];
      if (b.dataset.did === "1" && q.status !== "done") markDoneFn?.(id);
      if (b.dataset.did === "0") patch((x) => { if (x.status !== "done") x.status = "skipped"; });
      buzz("light");
      if (b.dataset.did === "0") return (k++, draw());
      draw();
    }));
    $$(".feels button", page).forEach((b) => (b.onclick = () => {
      patch((q) => (q.debrief = { ...(q.debrief || {}), feel: +b.dataset.f, at: Date.now() }));
      $$(".feels button", page).forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); });
      buzz("light");
    }));
    const how = $("[data-how]", page);
    if (how) how.onchange = () => patch((q) => (q.debrief = { ...(q.debrief || {}), how: how.value.trim(), at: Date.now() }));
    let pPhoto = "";
    const pp = $("[data-pp]", page);
    if (pp) pp.onchange = async () => { pPhoto = (await files(pp))[0] || ""; $("[data-pphl]", page).textContent = pPhoto ? "Photo added" : "Photo of badge or card"; };
    const padd = $("[data-padd]", page);
    if (padd) padd.onclick = () => {
      const name = $("[data-pn]", page).value.trim();
      if (!name && !pPhoto) return $("[data-pn]", page).focus();
      const pid = addMet(id, name || "Someone from " + get().quests[id].title.replace(/^Go to /, "").slice(0, 40), $("[data-pr]", page).value.trim(), $("[data-pe]", page).value.trim());
      if (pPhoto) set((s) => {
        const p = s.people.find((x) => x.id === pid);
        if (p) p.photo = pPhoto;
        const m = s.quests[id].met.at(-1);
        if (m) m.photo = pPhoto;
      });
      buzz("success");
      toast("Saved in People", "good");
      draw();
    };
    const ph = $("[data-ph]", page);
    if (ph)
      ph.onchange = async () => {
        const srcs = (await files(ph)).filter(Boolean);
        patch((q) => (q.photos ||= []).push(...srcs));
        draw();
      };
    const sadd = $("[data-sadd]", page);
    if (sadd) {
      const sf = $("[data-sf]", page);
      sf.onchange = async () => {
        const f = sf.files[0];
        if (!f) return;
        if (f.size > 3e6) return toast("Files up to 3 MB. Save a link instead.");
        const data = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
        saveResource({ title: f.name, file: data, mime: f.type, from: id });
        toast("Saved", "good");
      };
      sadd.onclick = () => {
        const url = $("[data-su]", page).value.trim();
        if (!url) return $("[data-su]", page).focus();
        saveResource({ url, title: $("[data-st]", page).value.trim(), from: id });
        $("[data-su]", page).value = $("[data-st]", page).value = "";
        buzz("success");
        toast("Saved", "good");
      };
    }
  };
  const wireDay = () => {
    const dp = $("[data-dp]", page);
    dp.onchange = async () => {
      const srcs = (await files(dp)).filter(Boolean);
      set((s) => void ((s.journal ||= {})[day] ||= { note: "", photos: [] }).photos.push(...srcs));
      draw();
    };
    $("[data-addq]", page).onclick = () => {
      const t = $("[data-new]", page).value.trim();
      if (!t) return;
      const q = { id: uid(), template: "custom", kind: "explore", diff: "easy", min: 15, title: t, why: "You did this and logged it.", steps: [], status: "open", createdAt: Date.now(), done: [] };
      set((s) => {
        s.quests[q.id] = q;
        (s.deals[day] ||= []).push(q.id);
      });
      if (!future) markDoneFn?.(q.id);
      set((s) => void (s.quests[q.id].debrief = { at: Date.now() }));
      k = qs().length;
      draw();
    };
  };
  $("[data-prev]", el).onclick = () => ((k = Math.max(0, k - 1)), draw());
  $("[data-next]", el).onclick = () => {
    const how = $("[data-how]", page);
    if (how) how.onchange?.();
    const n = future ? 0 : qs().length;
    if (k < n) {
      const q = qs()[k];
      if (q.status === "done" && !q.debrief) set((s) => void (s.quests[q.id].debrief = { at: Date.now() }));
      k++;
      return draw();
    }
    const note = $("[data-note]", page)?.value.trim() || "";
    set((s) => {
      const j = ((s.journal ||= {})[day] ||= { note: "", photos: [] });
      j.note = note;
      if (!j.logged) ((j.logged = Date.now()), addXP(s, 5));
    });
    buzz("success");
    close();
    if (!openWrapped(day, { auto: true })) toast("Day logged +5 XP", "good");
  };
  draw();
}
