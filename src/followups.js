// Clover follows up on every quest:
// 1. When a quest's time has passed and it's still open: "How did it go?"
// 2. Three days after a finished quest, if nothing has been logged from it: "Anything come back?"
import { get, set, uid, today } from "./store.js";
import { esc, icon, toast, buzz } from "./ui.js";

const H = 3600e3;
const D = 24 * H;

// When a quest's time is over. Dated events end 2h after they start (or at their hold end);
// daily cards end at midnight of the day they were dealt.
export function dueAt(q, dealtOn) {
  if (q.hold?.end) return +new Date(q.hold.end);
  if (q.date) {
    const t = +new Date(q.date.length <= 10 ? q.date + "T19:00:00" : q.date);
    return isNaN(t) ? null : t + 2 * H;
  }
  if (dealtOn) return +new Date(dealtOn + "T23:59:59");
  return null;
}

function dealtDays(s) {
  const m = {};
  for (const [day, ids] of Object.entries(s.deals || {}))
    for (const id of ids) m[id] ||= day;
  return m;
}

export function pending(s = get(), now = Date.now()) {
  const dealt = dealtDays(s);
  const traced = new Set(
    s.ledger.filter((e) => e.type === "win" && e.from).map((e) => e.from),
  );
  const out = [];
  for (const q of Object.values(s.quests || {})) {
    const f = q.follow || {};
    if (f.snooze && f.snooze > now) continue;
    if (["open", "planned"].includes(q.status || "open") && !f.how) {
      const due = dueAt(q, dealt[q.id]);
      // Only recent ones: older than two weeks is history, not a follow-up.
      if (due && due < now && due > now - 14 * D)
        out.push({ type: "how", q, at: due });
    } else if (q.status === "done" && f.how === "done" && !f.met && q.personId == null && q.kind === "show_up") {
      out.push({ type: "met", q, at: q.doneAt || now });
    } else if (
      q.status === "done" &&
      q.doneAt &&
      q.doneAt < now - 3 * D &&
      q.doneAt > now - 21 * D &&
      !f.back &&
      !(q.seedId && traced.has(q.seedId)) &&
      !q.isSample
    ) {
      out.push({ type: "back", q, at: q.doneAt + 3 * D });
    }
  }
  return out.sort((a, b) => b.at - a.at);
}

const ago = (t) => {
  const h = Math.round((Date.now() - t) / H);
  if (h < 1) return "just now";
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
};

const setFollow = (id, patch) =>
  set((s) => {
    const q = s.quests[id];
    if (q) q.follow = { ...(q.follow || {}), ...patch, at: Date.now() };
  });

// The card at the top of Today. Shows one follow-up at a time.
export function followCard() {
  const list = pending();
  if (!list.length) return "";
  const f = list[0];
  const q = f.q;
  const more = list.length > 1 ? `<small class="fuMore">${list.length - 1} more after this</small>` : "";
  const title = esc(q.title.replace(/^Go to /, ""));
  if (f.type === "how")
    return `<section class="card followUp" data-id="${q.id}" data-type="how">
      <p class="eyebrow">${icon("clock")} Clover is checking in · ended ${ago(f.at)}</p>
      <h3>Did you get to this one?</h3>
      <p class="fuQuest">${title}</p>
      <div class="fuActs">
        <button class="btn coral" data-fu="done">${icon("check")} I did it</button>
        <button class="btn ghost" data-fu="later">Still on it, remind me tomorrow</button>
        <button class="btn ghost" data-fu="missed">Didn't happen</button>
      </div>${more}
    </section>`;
  if (f.type === "met")
    return `<section class="card followUp" data-id="${q.id}" data-type="met">
      <p class="eyebrow">${icon("people")} Quick one</p>
      <h3>Did you meet anyone?</h3>
      <p class="fuQuest">${title}</p>
      <p class="sub">Add them now while you remember their name. Clover will suggest when to follow up.</p>
      <div class="fuActs">
        <button class="btn coral" data-fu="add">Add who I met</button>
        <button class="btn ghost" data-fu="nobody">No one this time</button>
      </div>${more}
    </section>`;
  return `<section class="card followUp" data-id="${q.id}" data-type="back">
      <p class="eyebrow">${icon("clock")} Done ${ago(q.doneAt)}</p>
      <h3>Did anything come back?</h3>
      <p class="fuQuest">${title}</p>
      <p class="sub">A reply, an intro, an invite. Logging it shows which quests pay off for you.</p>
      <div class="fuActs">
        <button class="btn coral" data-fu="yes">Yes, log it</button>
        <button class="btn ghost" data-fu="nudge">Not yet, nudge them</button>
        <button class="btn ghost" data-fu="drop">Nothing, that's fine</button>
      </div>${more}
    </section>`;
}

// deps come from app.js / views.js so this module stays import-cycle free.
export function wireFollow(v, { markDone, openWin, openAddPerson, rerender }) {
  const card = v.querySelector(".followUp");
  if (!card) return;
  const id = card.dataset.id;
  card.querySelectorAll("[data-fu]").forEach(
    (b) =>
      (b.onclick = () => {
        const a = b.dataset.fu;
        const q = get().quests[id];
        buzz("light");
        if (a === "done") {
          setFollow(id, { how: "done" });
          const { gain } = markDone(id);
          toast(`Logged. +${gain} XP`, "gold");
        } else if (a === "later") {
          setFollow(id, { snooze: Date.now() + D });
          toast("Clover will ask again tomorrow");
        } else if (a === "missed") {
          set((s) => {
            const qq = s.quests[id];
            qq.status = "skipped";
            qq.follow = { ...(qq.follow || {}), how: "missed", at: Date.now() };
            (s.feedback[qq.kind] ||= { done: 0, skipped: 0, wins: 0 }).skipped++;
          });
          toast("No problem. Clover will deal fewer like it.");
        } else if (a === "add") {
          setFollow(id, { met: true });
          openAddPerson({ where: q.title.replace(/^Go to /, "") });
        } else if (a === "nobody") {
          setFollow(id, { met: true });
        } else if (a === "yes") {
          setFollow(id, { back: "yes" });
          openWin(q.seedId);
        } else if (a === "nudge") {
          setFollow(id, { back: "nudged" });
          addNudge(q);
          toast("Added a follow-up quest for today");
        } else if (a === "drop") {
          setFollow(id, { back: "none" });
        }
        rerender();
      }),
  );
}

// A short, polite follow-up quest, dealt onto today.
export function addNudge(q) {
  const s = get();
  const person = q.personId ? s.people.find((p) => p.id === q.personId) : null;
  const first = person ? person.name.split(" ")[0] : null;
  const nid = uid();
  set((st) => {
    st.quests[nid] = {
      id: nid,
      kind: "ask",
      diff: "easy",
      min: 5,
      title: first ? `Follow up with ${first}` : `Follow up on "${q.title}"`,
      why: "Most replies come after the second message. A short, friendly nudge is normal.",
      steps: [
        "Reply in the same thread so they have the context",
        "Two lines: a reminder and one easy question",
        "If there's still nothing in a week, let it go",
      ],
      draft: `Hi ${first || "there"},\n\nJust floating this back up in case it got buried. Would you have 10 minutes in the next couple of weeks?\n\n${s.profile.name || ""}`,
      personId: q.personId || null,
      status: "open",
      createdAt: Date.now(),
      followOf: q.id,
    };
    (st.deals[today()] ||= []).push(nid);
  });
  return nid;
}

// Native reminders at each quest's end time (iOS). ids 100-163.
export function followNotifications(s = get(), now = Date.now()) {
  const dealt = dealtDays(s);
  return Object.values(s.quests || {})
    .filter((q) => ["open", "planned"].includes(q.status || "open") && !q.follow?.how)
    .map((q) => ({ q, at: dueAt(q, dealt[q.id]) }))
    .filter((x) => x.at && x.at > now && x.at < now + 30 * D)
    .sort((a, b) => a.at - b.at)
    .slice(0, 64)
    .map((x, k) => ({
      id: 100 + k,
      title: "How did it go? 🍀",
      body: x.q.title,
      schedule: { at: new Date(x.at + 30 * 60e3) },
    }));
}
