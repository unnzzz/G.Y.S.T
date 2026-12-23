// Inside a quest: where to post it, a Notes tab for how you'll do it, people you met and what you found out.
// Everything here is typed or tapped by the person; nothing is guessed about other people.
import { get, set, uid, addXP } from "./store.js";
import { esc, icon, $, $$, buzz, toast, openLink, sheet } from "./ui.js";
import { shrink } from "./journal.js";
import { saveResource } from "./saved.js";

const FEEL_WORDS = ["Rough", "Meh", "Okay", "Good", "Amazing"];

// ---------- Where to post ----------
const hashtag = (t) => "#" + t.replace(/[^a-z0-9]/gi, "").toLowerCase();
const TAGS = {
  film: ["shortfilm", "filmmaker", "indiefilm"],
  music: ["newmusic", "indieartist", "livemusic"],
  writing: ["writingcommunity", "amwriting"],
  design: ["design", "portfolio"],
  founder: ["buildinpublic", "startup"],
  tech: ["buildinpublic", "opensource"],
  job: ["opentowork", "careers"],
  health: ["fitness", "runclub"],
  friends: ["community", "meetup"],
  general: ["inprogress"],
};
// name, how to say what it's for, the page that opens the composer or upload screen.
const C = {
  instagram: ["Instagram Reel", "Vertical video, 9:16, under 30 seconds works best", () => "https://www.instagram.com/"],
  igstory: ["Instagram Story", "Behind the scenes, disappears in 24 hours", () => "https://www.instagram.com/"],
  tiktok: ["TikTok", "Vertical video, 9:16, hook in the first 2 seconds", () => "https://www.tiktok.com/upload"],
  shorts: ["YouTube Shorts", "Vertical video under 60 seconds", () => "https://studio.youtube.com/"],
  linkedin: ["LinkedIn post", "Text with one picture or a short video", () => "https://www.linkedin.com/feed/?shareActive=true"],
  x: ["X", "One line and one picture or clip", (t) => `https://x.com/intent/post?text=${encodeURIComponent(t)}`],
  threads: ["Threads", "Short and conversational", (t) => `https://www.threads.net/intent/post?text=${encodeURIComponent(t)}`],
  bluesky: ["Bluesky", "Short post, film and art communities are active", (t) => `https://bsky.app/intent/compose?text=${encodeURIComponent(t)}`],
  letterboxd: ["Letterboxd", "A short review or a list", () => "https://letterboxd.com/"],
  vimeo: ["Vimeo", "The full film, with a title card", () => "https://vimeo.com/upload"],
  soundcloud: ["SoundCloud", "A track or a rough demo", () => "https://soundcloud.com/upload"],
  substack: ["Substack", "A short essay or a behind-the-scenes note", () => "https://substack.com/"],
  medium: ["Medium", "A longer write-up", () => "https://medium.com/new-story"],
  behance: ["Behance", "A case study with 3 to 5 images", () => "https://www.behance.net/"],
  dribbble: ["Dribbble", "One strong shot", () => "https://dribbble.com/"],
  producthunt: ["Product Hunt", "A launch with a clear one-liner", () => "https://www.producthunt.com/"],
  hn: ["Hacker News (Show HN)", "A link and a plain description", () => "https://news.ycombinator.com/submit"],
  strava: ["Strava", "An activity with a photo", () => "https://www.strava.com/"],
};
const BY_DOMAIN = {
  film: ["instagram", "tiktok", "shorts", "vimeo", "letterboxd"],
  music: ["instagram", "tiktok", "soundcloud", "shorts"],
  writing: ["substack", "x", "threads", "linkedin"],
  design: ["instagram", "behance", "dribbble", "linkedin"],
  founder: ["linkedin", "x", "producthunt", "hn"],
  tech: ["linkedin", "x", "hn", "bluesky"],
  job: ["linkedin", "x"],
  health: ["instagram", "strava", "tiktok"],
  friends: ["igstory", "threads"],
  general: ["instagram", "linkedin", "tiktok"],
};
const POST_WORDS = /\b(post|posting|share|publish|upload|reel|story|caption|thread|newsletter|tweet|put your work|show your work|show your|screening of your|feed)\b/i;

// Quests of the "show" kind, or whose words say to post something, get a "Where to post" section.
export const isPosting = (q) => q.kind === "show" || (q.kind !== "show_up" && q.kind !== "apply" && POST_WORDS.test(q.title));

// If the quest already names a channel ("post a reel on Instagram"), start with that one.
function namedFirst(q, list) {
  const text = `${q.title} ${(q.steps || []).join(" ")}`.toLowerCase();
  const hit = [
    ["instagram", /instagram|reel|\big\b/],
    ["tiktok", /tiktok/],
    ["shorts", /shorts|youtube/],
    ["linkedin", /linkedin/],
    ["x", /\btweet\b|\bon x\b|twitter/],
    ["threads", /threads/],
    ["bluesky", /bluesky/],
    ["substack", /substack|newsletter/],
    ["letterboxd", /letterboxd/],
  ].filter(([, re]) => re.test(text)).map(([k]) => k);
  return [...new Set([...hit, ...list])];
}

export function captionFor(q) {
  if (q.caption) return q.caption;
  const p = get().profile;
  const goal = (p.goal || "").replace(/[.!]+$/, "");
  const tags = (TAGS[p.domain] || TAGS.general).map(hashtag).join(" ");
  const line = goal ? `My goal: ${goal.charAt(0).toLowerCase() + goal.slice(1)}.` : "Something I've been working on.";
  return `${line} Here's today's step. Tell me what you think.\n\n${tags}`;
}

export function postHTML(q) {
  if (!isPosting(q)) return "";
  const p = get().profile;
  const keys = namedFirst(q, BY_DOMAIN[p.domain] || BY_DOMAIN.general).filter((k) => C[k]).slice(0, 5);
  const posted = q.posted || {};
  return `<section class="spec postBox" id="postBox"><h4 class="mini"><span>${icon("share")} Where to post it</span></h4>
    <p class="tiny">Open a channel and the caption is copied for you. Post it, then tick it.</p>
    <ul class="postList">${keys
      .map((k) => `<li class="${posted[k] ? "on" : ""}"><button class="pCk" data-pk="${k}" aria-pressed="${!!posted[k]}" aria-label="Posted on ${esc(C[k][0])}">${icon("check")}</button><span class="pT"><b>${esc(C[k][0])}</b><small>${esc(C[k][1])}</small></span><button class="pill sm" data-po="${k}">${icon("link")} Open</button></li>`)
      .join("")}</ul></section>`;
}

export function wirePost(el, id) {
  const box = $("#postBox", el);
  if (!box) return;
  const cap = () => get().quests[id].caption || captionFor(get().quests[id]);
  $$("[data-po]", box).forEach(
    (b) =>
      (b.onclick = async () => {
        buzz("light");
        try {
          await navigator.clipboard.writeText(cap());
        } catch {}
        openLink(C[b.dataset.po][2](cap()));
        toast("Caption copied. Paste it when the page opens.", "info");
      }),
  );
  $$("[data-pk]", box).forEach(
    (b) =>
      (b.onclick = () => {
        set((s) => {
          const q = s.quests[id];
          (q.posted ||= {})[b.dataset.pk] = !q.posted[b.dataset.pk];
        });
        const on = get().quests[id].posted[b.dataset.pk];
        b.setAttribute("aria-pressed", on);
        b.closest("li").classList.toggle("on", on);
        buzz("light");
      }),
  );
}

// A person met on a quest: saved to People with a follow-up date, and listed on the quest.
export function addMet(id, name, role = "", email = "") {
  const q = get().quests[id];
  const known = get().people.find((p) => (email && p.email === email) || p.name.toLowerCase() === name.toLowerCase());
  const pid = known?.id || uid();
  set((s) => {
    if (known) {
      const p = s.people.find((x) => x.id === known.id);
      p.lastContact = Date.now();
      p.warmth = Math.min(5, (p.warmth || 1) + 1);
      if (email && !p.email) p.email = email;
      if (role && !p.role) p.role = role;
    } else
      s.people.push({
        id: pid,
        name,
        role,
        email,
        where: `Met doing “${q.title.slice(0, 70)}”`,
        warmth: 2,
        inField: true,
        source: "Met on a quest",
        lastContact: Date.now(),
        addedAt: Date.now(),
      });
    (s.quests[id].met ||= []).push({ name, role, email, personId: pid });
  });
  return pid;
}

// ---------- After a quest: how did it go? ----------
// Opens when a quest is marked done. Everything is optional and skippable; whatever is filled in
// is saved on the quest (and shows in its Notes tab), and people go to People.
export function openDebrief(id, after = () => {}) {
  const q0 = get().quests[id];
  if (!q0) return after();
  let feel = q0.debrief?.feel || 0;
  const { el, close } = sheet(
    `<div class="formSheet debrief"><h2>How did it <em>go?</em></h2>
    <p class="sub">${esc(q0.title)}</p>
    <h4 class="mini">How did it feel?</h4>
    <div class="feels" id="dbFeels">${FEEL_WORDS.map((n, i) => `<button data-f="${i + 1}" class="${feel === i + 1 ? "on" : ""}" aria-label="${n}" aria-pressed="${feel === i + 1}">${icon("face" + (i + 1))}<small>${n}</small></button>`).join("")}</div>
    <label class="field"><span>What happened?</span><textarea id="dbHow" rows="3" maxlength="800" placeholder="What did you do, what was it like, what surprised you?">${esc(q0.debrief?.how || "")}</textarea></label>
    <h4 class="mini">Who did you meet?</h4>
    <ul class="metList" id="dbMet"></ul>
    <div class="metAdd"><input id="dbName" class="setIn" maxlength="60" placeholder="Name" aria-label="Name"><input id="dbRole" class="setIn" maxlength="80" placeholder="What they do (optional)" aria-label="What they do"><input id="dbEmail" class="setIn" type="email" maxlength="80" placeholder="Email (optional)" aria-label="Email"><button class="btn ghost" id="dbAddP">${icon("plus")} Add person</button></div>
    <h4 class="mini">Pictures</h4>
    <div class="lgDay" id="dbPics"></div>
    <label class="field"><span>Anything useful you found out?</span><textarea id="dbInfo" rows="3" maxlength="1500" placeholder="Times, prices, names, links, what to do next time.">${esc(q0.info || "")}</textarea></label>
    <button class="btn coral wide" id="dbSave">Save <span class="xpHint">+3 XP</span></button>
    <button class="textBtn wide" id="dbSkip">Skip for now</button></div>`,
    { tall: true, onClose: () => after() },
  );
  const drawMet = () => {
    const met = get().quests[id].met || [];
    $("#dbMet", el).innerHTML = met.map((m, i) => `<li><span class="pAv">${esc((m.name || "?")[0])}</span><span class="mT"><b>${esc(m.name)}</b><small>${esc([m.role, m.email].filter(Boolean).join(" · "))}</small></span><button class="iconBtn sm" data-md="${i}" aria-label="Remove ${esc(m.name)}">${icon("close")}</button></li>`).join("");
    $$("[data-md]", el).forEach((b) => (b.onclick = () => (set((s) => void s.quests[id].met.splice(+b.dataset.md, 1)), drawMet())));
  };
  const drawPics = () => {
    const ph = get().quests[id].photos || [];
    $("#dbPics", el).innerHTML = `${ph.map((p) => `<span class="thumb big"><img src="${p}" alt=""></span>`).join("")}
      <label class="addPh">${icon("camera")}<span>Take a photo</span><input type="file" accept="image/*" capture="environment" id="dbCam" hidden></label>
      <label class="addPh alt">${icon("plus")}<span>Choose photos</span><input type="file" accept="image/*" multiple id="dbPick" hidden></label>`;
    for (const k of ["dbCam", "dbPick"])
      $("#" + k, el).onchange = async (e) => {
        const srcs = (await Promise.all([...e.target.files].map((f) => shrink(f)))).filter(Boolean);
        set((s) => void (s.quests[id].photos ||= []).push(...srcs));
        buzz("light");
        drawPics();
      };
  };
  drawMet();
  drawPics();
  $$("#dbFeels button", el).forEach(
    (b) =>
      (b.onclick = () => {
        feel = +b.dataset.f;
        $$("#dbFeels button", el).forEach((x) => {
          x.classList.toggle("on", x === b);
          x.setAttribute("aria-pressed", x === b);
        });
        buzz("light");
      }),
  );
  const addP = () => {
    const name = $("#dbName", el).value.trim();
    if (!name) return $("#dbName", el).focus();
    addMet(id, name, $("#dbRole", el).value.trim(), $("#dbEmail", el).value.trim());
    for (const k of ["dbName", "dbRole", "dbEmail"]) $("#" + k, el).value = "";
    buzz("success");
    drawMet();
  };
  $("#dbAddP", el).onclick = addP;
  $("#dbName", el).onkeydown = (e) => e.key === "Enter" && addP();
  $("#dbSkip", el).onclick = close;
  $("#dbSave", el).onclick = () => {
    const how = $("#dbHow", el).value.trim();
    const info = $("#dbInfo", el).value.trim();
    set((s) => {
      const q = s.quests[id];
      if (feel || how) q.debrief = { feel, how, at: Date.now() };
      q.info = info;
      const seed = s.ledger.find((e) => e.id === q.seedId);
      if (seed && feel) seed.feel = feel;
      addXP(s, 3);
    });
    toast("Saved to your quest. +3 XP", "good");
    close();
  };
}

// ---------- Notes tab ----------
export const notesCount = (q) => (q.plan ? 1 : 0) + (q.info ? 1 : 0) + (q.debrief?.how ? 1 : 0) + (q.photos || []).length + (q.met || []).length;

export function notesHTML(q) {
  const met = q.met || [];
  return `<div class="qNotes">
    <label class="field"><span>How I'll do this</span><textarea id="qnPlan" rows="4" maxlength="1200" placeholder="Where I'll go, when I'll leave, who I'll say hi to first, what I'll say.">${esc(q.plan || "")}</textarea></label>
    ${q.debrief ? `<div class="explain"><b>How it went${q.debrief.feel ? ": " + FEEL_WORDS[q.debrief.feel - 1] : ""}</b>${q.debrief.how ? `<br>${esc(q.debrief.how)}` : ""}</div>` : q.status === "done" ? `<button class="pill" id="qnDebrief">${icon("write")} Add how it went</button>` : ""}
    ${(q.photos || []).length ? `<h4 class="mini">Pictures</h4><div class="lgDay">${q.photos.map((p) => `<span class="thumb big"><img src="${p}" alt=""></span>`).join("")}</div>` : ""}
    <h4 class="mini">People I met</h4>
    <ul class="metList" id="metList">${met.map((m, i) => `<li><span class="pAv">${esc((m.name || "?")[0])}</span><span class="mT"><b>${esc(m.name)}</b><small>${esc([m.role, m.email].filter(Boolean).join(" · "))}</small></span><button class="iconBtn sm" data-md="${i}" aria-label="Remove ${esc(m.name)} from this quest">${icon("close")}</button></li>`).join("")}</ul>
    <div class="metAdd"><input id="mtName" class="setIn" maxlength="60" placeholder="Name" aria-label="Name"><input id="mtRole" class="setIn" maxlength="80" placeholder="What they do (optional)" aria-label="What they do"><input id="mtEmail" class="setIn" type="email" maxlength="80" placeholder="Email (optional)" aria-label="Email"><button class="btn ghost" id="mtGo">${icon("plus")} Add person</button></div>
    <p class="tiny">People you add here also go to your People tab, and Clover reminds you to follow up.</p>
    <h4 class="mini">Saved from this quest</h4>
    <ul class="savedList qnSaved">${(get().saved || []).filter((x) => x.from === q.id).map((x) => `<li><button class="svOpen" data-so="${x.id}"><span><b>${esc(x.title)}</b><small>${esc(x.url ? x.url.replace(/^https?:\/\/(www\.)?/, "").slice(0, 50) : x.mime || "File")}</small></span></button></li>`).join("")}</ul>
    <div class="metAdd"><input id="qsUrl" class="setIn" maxlength="500" placeholder="Paste a link: the form, a reel, a contact page" aria-label="Link"><input id="qsTitle" class="setIn" maxlength="100" placeholder="What it is (optional)" aria-label="What it is"><label class="pill sm">${icon("plus")} PDF or file<input type="file" id="qsFile" hidden></label><button class="btn ghost" id="qsGo">${icon("plus")} Save</button></div>
    <p class="tiny">Everything you save is also in Saved on Today.</p>
    <label class="field"><span>What I found out</span><textarea id="qnInfo" rows="4" maxlength="1500" placeholder="Times, prices, who's running it, a name to ask for, links, anything useful for next time.">${esc(q.info || "")}</textarea></label>
  </div>`;
}

export function wireNotes(el, id, refresh = () => {}) {
  const pane = $(".qNotes", el);
  if (!pane) return;
  const save = (key, val) => set((s) => void (s.quests[id][key] = val.trim()));
  $("#qnDebrief", pane) && ($("#qnDebrief", pane).onclick = () => openDebrief(id, () => refresh(true)));
  $("#qnPlan", pane).onchange = (e) => (save("plan", e.target.value), refresh());
  $("#qnInfo", pane).onchange = (e) => (save("info", e.target.value), refresh());
  const add = () => {
    const name = $("#mtName", pane).value.trim();
    if (!name) return $("#mtName", pane).focus();
    addMet(id, name, $("#mtRole", pane).value.trim(), $("#mtEmail", pane).value.trim());
    buzz("success");
    toast(`${name} is in your People`, "good");
    refresh(true);
  };
  $("#mtGo", pane).onclick = add;
  // Save links and files from this quest; they show here and in Saved.
  $("#qsGo", pane).onclick = () => {
    const url = $("#qsUrl", pane).value.trim();
    if (!url) return $("#qsUrl", pane).focus();
    saveResource({ url, title: $("#qsTitle", pane).value.trim(), from: id });
    buzz("success");
    toast("Saved", "good");
    refresh(true);
  };
  $("#qsFile", pane).onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 3e6) return toast("Files up to 3 MB. Save a link instead.");
    const data = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
    saveResource({ title: f.name, file: data, mime: f.type, from: id });
    toast("Saved", "good");
    refresh(true);
  };
  $$("[data-so]", pane).forEach((b) => (b.onclick = () => {
    const x = get().saved.find((y) => y.id === b.dataset.so);
    if (x?.url) return openLink(x.url);
    if (x?.file) { const a = document.createElement("a"); a.href = x.file; a.download = x.title; a.click(); }
  }));
  $("#mtName", pane).onkeydown = (e) => e.key === "Enter" && add();
  $$("[data-md]", pane).forEach(
    (b) =>
      (b.onclick = () => {
        set((s) => void s.quests[id].met.splice(+b.dataset.md, 1));
        refresh(true);
      }),
  );
}
