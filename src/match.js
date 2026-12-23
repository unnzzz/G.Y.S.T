// Matching, inside quests. Your asks for help reach people whose roles fit; their interest reaches
// you as a quest; once you both say yes, you each see the contact the other chose to share and talk
// on your own email, Instagram or WhatsApp. No chat in GYST. 18+, opt-in, report and block anywhere.
// state.match = { key, on, adult, roles, contact: { email, instagram, whatsapp }, feed, at, seen: {} }
import { get, set, uid, today } from "./store.js";
import { esc, icon, $, $$, buzz, toast, openLink, sendMail } from "./ui.js";
import { apiBase } from "./clover.js";
import { reelLink } from "./about.js";

const M = () => get().match || {};
const newKey = () => [...crypto.getRandomValues(new Uint8Array(32))].map((x) => x.toString(16).padStart(2, "0")).join("");
async function call(path, body = {}) {
  const r = await fetch(apiBase() + "/api/match/" + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: M().key, ...body }), signal: AbortSignal.timeout(20000) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j;
}
// Keep acronyms like DP or PA as they are; lowercase ordinary roles.
const rl = (r = "") => (/^[A-Z0-9&]{2,4}$/.test(r.trim()) ? r.trim() : r.trim().toLowerCase());
const firstName = (n = "") => n.split(" ")[0] || "them";
const PAY = { paid: "Paid", unpaid: "Passion project", deferred: "Deferred pay" };
const SAFETY = "Never pay to get work, meet somewhere public first, and look at their links before a shoot somewhere private.";

// ---------- Fetch what's waiting, and turn answers-needed into today's quests ----------
let lastFetch = 0;
export async function loadMatch() {
  const m = M();
  if (!m.on || !m.key) return false;
  // At most once a minute, so redraws never loop.
  if (Date.now() - lastFetch < 60e3 && !loadMatch.force) return false;
  loadMatch.force = false;
  lastFetch = Date.now();
  let feed;
  try {
    feed = await call("feed");
  } catch (e) {
    if (/not-joined/.test(e.message)) set((s) => void (s.match.on = false));
    return false;
  }
  set((s) => {
    s.match.feed = feed;
    s.match.at = Date.now();
    const seen = (s.match.seen ||= {});
    const add = (key, q) => {
      if (seen[key]) return;
      seen[key] = q.id;
      s.quests[q.id] = q;
      (s.deals[today()] ||= []).push(q.id);
    };
    // Someone on GYST needs what you do: one new ask a day goes straight onto Today, so you see it the same day.
    const todays = (s.deals[today()] || []).map((id) => s.quests[id]).filter((q) => q?.match?.type === "ask").length;
    const fresh = (feed.asks || []).find((a) => !seen["ask:" + a.id]);
    if (fresh && !todays)
      add("ask:" + fresh.id, base({ ...askQuest(fresh), id: uid() }));
    // Someone wants to help with your ask: answer today.
    for (const i of feed.incoming || [])
      add("in:" + i.ask + ":" + i.user, base({
        title: `${i.name} wants to be your ${rl(i.role)}`,
        kind: "ask", diff: "stretch",
        why: `For your ask: “${i.project}”. Look at their work, then say yes or no. Contacts are shared only if you say yes.`,
        steps: ["Open their reel or links", "Say yes if they fit, or no thanks", "If yes, reach out the same day"],
        match: { type: "incoming", ...i },
      }));
    // You both said yes: reach out on your own email, Instagram or WhatsApp.
    for (const x of feed.matched || [])
      add("ok:" + x.ask + ":" + x.user, base({
        title: x.mine ? `Reach out to ${x.name} about your ${rl(x.role)} ask` : `Reach out to ${x.name}: you're their ${rl(x.role)}`,
        kind: "follow", diff: "stretch",
        why: `You both said yes. ${x.project}`,
        steps: ["Send the note below on the app they prefer", "Set a call or a coffee this week", SAFETY],
        match: { type: "matched", ...x },
      }));
  });
  return true;
}
export const refreshMatch = () => ((loadMatch.force = true), loadMatch());
const askQuest = (a) => ({
  id: "m:" + a.id,
  kind: "apply", diff: "stretch", min: 15, wanted: true, niche: true,
  title: `Reply to ${a.name}: needs a ${rl(a.role)}`,
  why: `${a.name} posted this on GYST${a.city ? " for " + a.city : ""}, so they're looking right now. Reply today.`,
  steps: ["Read the ask and look at their links", "Tap I'm interested and add your reel", "If they say yes, you'll both get each other's contact"],
  match: { type: "ask", ...a },
  source: "From GYST matching",
});
const base = (q) => ({ id: uid(), template: "match", min: 10, status: "open", createdAt: Date.now(), done: [], source: "From GYST matching", ...q });

// ---------- Asks that fit you, as candidates for the daily deal ----------
export function matchCandidates() {
  const m = M();
  if (!m.on) return [];
  const answered = new Set(Object.keys(m.seen || {}));
  const asks = (m.feed?.asks || []).filter((a) => !answered.has("ask:" + a.id)).map(askQuest);
  // Once a week: a calm nudge to look for a collaborator. Saying what you're looking for is a lucky habit.
  const recent = (m.feed?.mine || []).some((x) => Date.now() - x.created < 7 * 864e5);
  const domain = get().profile.domain;
  const askQ = recent || domain === "love" ? [] : [{
    id: "m:askweek:" + Math.floor(Date.now() / (7 * 864e5)),
    kind: "ask", diff: "wild", min: 10,
    title: "Find your next collaborator",
    why: "Think of one person who'd make your next step easier: a DP, an editor, a co-founder, a mentor. GYST quietly shows it to people nearby whose skills fit, and they get in touch only if they're interested.",
    steps: ["Think of the role that would make your next step easier", "Describe the project in a line", "Say if it's paid or a passion project"],
    match: { type: "post" },
    source: "From GYST matching",
  }];
  return [...asks, ...askQ];
}

// ---------- In a quest ----------
export function matchCard(q) {
  const x = q.match;
  if (!x) return "";
  const links = (l = []) => l.map((u) => `<button class="pill" data-href="${esc(u)}">${icon("link")} ${esc(u.replace(/^https?:\/\/(www\.)?/, "").slice(0, 32))}</button>`).join("");
  const report = (user) => user ? `<p class="tiny mReport"><button class="textBtn" data-mrep="${esc(user)}">Report</button> · <button class="textBtn" data-mblock="${esc(user)}">Block</button></p>` : "";
  if (!M().on) return `<section class="spec matchSpec"><h4 class="mini">Turn on matching for this</h4>${matchFormHTML()}</section>`;
  if (x.type === "post")
    return `<section class="spec matchSpec"><h4 class="mini">Who you're looking for</h4>
      <label class="field"><span>Who would make this easier?</span><input id="mRole" maxlength="50" placeholder="e.g. DP, editor, co-founder"></label>
      <label class="field"><span>The project, in a line or two</span><textarea id="mProj" rows="3" maxlength="300" placeholder="3-day horror short in Ypsilanti, need a DP with their own camera"></textarea></label>
      <label class="field"><span>When</span><input id="mDates" maxlength="60" placeholder="Feb 6 to 8"></label>
      <div class="seg2" role="radiogroup" aria-label="Pay"><button data-pay="paid">Paid</button><button data-pay="unpaid">Passion project</button></div>
      <button class="btn coral wide" id="mPost">Find them</button>
      <p class="tiny">Shown to people 18+ whose skills fit, near ${esc(get().profile.city || "you")}. They can say they're interested; you decide. Contacts are shared only when you both say yes.</p></section>`;
  if (x.type === "ask")
    return `<section class="spec matchSpec"><h4 class="mini">The ask</h4>
      <p><b>${esc(x.name)}</b> needs a ${esc(x.role)}. ${esc(x.project)}</p>
      <p class="tiny">${[x.dates, PAY[x.pay], x.city].filter(Boolean).map(esc).join(" · ")}</p>
      <div class="specBtns">${links(x.links)}</div>
      <label class="field"><span>A line about you</span><textarea id="mNote" rows="3" maxlength="400" placeholder="Shot two shorts on an FX3. Free Feb 6 to 8.">${esc(x.note || "")}</textarea></label>
      <label class="field"><span>Your reel or best work</span><input id="mLink" maxlength="300" value="${esc(reelLink())}" placeholder="https://vimeo.com/…"></label>
      <div class="row"><button class="btn ghost" id="mPass">Not for me</button><button class="btn coral" id="mYes">I'm interested</button></div>
      <p class="tiny">${SAFETY}</p>${report(x.uid || x.user)}</section>`;
  if (x.type === "incoming")
    return `<section class="spec matchSpec"><h4 class="mini">${esc(x.name)}</h4>
      ${x.note ? `<p>“${esc(x.note)}”</p>` : ""}
      <div class="specBtns">${x.link ? `<button class="pill" data-href="${esc(x.link)}">${icon("link")} Their reel</button>` : ""}${links(x.links)}</div>
      <div class="row"><button class="btn ghost" id="mNo">No thanks</button><button class="btn coral" id="mOk">Yes, share contacts</button></div>
      <p class="tiny">If you say yes, you both see the contact the other chose to share.</p>${report(x.user)}</section>`;
  if (x.type === "matched") {
    const me = get().profile.name || "";
    const note = x.mine
      ? `Hi ${firstName(x.name)}, it's ${me} from GYST. Thanks for offering to be the ${rl(x.role)} on my project. Could we talk this week? A quick call or coffee works.`
      : `Hi ${firstName(x.name)}, it's ${me} from GYST. I'd love to be the ${rl(x.role)} on your project. Here's my work: ${reelLink() || "[your reel]"}. When's good to talk?`;
    const c = x.contact || {};
    return `<section class="spec matchSpec"><h4 class="mini">Reach ${esc(firstName(x.name))}</h4>
      <label class="field"><textarea id="mMsg" rows="4">${esc(note)}</textarea></label>
      <div class="specBtns">
        ${c.email ? `<button class="pill" data-mmail="${esc(c.email)}">${icon("mail")} Email</button>` : ""}
        ${c.whatsapp ? `<button class="pill" data-mwa="${esc(c.whatsapp)}">${icon("chat")} WhatsApp</button>` : ""}
        ${c.instagram ? `<button class="pill" data-mig="${esc(c.instagram)}">${icon("link")} Instagram @${esc(c.instagram)}</button>` : ""}
        ${links(x.links)}
      </div>
      <p class="tiny">${SAFETY}</p>
      <h4 class="mini">After you've worked together</h4>
      ${x.feedback == null ? `<div class="row"><button class="btn ghost" data-mfb="1">Went well</button><button class="btn ghost" data-mfb="0">Had an issue</button></div>` : `<p class="tiny">Thanks, noted.</p>`}
      ${report(x.user)}</section>`;
  }
  return "";
}

export function wireMatch(el, id, refresh = () => {}) {
  const q = get().quests[id];
  const x = q?.match;
  if (!x) return;
  const busy = async (btn, fn) => {
    btn.disabled = true;
    try {
      await fn();
    } catch (e) {
      toast(String(e.message || e));
    }
    btn.disabled = false;
  };
  const seen = (k) => set((s) => void ((s.match.seen ||= {})[k] = id));
  if (!M().on) return wireMatchSettings(el, () => refresh());
  if (x.type === "post") {
    let pay = "";
    $$("[data-pay]", el).forEach((b) => (b.onclick = () => {
      pay = b.dataset.pay;
      $$("[data-pay]", el).forEach((y) => y.classList.toggle("on", y === b));
    }));
    $("#mPost", el).onclick = (e) => busy(e.target, async () => {
      const r = await call("ask", { role: $("#mRole", el).value, project: $("#mProj", el).value, dates: $("#mDates", el).value, pay, city: get().profile.city });
      toast(r.held ? "Got it. A quick check first, then it goes out." : "Out it goes. You'll get a quest when someone's interested.", "good");
      set((s) => void (s.quests[id].status = "done", (s.quests[id].doneAt = Date.now())));
      buzz("success");
      refreshMatch();
      refresh();
    });
  }
  if (x.type === "ask") {
    $("#mYes", el).onclick = (e) => busy(e.target, async () => {
      await call("interest", { ask: x.id, note: $("#mNote", el).value, link: $("#mLink", el).value });
      seen("ask:" + x.id);
      set((s) => void (s.quests[id].status = "done", (s.quests[id].doneAt = Date.now())));
      toast(`Sent. If ${firstName(x.name)} says yes, you'll both get each other's contact.`, "good");
      buzz("success");
      refresh();
    });
    $("#mPass", el).onclick = (e) => busy(e.target, async () => {
      await call("interest", { ask: x.id, pass: true });
      seen("ask:" + x.id);
      set((s) => void (s.quests[id].status = "skipped"));
      refresh();
    });
  }
  if (x.type === "incoming") {
    const decide = (yes) => (e) => busy(e.target, async () => {
      await call("decide", { ask: x.ask, user: x.user, yes });
      set((s) => void ((s.quests[id].status = yes ? "done" : "skipped"), yes && (s.quests[id].doneAt = Date.now())));
      toast(yes ? "Contacts shared. A quest to reach out is on Today." : "Okay, they won't see it again.", "good");
      await refreshMatch();
      refresh();
    });
    $("#mOk", el).onclick = decide(true);
    $("#mNo", el).onclick = decide(false);
  }
  if (x.type === "matched") {
    const msg = () => $("#mMsg", el).value;
    $("[data-mmail]", el) && ($("[data-mmail]", el).onclick = () => sendMail($("[data-mmail]", el).dataset.mmail, "From GYST: " + x.role, msg()));
    $("[data-mwa]", el) && ($("[data-mwa]", el).onclick = () => openLink(`https://wa.me/${$("[data-mwa]", el).dataset.mwa.replace(/[^\d]/g, "")}?text=${encodeURIComponent(msg())}`));
    $("[data-mig]", el) && ($("[data-mig]", el).onclick = () => (navigator.clipboard?.writeText(msg()).catch(() => {}), toast("Message copied. Paste it in their DMs."), openLink("https://instagram.com/" + $("[data-mig]", el).dataset.mig)));
    $$("[data-mfb]", el).forEach((b) => (b.onclick = () => busy(b, async () => {
      const ok = b.dataset.mfb === "1";
      const reason = ok ? "" : prompt("What happened? Only the GYST team sees this.") || "";
      await call("feedback", { ask: x.ask, ok, reason });
      set((s) => void (s.quests[id].match.feedback = ok));
      toast(ok ? "Glad it went well." : "Thanks for telling us. We'll review it.", "good");
      refresh();
    })));
  }
  $$("[data-mrep]", el).forEach((b) => (b.onclick = () => busy(b, async () => {
    const reason = prompt("What's wrong? Only the GYST team sees this.");
    if (reason == null) return;
    await call("report", { user: b.dataset.mrep, reason, kind: x.type });
    set((s) => void (s.quests[id].status = "skipped"));
    toast("Reported and blocked. You won't see each other again.", "good");
    refresh();
  })));
  $$("[data-mblock]", el).forEach((b) => (b.onclick = () => busy(b, async () => {
    await call("block", { user: b.dataset.mblock });
    set((s) => void (s.quests[id].status = "skipped"));
    toast("Blocked. You won't see each other again.", "good");
    refresh();
  })));
}

// ---------- Opt in: one card, used at the end of setup, inside a quest, and in Settings ----------
// A best guess at what you can help with, from your goal ("become a cinematographer") and niche.
export function guessRoles(p = get().profile) {
  const out = [];
  for (const t of [p.goal, ...(p.goals || []).map((g) => g.text)].filter(Boolean)) {
    const m = String(t).match(/\b(?:become|be|work as|working as|get hired as|as)\s+(?:an?\s+)?([a-z][a-z \-]{2,30}?)(?:\s+(?:in|at|for|and|by|who|with)\b|[.,!]|$)/i);
    if (m) out.push(m[1].trim().replace(/\b\w/g, (c) => c.toUpperCase()));
  }
  if (p.lane) out.push(p.lane);
  return [...new Set(out)].slice(0, 3);
}
export function matchFormHTML({ profile = get().profile, intro = true } = {}) {
  const m = M();
  const roles = m.roles?.length ? m.roles : guessRoles(profile);
  const c = m.contact || {};
  return `<div class="mSet">
    ${intro ? `<p class="setP">When someone near you needs what you do, their ask shows up as a quest. When you're looking for a collaborator, GYST finds them for you. No chat: once you both say yes, you each see the contact the other chose to share.</p>` : ""}
    <label class="field"><span>What can you help with?</span><input id="msRoles" maxlength="160" placeholder="e.g. Cinematographer, Editor" value="${esc(roles.join(", "))}"></label>
    <label class="field"><span>How people can reach you, once you say yes</span><input id="msEmail" type="email" maxlength="120" value="${esc(c.email || "")}" placeholder="Email (a work email is best)"></label>
    <label class="field"><input id="msIg" maxlength="40" value="${esc(c.instagram || "")}" placeholder="Instagram @handle (optional)" aria-label="Instagram"></label>
    <label class="field"><input id="msWa" maxlength="20" value="${esc(c.whatsapp || "")}" placeholder="WhatsApp number (optional)" aria-label="WhatsApp"></label>
    <label class="checkRow"><input type="checkbox" id="msAdult" ${m.adult ? "checked" : ""}> I'm 18 or older</label>
    <div class="row"><button class="btn primary" id="msSave">${m.on ? "Save" : "Turn on"}</button>${m.on ? `<button class="btn ghost" id="msLeave">Turn off and delete</button>` : ""}</div>
    <p class="tiny" id="msMsg" aria-live="polite">${m.on ? `On. ${(m.feed?.asks || []).length} asks fit you right now.` : ""}</p>
  </div>`;
}
export function matchSettingsHTML() {
  return `<h3 class="setH">People looking for you</h3>${matchFormHTML()}`;
}
// `who` lets setup pass a name and city before the profile is saved.
export function wireMatchSettings(el, done, who = {}) {
  if (!$("#msSave", el)) return;
  $("#msSave", el).onclick = async () => {
    const msg = $("#msMsg", el);
    const roles = $("#msRoles", el).value.split(",").map((r) => r.trim()).filter(Boolean);
    const contact = { email: $("#msEmail", el).value.trim(), instagram: $("#msIg", el).value.trim(), whatsapp: $("#msWa", el).value.trim() };
    const adult = $("#msAdult", el).checked;
    if (!adult) return (msg.textContent = "Matching is for people 18 and over.");
    if (!roles.length) return (msg.textContent = "Add at least one thing you can help with.");
    if (!contact.email && !contact.instagram && !contact.whatsapp) return (msg.textContent = "Add one way for people to reach you.");
    set((s) => void (s.match = { ...(s.match || {}), key: s.match?.key || newKey(), roles, contact, adult }));
    const btn = $("#msSave", el);
    btn.disabled = true;
    try {
      const p = { ...get().profile, ...who };
      await call("me", { name: p.name, roles, city: p.city, contact, adult, links: [reelLink()].filter(Boolean) });
      set((s) => void (s.match.on = true));
      await refreshMatch();
      toast("Matching is on", "good");
      buzz("success");
      done(true);
    } catch (e) {
      msg.textContent = /fetch|network|Failed/i.test(e.message) ? "Couldn't reach GYST's server. Try again in a moment." : String(e.message || e);
    }
    btn.disabled = false;
  };
  $("#msLeave", el) && ($("#msLeave", el).onclick = async () => {
    if (!confirm("Turn off matching and delete your asks and matches?")) return;
    try {
      await call("leave");
    } catch {}
    set((s) => void (s.match = { on: false }));
    toast("Matching is off and your data is deleted");
    done(false);
  });
}
