// Garden (ledger), People constellation, Vision board, Profile, Weekly luck letter.
import {
  get,
  set,
  uid,
  addXP,
  XP,
  award,
  level,
  streak,
  exportData,
  reset,
  BADGES,
  today,
} from "./store.js";
import {
  SECTORS,
  sector,
  KINDS,
  surface,
  questFromText,
  detect,
  targetsFor,
  CIRCLE,
  milestonesFor,
} from "./engine.js";
import { cloverSVG } from "./clover.js";
import {
  esc,
  icon,
  $,
  $$,
  sheet,
  toast,
  confetti,
  buzz,
  shareText,
  openLink,
  mailLink,
} from "./ui.js";
import { go, rerender, openWin, openQuest } from "./app.js";
import { scheduleReminders, clearOpportunityCache } from "./data.js";
import { networkRows, wireNetworks } from "./networks.js";
import { loadSample, clearSample } from "./sample.js";

const day = 86400000;
const ago = (t) => {
  const d = Math.floor((Date.now() - t) / day);
  return d <= 0
    ? "today"
    : d === 1
      ? "yesterday"
      : d < 30
        ? `${d} days ago`
        : `${Math.floor(d / 30)} mo ago`;
};

// ---------- Garden ----------
export function renderGarden(v) {
  const s = get();
  const seeds = s.ledger.filter((e) => e.type === "seed");
  const wins = s.ledger.filter((e) => e.type === "win");
  const harvested = new Set(wins.map((w) => w.from).filter(Boolean));
  const sprouting = seeds.filter(
    (e) => !harvested.has(e.id) && Date.now() - e.at > 2 * day,
  );
  const sf = surface();
  const sectors = s.profile.sectors.length ? s.profile.sectors : ["career"];
  const kindStats = Object.keys(KINDS).map((k) => {
    const n = seeds.filter((e) => e.kind === k).length;
    const w = wins.filter(
      (x) => seeds.find((e) => e.id === x.from)?.kind === k,
    ).length;
    return { k, n, w, rate: n ? w / n : 0 };
  });
  const best = [...kindStats]
    .filter((x) => x.n)
    .sort((a, b) => b.rate - a.rate || b.n - a.n)[0];
  const maxN = Math.max(1, ...kindStats.map((x) => x.n));
  const stage = (e) =>
    harvested.has(e.id)
      ? "bloom"
      : Date.now() - e.at > 2 * day
        ? "sprout"
        : "seed";
  const plant = { seed: "🌰", sprout: "🌱", bloom: "🌸" };
  const sectorOf = (e) => {
    const q = s.quests[e.questId];
    return q?.sector || sectors[0];
  };
  v.innerHTML = `
  <header class="pageHead"><p class="eyebrow">Luck ledger</p><h1>Your <em>garden</em></h1><p class="sub">Every action is a seed. When something comes back, the seed that caused it blooms.</p></header>
  <section class="ledgerStats">
    <div><b>${seeds.length}</b><small>Seeds planted</small></div>
    <div><b>${sprouting.length}</b><small>Sprouting</small></div>
    <div class="gold"><b>${wins.length}</b><small>Harvested</small></div>
  </section>
  <section class="beds">
    ${sectors
      .map((id) => {
        const sec = sector(id);
        const mine = seeds.filter(
          (e) => sectorOf(e) === id || sectors.length === 1,
        );
        return `<div class="bed c-${sec.color}"><div class="bedHead"><span>${sec.emoji} ${sec.label}</span><small>${mine.length} seed${mine.length === 1 ? "" : "s"}</small></div>
      <div class="soil">${
        mine.length
          ? mine
              .slice(-24)
              .map(
                (e, k) =>
                  `<button class="plant ${stage(e)}" data-id="${e.id}" style="--k:${k};--x:${(k * 37) % 92}%;--y:${(k * 53) % 46}px" title="${esc(e.text)}">${plant[stage(e)]}</button>`,
              )
              .join("")
          : `<p class="empty">Do a quest and your first seed lands here 🌱</p>`
      }</div></div>`;
      })
      .join("")}
  </section>
  <svg class="threads" aria-hidden="true"></svg>

  <section class="card">
    <h3>Which channels pay off for you</h3>
    <p class="sub">${best ? `Best so far: <b>${KINDS[best.k].icon} ${KINDS[best.k].label}</b>${best.w ? ` (${Math.round(best.rate * 100)}% came back)` : ""}. Clover deals more of what works.` : "After a few quests you'll see what's working."}</p>
    <div class="bars">${kindStats.map((x) => `<div class="barRow"><span>${KINDS[x.k].icon} ${KINDS[x.k].label}</span><div class="bar"><i style="width:${(x.n / maxN) * 100}%"></i><i class="w" style="width:${(x.w / maxN) * 100}%"></i></div><b>${x.n}${x.w ? ` · ${x.w}🌸` : ""}</b></div>`).join("")}</div>
    <div class="surfaceMeter"><div><b>${sf.score}</b><small>/100 luck surface</small></div><p class="sub">${sf.channels} of 7 channels used in 30 days. Widening channels raises your odds more than repeating one.</p></div>
  </section>

  <div class="rowBtns"><button class="btn coral" id="win">🌸 Something came back</button><button class="btn ghost" id="letter">💌 Weekly letter</button></div>

  <section class="card">
    <h3>Ledger</h3>
    <ul class="timeline">${
      [...s.ledger]
        .reverse()
        .slice(0, 40)
        .map(
          (e) =>
            `<li class="t-${e.type}"><span class="dot">${{ seed: "🌱", win: "🌸", answer: "💬", checkin: "🌙", rest: "😴", start: "🍀" }[e.type] || "•"}</span><div><b>${esc(e.text)}</b><small>${ago(e.at)}${e.type === "win" && e.from ? ` · traced to “${esc(s.ledger.find((x) => x.id === e.from)?.text || "")}”` : ""}</small></div></li>`,
        )
        .join("") ||
      `<li><div><b>Nothing yet</b><small>Your story starts with one seed.</small></div></li>`
    }</ul>
  </section><div class="spacer"></div>`;
  $("#win", v).onclick = () => openWin();
  $("#letter", v).onclick = openLetter;
  $$(".plant", v).forEach(
    (p) =>
      (p.onclick = () => {
        const e = s.ledger.find((x) => x.id === p.dataset.id);
        const w = wins.find((x) => x.from === e.id);
        buzz("light");
        sheet(
          `<div class="plantSheet"><div class="big">${plant[stage(e)]}</div><h3>${esc(e.text)}</h3><p class="sub">Planted ${ago(e.at)} · ${KINDS[e.kind]?.label || ""}</p>${w ? `<div class="goldThread"><span>✨</span><p><b>Bloomed:</b> ${esc(w.text)}<br><small>${ago(w.at)}</small></p></div>` : `<p class="sub">Still growing. Luck shows up late, sometimes months later.</p><button class="btn coral wide" id="pw">It bloomed! Log what came back</button>`}</div>`,
        )
          .el.querySelector("#pw")
          ?.addEventListener("click", () => openWin(e.id));
      }),
  );
  // Gold threads between bloomed plants and their win entries in the timeline (visual flourish).
  requestAnimationFrame(() => {
    const svg = $(".threads", v);
    const blooms = $$(".plant.bloom", v);
    if (!svg || !blooms.length) return;
    const vb = v.getBoundingClientRect();
    svg.setAttribute("viewBox", `0 0 ${vb.width} ${v.scrollHeight}`);
    svg.style.height = v.scrollHeight + "px";
    const target = $(".ledgerStats .gold", v).getBoundingClientRect();
    svg.innerHTML = blooms
      .map((b) => {
        const r = b.getBoundingClientRect();
        const x1 = r.left - vb.left + r.width / 2,
          y1 = r.top - vb.top + v.scrollTop + r.height / 2;
        const x2 = target.left - vb.left + target.width / 2,
          y2 = target.bottom - vb.top + v.scrollTop;
        return `<path d="M${x1} ${y1} C ${x1} ${(y1 + y2) / 2}, ${x2} ${(y1 + y2) / 2}, ${x2} ${y2}"/>`;
      })
      .join("");
  });
}

// ---------- People constellation ----------
export function renderPeople(v) {
  const s = get();
  const ppl = s.people;
  const warm = (p) =>
    Math.max(
      0.25,
      1 - (Date.now() - (p.lastContact || p.addedAt)) / (60 * day),
    ) * Math.min(1, 0.5 + (p.warmth || 1) / 6);
  const due = ppl.filter((p) =>
    [3, 10, 30].some(
      (d) =>
        (Date.now() - p.lastContact) / day >= d &&
        (Date.now() - p.lastContact) / day < d + 4,
    ),
  );
  const pos = (p, k) => {
    const h = [...p.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7);
    return { x: 12 + ((h >>> 3) % 76), y: 14 + ((h >>> 9) % 64) };
  };
  v.innerHTML = `
  <header class="pageHead"><p class="eyebrow">People</p><h1>Your <em>constellation</em></h1><p class="sub">Everyone you've met or reached out to. Stars glow brighter when a tie is warm.</p></header>
  <section class="sky">
    <div class="you">${cloverSVG("happy", 40)}<small>you</small></div>
    <svg class="lines" viewBox="0 0 100 100" preserveAspectRatio="none">${ppl
      .map((p, k) => {
        const o = pos(p, k);
        return `<line x1="50" y1="50" x2="${o.x}" y2="${o.y}" style="opacity:${warm(p) * 0.6}"/>`;
      })
      .join("")}</svg>
    ${ppl
      .map((p, k) => {
        const o = pos(p, k);
        const w = warm(p);
        return `<button class="star" data-id="${p.id}" style="left:${o.x}%;top:${o.y}%;--w:${w};--k:${k}" aria-label="${esc(p.name)}"><i></i><span>${esc(p.name.split(" ")[0])}</span></button>`;
      })
      .join("")}
    ${ppl.length ? "" : `<p class="skyEmpty">Your sky is empty. Import LinkedIn or your contacts in Profile, add someone you met, or <button class="textBtn" id="skySample">try it with sample people</button>.</p>`}
  </section>
  <div class="rowBtns"><button class="btn primary" id="addP">${icon("plus")} Add a person</button><button class="btn ghost" id="askP">${icon("spark")} Who should I meet?</button></div>
  ${due.length ? `<section class="card due"><h3>⏰ Due a follow-up</h3>${due.map((p) => personRow(p, true)).join("")}</section>` : ""}
  <section class="card"><h3>Everyone <small class="muted">${ppl.length}</small></h3>${
    ppl.length
      ? [...ppl]
          .sort((a, b) => b.lastContact - a.lastContact)
          .map((p) => personRow(p))
          .join("")
      : `<p class="sub">Tip: tell Clover “Met Maya, an editor, at the film night” and she's filed with follow-ups set.</p>`
  }</section>
  <p class="tiny center">Public work channels only. One note per person; a follow-up only after a reply or one polite nudge.</p><div class="spacer"></div>`;
  $("#addP", v).onclick = () => openAddPerson();
  $("#skySample", v) &&
    ($("#skySample", v).onclick = () => {
      loadSample();
      rerender();
    });
  $("#askP", v).onclick = () =>
    import("./app.js").then((m) =>
      m.openChat(
        "Who should I try to meet this month for my goal, and where would I find them?",
      ),
    );
  $$(".star, .pRow", v).forEach(
    (b) => (b.onclick = () => openPerson(b.dataset.id)),
  );
}
const personRow = (p, due) =>
  `<button class="pRow" data-id="${p.id}"><span class="pAv">${esc(p.name[0])}</span><span class="pTxt"><b>${esc(p.name)}</b><small>${esc([p.role, p.where].filter(Boolean).join(" · ") || "Added " + ago(p.addedAt))}</small></span><span class="pMeta">${due ? `<span class="tag">Nudge</span>` : `<small>${ago(p.lastContact)}</small>`}</span></button>`;

export function openAddPerson(prefill = {}) {
  const { el, close } = sheet(
    `<div class="formSheet"><h2>Add a <em>person</em></h2><p class="sub">Where you met and one memory hook make every follow-up feel human.</p>
  <label class="field"><span>Name</span><input id="pn" value="${esc(prefill.name || "")}" placeholder="Maya Chen" autocomplete="off"></label>
  <label class="field"><span>Role or skill</span><input id="pr" placeholder="Editor, producer, recruiter…"></label>
  <label class="field"><span>Where you met</span><input id="pw" placeholder="AAFF screening, Mar 24"></label>
  <label class="field"><span>Memory hook</span><input id="ph" placeholder="Loves long takes, from Detroit"></label>
  <div class="field"><span>They are my…</span><div class="chips" id="pc">${CIRCLE.map((c) => `<button class="chip" data-c="${c.id}" aria-pressed="false">${esc(c.short)}</button>`).join("")}</div></div>
  <label class="field"><span>Work email (optional)</span><input id="pe" type="email" inputmode="email" autocomplete="off" placeholder="maya@studio.com"></label>
  <label class="field"><span>Public link (optional)</span><input id="pl" type="url" placeholder="https://linkedin.com/in/…"></label>
  <button class="btn primary wide" id="saveP">Add to constellation ⭐</button></div>`,
    { tall: true },
  );
  setTimeout(() => $("#pn", el).focus(), 300);
  let circle = "";
  $$("#pc .chip", el).forEach((b) => {
    b.onclick = () => {
      circle = circle === b.dataset.c ? "" : b.dataset.c;
      $$("#pc .chip", el).forEach((x) =>
        x.setAttribute("aria-pressed", x.dataset.c === circle),
      );
      buzz("light");
    };
  });
  $("#saveP", el).onclick = () => {
    let mapChanged = false;
    const name = $("#pn", el).value.trim();
    if (!name) return $("#pn", el).focus();
    const link = $("#pl", el).value.trim();
    set((s) => {
      s.people.push({
        id: uid(),
        name,
        role: $("#pr", el).value.trim(),
        where: $("#pw", el).value.trim(),
        hook: $("#ph", el).value.trim(),
        link: /^https:\/\//.test(link) ? link : "",
        email: /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test($("#pe", el).value.trim())
          ? $("#pe", el).value.trim()
          : "",
        lastContact: Date.now(),
        addedAt: Date.now(),
        warmth: 2,
        circle,
      });
      // A new kind of person in your corner closes that gap on the luck map.
      if (circle && !s.profile.circle.includes(circle)) {
        s.profile.circle = [...s.profile.circle, circle];
        const gap = CIRCLE.find((c) => c.id === circle).gap;
        const t = s.targets.find((x) => x.text === gap);
        if (t) {
          t.on = false;
          t.done = true;
          mapChanged = true;
        }
      }
      addXP(s, XP.person);
      if (s.people.length >= 5) award(s, "connector");
    });
    buzz("success");
    confetti(innerWidth / 2, innerHeight * 0.3, 18);
    close();
    toast(
      mapChanged
        ? `${esc(name)} is in your sky ⭐ · ticked off your luck map`
        : `${esc(name)} is in your sky ⭐ · nudges set for day 3, 10, 30`,
      "good",
    );
    go("people");
  };
}

function openPerson(id) {
  const p = get().people.find((x) => x.id === id);
  if (!p) return;
  const s = get();
  const draft = `Hi ${p.name.split(" ")[0]}, ${p.where ? `great meeting you at ${p.where}. ` : ""}${p.hook ? `Still thinking about ${p.hook}. ` : ""}I'm working on ${(s.profile.goal || "a new project").toLowerCase()} and would love to keep in touch. ${s.profile.name}`;
  const seeds = s.ledger.filter((e) => e.personId === id);
  const { el, close } = sheet(
    `<div class="personSheet"><div class="pHero"><span class="pAv big">${esc(p.name[0])}</span><h2>${esc(p.name)}</h2><p class="sub">${esc([p.role, p.where].filter(Boolean).join(" · "))}</p>${p.hook ? `<p class="hook">💡 ${esc(p.hook)}</p>` : ""}</div>
  <div class="warmth"><span>Warmth</span><div>${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= (p.warmth || 1) ? "on" : ""}"></i>`).join("")}</div><small>Last contact ${ago(p.lastContact)}</small></div>
  <div class="draft"><div class="dHead"><b>✉️ Follow-up draft</b></div><textarea id="pd" rows="4">${esc(draft)}</textarea><div class="dActs"><button class="pill" id="cp">${icon("copy")} Copy</button><button class="pill" id="ml">${icon("mail")} Mail</button>${p.link ? `<button class="pill" id="lk">${icon("link")} Profile</button>` : ""}</div></div>
  ${seeds.length ? `<h4 class="mini">History</h4><ul class="timeline">${seeds.map((e) => `<li><span class="dot">🌱</span><div><b>${esc(e.text)}</b><small>${ago(e.at)}</small></div></li>`).join("")}</ul>` : ""}
  <div class="rowBtns"><button class="btn coral" id="sent">I reached out ${icon("check")}</button><button class="btn ghost" id="quest">Make it a quest</button></div>
  <button class="textBtn danger" id="del">${icon("trash")} Remove</button></div>`,
    { tall: true },
  );
  $("#cp", el).onclick = async () => (
    await navigator.clipboard?.writeText($("#pd", el).value),
    toast("Copied")
  );
  $("#ml", el).onclick = () =>
    (location.href = mailLink(
      p.email || "",
      "Great to meet you",
      $("#pd", el).value,
    ));
  $("#lk", el) && ($("#lk", el).onclick = () => openLink(p.link));
  $("#sent", el).onclick = () => {
    set((s) => {
      const x = s.people.find((y) => y.id === id);
      x.lastContact = Date.now();
      x.warmth = Math.min(5, (x.warmth || 1) + 1);
      s.ledger.push({
        id: uid(),
        type: "seed",
        at: Date.now(),
        kind: "follow",
        diff: "easy",
        text: `Reached out to ${p.name}`,
        personId: id,
        xp: XP.easy,
      });
      addXP(s, XP.easy);
    });
    buzz("success");
    close();
    toast(`Seed planted with ${esc(p.name)} 🌱 +${XP.easy} XP`, "good");
    go("people");
  };
  $("#quest", el).onclick = () => {
    const q = questFromText(`Follow up with ${p.name}`, "follow");
    q.draft = $("#pd", el).value;
    q.personId = id;
    q.diff = "easy";
    set((s) => {
      s.quests[q.id] = q;
      (s.deals[today()] ||= []).push(q.id);
    });
    close();
    toast("Added to today 🃏");
  };
  $("#del", el).onclick = () => {
    set((s) => void (s.people = s.people.filter((x) => x.id !== id)));
    close();
    go("people");
  };
}

// ---------- Vision board ----------
export function renderBoard(v) {
  const s = get();
  const sectors = s.profile.sectors.length ? s.profile.sectors : ["career"];
  let active =
    renderBoard.active && sectors.includes(renderBoard.active)
      ? renderBoard.active
      : sectors[0];
  const pins = s.pins.filter((p) => p.sector === active);
  const wins = s.ledger.filter((e) => e.type === "win");
  v.innerHTML = `
  <header class="pageHead"><p class="eyebrow">Vision board</p><h1>Make it <em>manifest</em></h1><p class="sub">Every pin flips into a plan. Dream, outcome, obstacle, if-then. The quests do the rest.</p></header>
  <div class="segTabs">${sectors.map((id) => `<button class="${id === active ? "on" : ""}" data-s="${id}">${sector(id).emoji} ${sector(id).label}</button>`).join("")}</div>
  <section class="corkboard">
    ${pins
      .map(
        (
          p,
          k,
        ) => `<div class="pinWrap" style="--r:${[-4, 3, -2, 4, -3, 2][k % 6]}deg;--k:${k}"><div class="polaroid ${p.evidence?.length ? "manifested" : ""}" data-id="${p.id}" role="button" tabindex="0" aria-label="Flip pin"><span class="inner"><span class="pf front">${p.img ? `<img src="${p.img}" alt="">` : `<span class="pq">“${esc(p.wish)}”</span>`}<i class="washi"></i><span class="cap">${esc(p.wish)}</span>${p.evidence?.length ? `<span class="goldStamp">manifested</span>` : ""}</span>
      <span class="pf backF"><b>WOOP</b><small>Wish</small><p>${esc(p.wish)}</p><small>Best outcome</small><p>${esc(p.outcome || "–")}</p><small>Obstacle</small><p>${esc(p.obstacle || "–")}</p><small>If-then plan</small><p>${esc(p.plan || "–")}</p></span></span></div>
      <div class="pinActs"><button class="pill sm" data-q="${p.id}">${icon("spark")} Quest it</button><button class="pill sm" data-e="${p.id}">${icon("edit")}</button></div></div>`,
      )
      .join("")}
    <button class="addPin" id="addPin"><span>${icon("plus")}</span>Add a pin<small>Photo, quote or wish</small></button>
  </section>
  <section class="card"><h3>Evidence wall</h3><p class="sub">When something comes back, pin it under the dream it belongs to. A pin earns its gold stamp only when the ledger shows the actions behind it.</p>
  ${
    wins.length
      ? `<div class="evidence">${wins
          .slice(-6)
          .reverse()
          .map(
            (w) =>
              `<button class="evi" data-w="${w.id}">🌸 ${esc(w.text)}</button>`,
          )
          .join("")}</div>`
      : `<p class="tiny">No wins yet. They're coming.</p>`
  }</section>
  <p class="tiny center">Affirmations are optional. Thinking alone doesn't bring results; small actions do.</p><div class="spacer"></div>`;
  $$(".segTabs button", v).forEach(
    (b) =>
      (b.onclick = () => (
        (renderBoard.active = b.dataset.s),
        buzz("light"),
        renderBoard(v)
      )),
  );
  $$(".polaroid", v).forEach((b) => {
    b.onclick = () => (b.classList.toggle("flipped"), buzz("light"));
    b.onkeydown = (e) => {
      e.key === "Enter" && b.onclick();
    };
  });
  $$("[data-q]", v).forEach(
    (b) =>
      (b.onclick = () => {
        const p = s.pins.find((x) => x.id === b.dataset.q);
        const q = questFromText(
          p.plan ? `If-then: ${p.plan}` : `One small step toward “${p.wish}”`,
          "show",
        );
        q.why = `From your vision board. Obstacle: ${p.obstacle || "not named yet"}.`;
        set((st) => {
          st.quests[q.id] = q;
          (st.deals[today()] ||= []).push(q.id);
          award(st, "dreamer");
        });
        buzz("success");
        toast("Pin turned into today's quest 🃏", "good");
      }),
  );
  $$("[data-e]", v).forEach(
    (b) =>
      (b.onclick = () =>
        openPin(
          s.pins.find((x) => x.id === b.dataset.e),
          active,
        )),
  );
  $$(".evi", v).forEach(
    (b) =>
      (b.onclick = () => {
        const pinsHere = get().pins.filter((p) => p.sector === active);
        if (!pinsHere.length) return toast("Add a pin first");
        set((st) => {
          const p = st.pins.find((x) => x.id === pinsHere[0].id);
          p.evidence = [...new Set([...(p.evidence || []), b.dataset.w])];
        });
        confetti(innerWidth / 2, innerHeight / 2, 30);
        toast("Pinned as evidence ✨ Gold stamp earned", "gold");
        renderBoard(v);
      }),
  );
  $("#addPin", v).onclick = () => openPin(null, active);
}

function openPin(pin, sec) {
  const p = pin || {
    sector: sec,
    wish: "",
    outcome: "",
    obstacle: "",
    plan: "",
    img: "",
  };
  let img = p.img;
  const prompts = [
    "What does a good day look like in 3 years?",
    "Who do you want to work with?",
    "What would make you proud this year?",
  ];
  const { el, close } = sheet(
    `<div class="formSheet"><h2>${pin ? "Edit" : "New"} <em>pin</em></h2>
  <label class="photoDrop ${img ? "has" : ""}">${img ? `<img src="${img}" alt="">` : `<span>${icon("plus")} Add a photo</span>`}<input type="file" accept="image/*" id="pimg" hidden></label>
  <label class="field"><span>Wish</span><input id="w" value="${esc(p.wish)}" placeholder="${prompts[Math.floor(Math.random() * 3)]}"></label>
  <div class="woopHint">${cloverSVG("happy", 30)}<p>Now the part that makes it work: name the obstacle and an if-then plan.</p></div>
  <label class="field"><span>Best outcome</span><input id="o" value="${esc(p.outcome)}" placeholder="My short plays at a festival"></label>
  <label class="field"><span>Inner obstacle</span><input id="ob" value="${esc(p.obstacle)}" placeholder="I don't show my work"></label>
  <label class="field"><span>If-then plan</span><input id="pl" value="${esc(p.plan)}" placeholder="If I finish a cut, then I post 30 seconds that night"></label>
  <button class="btn primary wide" id="save">${pin ? "Save" : "Pin it"} 📌</button>${pin ? `<button class="textBtn danger" id="del">${icon("trash")} Remove pin</button>` : ""}</div>`,
    { tall: true },
  );
  $("#pimg", el).onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    img = await downscale(f);
    const drop = $(".photoDrop", el);
    drop.classList.add("has");
    drop.innerHTML = `<img src="${img}" alt=""><input type="file" accept="image/*" id="pimg" hidden>`;
  };
  $("#save", el).onclick = () => {
    const data = {
      wish: $("#w", el).value.trim(),
      outcome: $("#o", el).value.trim(),
      obstacle: $("#ob", el).value.trim(),
      plan: $("#pl", el).value.trim(),
      img,
    };
    if (!data.wish) return $("#w", el).focus();
    set((s) => {
      if (pin)
        Object.assign(
          s.pins.find((x) => x.id === pin.id),
          data,
        );
      else {
        s.pins.push({
          id: uid(),
          sector: sec,
          at: Date.now(),
          evidence: [],
          ...data,
        });
        addXP(s, XP.pin);
      }
      if (data.plan) award(s, "dreamer");
    });
    buzz("success");
    close();
    go("board");
  };
  $("#del", el) &&
    ($("#del", el).onclick = () => (
      set((s) => void (s.pins = s.pins.filter((x) => x.id !== pin.id))),
      close(),
      go("board")
    ));
}
function downscale(file) {
  return new Promise((res) => {
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, 520 / Math.max(im.width, im.height));
        const c = document.createElement("canvas");
        c.width = im.width * k;
        c.height = im.height * k;
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        res(c.toDataURL("image/jpeg", 0.8));
      };
      im.src = r.result;
    };
    r.readAsDataURL(file);
  });
}

// ---------- Profile & settings ----------
// Everything Clover uses to pick quests, in plain words, so nothing feels like magic.
function knows(s) {
  const p = s.profile;
  const ms = milestonesFor(p.domain).filter((m) =>
    (p.done || []).includes(m.id),
  );
  const nets = Object.entries(s.networks || {});
  const inField = s.people.filter((x) => x.inField).length;
  const rows = [
    ["Goal", p.goal || "Not set"],
    [
      "Already done",
      ms.length ? ms.map((m) => m.done).join(", ") : "Nothing ticked yet",
    ],
    [
      "In your corner",
      (p.circle || []).length
        ? CIRCLE.filter((c) => p.circle.includes(c.id))
            .map((c) => c.short)
            .join(", ")
        : "Not set",
    ],
    [
      "People",
      `${s.people.length}${inField ? `, ${inField} in your field` : ""}`,
    ],
    [
      "Networks",
      nets.length ? nets.map(([k]) => k).join(", ") : "None connected",
    ],
    ["City", p.city || "Not set"],
    ["Work link", p.link || "None"],
    [
      "Quests done",
      String(Object.values(s.quests).filter((q) => q.status === "done").length),
    ],
  ];
  return rows
    .map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`)
    .join("");
}

export function openProfile() {
  const s = get();
  const p = s.profile;
  const lv = level();
  const { el, close } = sheet(
    `<div class="profile">
  <div class="profHero"><div class="lvlBadge"><span>${lv.index}</span></div><div><h2>${esc(p.name)}</h2><p class="sub">${lv.name} · ${s.xp} XP · ☀️ ${streak()}</p></div></div>
  <div class="goalCard"><small>Main quest</small><b>${esc(p.goal)}</b><div class="tgts">${s.targets
    .filter((t) => t.on || t.done)
    .map(
      (t) =>
        `<span class="${t.done ? "done" : ""}">${t.done ? "✓ " : ""}${esc(t.text)}</span>`,
    )
    .join(
      "",
    )}</div><button class="textBtn" id="redo">${icon("edit")} Change goal or redo setup</button></div>
  <h4 class="mini">Badges</h4><div class="badges row">${Object.entries(BADGES)
    .map(
      ([k, b]) =>
        `<div class="badge ${s.badges.includes(k) ? "on" : ""}" title="${b.body}"><span>${s.badges.includes(k) ? "🏅" : "🔒"}</span><b>${b.title}</b></div>`,
    )
    .join("")}</div>
  <h4 class="mini">Settings</h4>
  <div class="settings">
    <label><span>Boldness</span><select id="sb">${["Cosy", "Curious", "Brave", "Chaos goblin"].map((x, k) => `<option value="${k}" ${p.boldness === k ? "selected" : ""}>${x}</option>`).join("")}</select></label>
    <label><span>Time per day</span><select id="sm">${[5, 15, 30, 60].map((m) => `<option ${p.minutes === m ? "selected" : ""} value="${m}">${m} min</option>`).join("")}</select></label>
    <label><span>City</span><input id="sc" value="${esc(p.city)}"></label>
    <label><span>Morning deal</span><input id="sd" type="time" value="${p.deliverAt}"></label>
    <label><span>Theme</span><select id="st">${["auto", "light", "dark"].map((t) => `<option ${p.theme === t ? "selected" : ""}>${t}</option>`).join("")}</select></label>
    <label class="toggle"><span>Quiet week <small>Pause quests, keep progress</small></span><input type="checkbox" id="sq" ${p.quiet ? "checked" : ""}></label>
  </div>
  <h4 class="mini">What Clover knows about you</h4>
  <div class="knows">${knows(s)}</div>
  <h4 class="mini">Connected networks</h4>
  ${networkRows()}
  <div class="sampleRow">${s.sampleLoaded ? `<button class="pill" id="noSample">${icon("trash")} Remove sample data</button>` : `<button class="pill" id="trySample">${icon("spark")} Try with sample data</button>`}<small>Fictional people and history for your goal, clearly marked.</small></div>
  <h4 class="mini">Local calendars</h4>
  <div class="feeds">
    <p class="tiny">Libraries, museums, universities and venues publish public event calendars (iCal). Add one and its events, free or paid, join your deal.</p>
    <ul id="feedList">${(p.feeds || []).map((f, k) => `<li><span>📅</span><b>${esc(f.name)}</b><button class="iconBtn sm" data-rm="${k}" aria-label="Remove">${icon("close")}</button></li>`).join("")}</ul>
    <div class="feedFind">${[
      ["📚", "library"],
      ["🏛️", "museum"],
      ["🎓", "university"],
    ]
      .map(
        ([e, w]) =>
          `<button class="pill sm" data-find="${w}">${e} Find my ${w}'s calendar</button>`,
      )
      .join("")}</div>
    <div class="feedAdd"><input id="fn" placeholder="Name, e.g. Downtown Library"><input id="fu" type="url" placeholder="https://…/events.ics"><button class="pill" id="fa">${icon("plus")} Add</button></div>
    <label class="toggle inl"><span>Free events only</span><input type="checkbox" id="sf" ${p.freeOnly ? "checked" : ""}></label>
  </div>
  <div class="rowBtns"><button class="btn ghost" id="exp">${icon("download")} Export my data</button><button class="btn ghost danger" id="wipe">${icon("trash")} Delete everything</button></div>
  <p class="tiny">Your data stays on this device. Clover drafts; you always press send. Event data from Ticketmaster and campus calendars; film data from TMDB (this product uses the TMDB API but is not endorsed or certified by TMDB).</p>
  </div>`,
    { tall: true },
  );
  const save = () => {
    set((st) => {
      st.profile.boldness = +$("#sb", el).value;
      st.profile.minutes = +$("#sm", el).value;
      st.profile.city = $("#sc", el).value.trim();
      st.profile.deliverAt = $("#sd", el).value;
      st.profile.theme = $("#st", el).value;
      st.profile.quiet = $("#sq", el).checked;
    });
    const h = new Date().getHours();
    document.body.classList.toggle(
      "night",
      get().profile.theme === "dark" ||
        (get().profile.theme === "auto" && (h >= 20 || h < 6)),
    );
    scheduleReminders();
  };
  $$("select,input", $(".settings", el)).forEach((x) => (x.onchange = save));
  $$("[data-find]", el).forEach(
    (b) =>
      (b.onclick = () =>
        openLink(
          `https://www.google.com/search?q=${encodeURIComponent(`${p.city || ""} ${b.dataset.find} events calendar ical subscribe`)}`,
        )),
  );
  $("#fa", el).onclick = () => {
    const url = $("#fu", el)
      .value.trim()
      .replace(/^webcal:/, "https:");
    if (!/^https:\/\/[^\s]+$/.test(url))
      return toast("Paste an https:// or webcal:// calendar link");
    set(
      (st) =>
        void (st.profile.feeds = [
          ...(st.profile.feeds || []),
          { name: $("#fn", el).value.trim() || new URL(url).hostname, url },
        ].slice(0, 6)),
    );
    clearOpportunityCache();
    buzz("success");
    toast("Calendar added 📅 Its events join tomorrow's deal", "good");
    close();
    openProfile();
  };
  $$("[data-rm]", el).forEach(
    (b) =>
      (b.onclick = () => {
        set((st) => void st.profile.feeds.splice(+b.dataset.rm, 1));
        clearOpportunityCache();
        close();
        openProfile();
      }),
  );
  $("#sf", el).onchange = (e) => (
    set((st) => void (st.profile.freeOnly = e.target.checked)),
    clearOpportunityCache()
  );
  wireNetworks(el, () => rerender(), openLink);
  $("#trySample", el) &&
    ($("#trySample", el).onclick = () => {
      loadSample();
      close();
      toast(
        "Sample people and history added. Remove them any time in Profile.",
        "good",
      );
      rerender();
    });
  $("#noSample", el) &&
    ($("#noSample", el).onclick = () => {
      clearSample();
      close();
      toast("Sample data removed");
      rerender();
    });
  $("#redo", el).onclick = () => (
    close(),
    (location.hash = "onboarding"),
    location.reload()
  );
  $("#exp", el).onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([exportData()], { type: "application/json" }),
    );
    a.download = "gyst-export.json";
    a.click();
  };
  $("#wipe", el).onclick = () => {
    if ($("#wipe", el).dataset.armed) {
      reset();
      location.hash = "";
      location.reload();
    } else {
      $("#wipe", el).dataset.armed = 1;
      $("#wipe", el).textContent = "Tap again to delete for good";
    }
  };
}

// ---------- Weekly luck letter ----------
export function openLetter() {
  const s = get();
  const since = Date.now() - 7 * day;
  const wk = s.ledger.filter((e) => e.at > since);
  const seeds = wk.filter((e) => e.type === "seed");
  const wins = wk.filter((e) => e.type === "win");
  const byKind = {};
  seeds.forEach((e) => (byKind[e.kind] = (byKind[e.kind] || 0) + 1));
  const top = Object.entries(byKind).sort((a, b) => b[1] - a[1])[0];
  const missing = Object.keys(KINDS).filter((k) => !byKind[k]);
  const focus = missing[0] ? KINDS[missing[0]] : null;
  const ppl = s.people.filter((p) => p.addedAt > since).length;
  set((st) => void (st.lastLetter = Date.now()));
  const text = `My GYST week: ${seeds.length} seeds planted, ${wins.length} came back, ${ppl} new people. Making my own luck 🍀`;
  const { el } = sheet(
    `<div class="letter"><div class="postcard"><div class="stampBox">${cloverSVG("wink", 40)}</div><p class="eyebrow">Weekly luck letter · ${new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" })}</p>
  <h2>Dear ${esc(s.profile.name)},</h2>
  <p>This week you planted <b>${seeds.length} seed${seeds.length === 1 ? "" : "s"}</b>${wins.length ? `, and <b>${wins.length}</b> came back 🌸` : ""}. ${ppl ? `Your constellation grew by <b>${ppl}</b>. ` : ""}${top ? `Your go-to channel was <b>${KINDS[top[0]].icon} ${KINDS[top[0]].label}</b>.` : "A quiet week is still a week. Luck doesn't keep score."}</p>
  ${focus ? `<p>Next week's focus: <b>${focus.icon} ${focus.label}</b>. You haven't tried it lately, and new channels widen your luck surface fastest.</p>` : `<p>You used every channel. That's rare. Keep the follow-through going.</p>`}
  <p class="sign">Rooting for you,<br><em>Clover</em> 🍀</p>
  <div class="pcStats"><span>🌱 ${seeds.length}</span><span>🌸 ${wins.length}</span><span>⭐ ${ppl}</span><span>☀️ ${streak()}</span></div></div>
  <button class="btn primary wide" id="shareL">${icon("share")} Share my luck card</button></div>`,
    { tall: true },
  );
  $("#shareL", el).onclick = () => shareText(text);
}
