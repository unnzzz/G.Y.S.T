// Inside a quest: where to post it, a Notes tab for how you'll do it, people you met and what you found out.
// Everything here is typed or tapped by the person; nothing is guessed about other people.
import { get, set, uid } from "./store.js";
import { esc, icon, $, $$, buzz, toast, openLink } from "./ui.js";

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
export const isPosting = (q) => q.kind === "show" || POST_WORDS.test(q.title) || POST_WORDS.test((q.steps || []).join(" "));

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
    <p class="tiny">Pick one or two channels. Copy the caption, open the channel, post, then tick it.</p>
    <ul class="postList">${keys
      .map((k) => `<li class="${posted[k] ? "on" : ""}"><button class="pCk" data-pk="${k}" aria-pressed="${!!posted[k]}" aria-label="Posted on ${esc(C[k][0])}">${icon("check")}</button><span class="pT"><b>${esc(C[k][0])}</b><small>${esc(C[k][1])}</small></span><button class="pill sm" data-po="${k}">${icon("link")} Open</button></li>`)
      .join("")}</ul>
    <label class="field"><span>Caption</span><textarea id="capTxt" rows="4" maxlength="600">${esc(captionFor(q))}</textarea></label>
    <div class="dActs"><button class="pill" id="capCopy">${icon("copy")} Copy caption</button></div></section>`;
}

export function wirePost(el, id) {
  const box = $("#postBox", el);
  if (!box) return;
  const cap = () => $("#capTxt", box).value;
  $("#capTxt", box).onchange = () => set((s) => void (s.quests[id].caption = cap()));
  $("#capCopy", box).onclick = async () => {
    set((s) => void (s.quests[id].caption = cap()));
    try {
      await navigator.clipboard.writeText(cap());
      toast("Caption copied", "good");
    } catch {
      toast("Select the caption and copy it", "info");
    }
  };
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

// ---------- Notes tab ----------
export const notesCount = (q) => (q.plan ? 1 : 0) + (q.info ? 1 : 0) + (q.met || []).length;

export function notesHTML(q) {
  const met = q.met || [];
  return `<div class="qNotes">
    <label class="field"><span>How I'll do this</span><textarea id="qnPlan" rows="4" maxlength="1200" placeholder="Where I'll go, when I'll leave, who I'll say hi to first, what I'll say.">${esc(q.plan || "")}</textarea></label>
    <h4 class="mini">People I met</h4>
    <ul class="metList" id="metList">${met.map((m, i) => `<li><span class="pAv">${esc((m.name || "?")[0])}</span><span class="mT"><b>${esc(m.name)}</b><small>${esc([m.role, m.email].filter(Boolean).join(" · "))}</small></span><button class="iconBtn sm" data-md="${i}" aria-label="Remove ${esc(m.name)} from this quest">${icon("close")}</button></li>`).join("")}</ul>
    <div class="metAdd"><input id="mtName" class="setIn" maxlength="60" placeholder="Name" aria-label="Name"><input id="mtRole" class="setIn" maxlength="80" placeholder="What they do (optional)" aria-label="What they do"><input id="mtEmail" class="setIn" type="email" maxlength="80" placeholder="Email (optional)" aria-label="Email"><button class="btn ghost" id="mtGo">${icon("plus")} Add person</button></div>
    <p class="tiny">People you add here also go to your People tab, and Clover reminds you to follow up.</p>
    <label class="field"><span>What I found out</span><textarea id="qnInfo" rows="4" maxlength="1500" placeholder="Times, prices, who's running it, a name to ask for, links, anything useful for next time.">${esc(q.info || "")}</textarea></label>
  </div>`;
}

export function wireNotes(el, id, refresh = () => {}) {
  const pane = $(".qNotes", el);
  if (!pane) return;
  const save = (key, val) => set((s) => void (s.quests[id][key] = val.trim()));
  $("#qnPlan", pane).onchange = (e) => (save("plan", e.target.value), refresh());
  $("#qnInfo", pane).onchange = (e) => (save("info", e.target.value), refresh());
  const add = () => {
    const name = $("#mtName", pane).value.trim();
    if (!name) return $("#mtName", pane).focus();
    const role = $("#mtRole", pane).value.trim();
    const email = $("#mtEmail", pane).value.trim();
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
    buzz("success");
    toast(`${name} is in your People`, "good");
    refresh(true);
  };
  $("#mtGo", pane).onclick = add;
  $("#mtName", pane).onkeydown = (e) => e.key === "Enter" && add();
  $$("[data-md]", pane).forEach(
    (b) =>
      (b.onclick = () => {
        set((s) => void s.quests[id].met.splice(+b.dataset.md, 1));
        refresh(true);
      }),
  );
}
