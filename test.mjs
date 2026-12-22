// End-to-end walk through onboarding and every screen.
// Run the server (npm start), then: BASE_URL=http://localhost:3000 node test.mjs
// Set SHOTS=dir to save screenshots. Set CHROME to a Chromium path if needed.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const SHOTS = process.env.SHOTS;
if (SHOTS) await mkdir(SHOTS, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
});
const page = await browser.newPage({
  viewport: { width: +(process.env.W || 390), height: +(process.env.H || 844) },
  deviceScaleFactor: 2,
  reducedMotion: process.env.MOTION ? "no-preference" : "reduce",
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
let n = 0;
const EMOJI_RX = /(?![\u2713\u2605\u2726])[\u{1F000}-\u{1FAFF}\u{2300}-\u{23FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u;
const emojiHits = [];
const shot = async (name) => {
  // No emoji anywhere on screen: the app draws its own icons.
  const txt = await page.evaluate(() => document.body.innerText + " " + [...document.querySelectorAll("[aria-label],[placeholder],[title]")].map((e) => (e.getAttribute("aria-label") || "") + (e.getAttribute("placeholder") || "") + (e.title || "")).join(" "));
  const hit = txt.match(EMOJI_RX);
  if (hit) emojiHits.push(`${name}: ${hit[0]}`);
  return (
    SHOTS &&
    page.screenshot({
      path: `${SHOTS}/${String(++n).padStart(2, "0")}-${name}.png`,
    })
  );
};
const next = () => page.locator(".obPage:last-child .next").click();
const wait = (ms) => page.waitForTimeout(ms);

const typeIn = async (sel, text) => {
  await page.click(sel);
  await page.keyboard.type(text);
  const v = await page.inputValue(sel);
  if (!v.includes(text.slice(0, 5)))
    throw new Error(`typing failed in ${sel}: "${v}"`);
};
await page.goto(BASE + "/");
await page.evaluate(() => localStorage.clear());
await page.reload();
await wait(900);
await shot("hello");
await next();
await wait(500);
await typeIn("#nm", "Adi");
await wait(700);
await shot("name");
await next();
await wait(500);
for (const s of ["creative", "career"])
  await page.click(`.obPage:last-child .sticker[data-id="${s}"]`);
await wait(500);
await shot("sectors");
await next();
await wait(500);
assert.match(await page.locator(".obPage:last-child h2").textContent(), /desire/i);
assert.equal(await page.locator("#voice").count(), 1);
await typeIn("#goal", "I want to become a film director and I want to save $5,000 this year. Also I need to get fit. I'd like to meet more friends in Ann Arbor.");
await page.click('[data-add="Why it matters: "]');
await wait(600);
await shot("goal");
assert.match(await page.inputValue("#goal"), /Why it matters: $/);
assert.match(await page.locator(".detect").textContent(), /Film/);
await next();
await wait(600);
// One big answer is split into separate goals, each with smaller goals; film leads.
assert.ok((await page.locator(".goalCard").count()) >= 3);
assert.equal(await page.locator(".goalCard.lead").count(), 1);
assert.ok((await page.locator(".goalCard.lead .gSteps li").count()) >= 3);
await shot("goals");
await page.locator(".goalCard").nth(1).locator(".gLead").click();
assert.match(await page.locator(".goalCard.lead .gText").inputValue(), /save/i);
await page.locator(".goalCard").first().locator(".gLead").click();
await next();
await wait(500);
await shot("stage");
// Already made a short (m0) and has peers: the map must skip both.
await page.click('.obPage:last-child [data-m="m0"]');
await page.click('.obPage:last-child [data-c="peers"]');
await typeIn("#lnk", "https://vimeo.com/adi");
await next();
await wait(600);
// Networks: upload a LinkedIn Connections.csv (with LinkedIn's note lines on top).
await shot("network");
await page
  .locator('.obPage:last-child [data-net="LinkedIn"] input[type=file]')
  .setInputFiles({
    name: "Connections.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      'Notes:\n"When exporting your connection data, you may notice..."\n\nFirst Name,Last Name,URL,Email Address,Company,Position,Connected On\nJordan,Lee,https://www.linkedin.com/in/jordanlee,,Ann Arbor Film Festival,Film Programmer,01 Mar 2025\nSam,"Reyes, Jr.",https://www.linkedin.com/in/samreyes,sam@example.org,Halfmoon Films,Producer,02 Apr 2025\nPat,Moore,https://www.linkedin.com/in/patmoore,,Acme Bank,Analyst,03 May 2025\n',
    ),
  });
await wait(600);
assert.match(
  await page
    .locator('.obPage:last-child [data-net="LinkedIn"] .st')
    .textContent(),
  /3 people added · 2 in your field/,
);
await next();
await wait(2200);
await shot("map");
const mapText = await page.locator(".obPage:last-child .targets").textContent();
assert.ok((await page.locator(".obPage:last-child .target").count()) >= 4);
assert.ok(
  !/Finish a short/.test(mapText),
  "done step should not be on the map",
);
assert.ok(
  !/peers on the same path/.test(mapText),
  "known circle should not be a gap",
);
assert.match(
  await page.locator(".obPage:last-child .doneRow").textContent(),
  /Made a short film/,
);
await next();
await wait(500);
// Luckmaxxing intake: story, what you have, time, then how you meet people
await page.click('.obPage:last-child [data-k="timeline"] [data-v="3m"]');
await page.click('.obPage:last-child [data-k="tried"] [data-v="posted"]');
await page.click('.obPage:last-child [data-k="stuck"] [data-v="outreach"]');
await shot("intake-story");
await next();
await wait(500);
await page.click('.obPage:last-child [data-k="hoursWeek"] [data-v="5"]');
await page.click('.obPage:last-child [data-k="budget"] [data-v="free"]');
await page.click('.obPage:last-child [data-k="gear"] [data-v="camera"]');
await typeIn('.obPage:last-child [data-k="proof"]', "Two shorts, one at a local screening");
await shot("intake-have");
await next();
await wait(500);
await page.click('.obPage:last-child .seg button[data-m="15"]');
await wait(400);
await shot("time");
await next();
await wait(500);
await typeIn("#city", "Ann Arbor");
await wait(300);
await shot("city");
await next();
await wait(500);
await page.click('.obPage:last-child [data-k="travel"] [data-v="car"]');
await page.click('.obPage:last-child [data-k="radius"] [data-v="30"]');
await page.click('.obPage:last-child [data-k="comfort"] [data-v="rooms"]');
await typeIn('.obPage:last-child [data-k="lane"]', "horror shorts");
await shot("intake-meet");
await next();
await wait(3500);
const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("gyst.v2")).profile);
assert.equal(saved.timeline, "3m");
assert.equal(saved.stuck, "outreach");
assert.equal(saved.radius, "30");
assert.equal(saved.travel, "car");
assert.equal(saved.budget, "free");
assert.deepEqual(saved.gear, ["camera"]);
assert.equal(saved.lane, "horror shorts");
assert.equal(saved.freeOnly, true);
await shot("deal-backs");
for (const c of await page.locator(".flip").all()) await c.click();
await wait(1000);
await shot("deal-flipped");
await next();
await wait(1200);

// Force light theme for consistent screenshots; night is checked at the end.
await page.evaluate(() => {
  const k = "gyst.v2";
  const s = JSON.parse(localStorage[k]);
  s.profile.theme = "light";
  localStorage[k] = JSON.stringify(s);
});
await page.reload();
await wait(1200);
// Today
await shot("today");
// The deal comes from the film library or the film people just imported.
assert.match(
  await page.locator(".hand").textContent(),
  /festival|FilmFreeway|crew|screening|Letterboxd|teaser|editor|producer|film|Jordan|Sam/i,
);
if (errors.length) console.log(errors);
assert.equal(await page.locator(".qcard").count(), 3);
await shot("today");
if (SHOTS)
  await page.screenshot({
    path: `${SHOTS}/${String(++n).padStart(2, "0")}-today-full.png`,
    fullPage: true,
  });
// Quest detail
await page.locator(".qcard").first().click();
await wait(1500);
await shot("quest");
// Specifics: with AI, scout cards (sourced only); without, real search links.
const ai = (await (await fetch(BASE + "/api/status")).json()).ai;
if (ai) {
  await page.waitForSelector("#scout .card", { timeout: 15000 });
  const scoutText = await page.locator("#scout").textContent();
  assert.match(scoutText, /Jordan Lee/);
  assert.ok(
    !/Made Up Person/.test(scoutText),
    "unsourced person must be dropped",
  );
  assert.ok(!/Old event/.test(scoutText), "past events must be dropped");
} else {
  await page.waitForSelector(".scoutOff:not([hidden])");
  assert.ok((await page.locator(".scoutOff [data-href]").count()) >= 3);
}
await page.locator("#scout").scrollIntoViewIfNeeded();
await shot("quest-specifics");
// Notes tab: how I'll do it, a person I met, what I found out. Posting channels show on "show" quests.
if (await page.locator("#postBox").count()) {
  assert.ok((await page.locator("#postBox .postList li").count()) >= 2, "posting channels listed");
  await page.locator("#postBox").scrollIntoViewIfNeeded();
  await shot("quest-post");
}
await page.click('[data-qt="n"]');
await page.fill("#qnPlan", "Arrive early, say hi to the programmer first.");
await page.locator("#qnPlan").blur();
await page.fill("#mtName", "Dana Ortiz");
await page.fill("#mtRole", "Festival volunteer");
await page.click("#mtGo");
await wait(400);
assert.equal(await page.locator("#metList li").count(), 1);
await page.fill("#qnInfo", "Doors at 6:30. Ask for Sam at the desk.");
await page.locator("#qnInfo").blur();
await shot("quest-notes");
const qn = await page.evaluate(() => {
  const st = JSON.parse(localStorage.getItem("gyst.v2"));
  const q = Object.values(st.quests).find((x) => x.met?.length);
  return { plan: q?.plan, info: q?.info, person: st.people.some((p) => p.name === "Dana Ortiz" && p.lastContact) };
});
assert.match(qn.plan, /programmer/);
assert.match(qn.info, /Doors at/);
assert.ok(qn.person, "person met is saved to People with a follow-up date");
await page.click('[data-qt="d"]');
await page.locator(".steps button").first().click();
await page.click("#doit");
// After "Do it", Clover asks how it went: feeling, what happened, who you met, pictures, info.
await page.waitForSelector(".debrief", { timeout: 6000 });
await page.locator('#dbFeels [data-f="4"]').click();
await page.fill("#dbHow", "Great Q&A. Two filmmakers stayed to talk.");
await page.fill("#dbName", "Priya Nair");
await page.fill("#dbRole", "Editor");
await page.click("#dbAddP");
await page.locator("#dbPick").setInputFiles({ name: "q.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC", "base64") });
await page.waitForSelector("#dbPics .thumb");
await page.fill("#dbInfo", "Next screening is the 14th. Ask for Sam.");
await shot("debrief");
await page.click("#dbSave");
await wait(900);
const db = await page.evaluate(() => {
  const st = JSON.parse(localStorage.getItem("gyst.v2"));
  const q = Object.values(st.quests).find((x) => x.debrief);
  return { feel: q?.debrief?.feel, how: q?.debrief?.how, met: q?.met?.[q.met.length - 1]?.name, photos: q?.photos?.length, info: q?.info, person: st.people.some((p) => p.name === "Priya Nair" && p.lastContact) };
});
assert.equal(db.feel, 4);
assert.match(db.how, /Q&A/);
assert.equal(db.met, "Priya Nair");
assert.equal(db.photos, 1);
assert.match(db.info, /Ask for Sam/);
assert.ok(db.person, "people from the debrief go to People");
await shot("after-done");
await page.keyboard.press("Escape");
await wait(500);
assert.equal(await page.locator(".qcard.done").count(), 1);
// A posting quest lists channels (Instagram Reel first, because the title names it) and a caption.
await page.evaluate(() => {
  const st = JSON.parse(localStorage.getItem("gyst.v2"));
  const id = "postq1";
  st.quests[id] = { id, template: "custom", kind: "show", diff: "easy", min: 15, title: "Post a 30-second reel of your latest cut on Instagram", why: "Work you show gets found.", steps: ["Trim to 30 seconds", "Post it", "Reply to every comment"], draft: null, link: null, hold: null, status: "open", createdAt: Date.now(), done: [] };
  const t = new Date();
  const day = t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
  (st.deals[day] ||= []).unshift(id);
  localStorage.setItem("gyst.v2", JSON.stringify(st));
});
await page.reload();
await wait(1500);
await page.locator('.qcard[data-id="postq1"]').click();
await page.waitForSelector("#postBox");
assert.match(await page.locator("#postBox .postList li").first().textContent(), /Instagram/);
await page.locator("#postBox").scrollIntoViewIfNeeded();
await page.locator("#postBox .pCk").first().click();
assert.equal(await page.locator("#postBox li.on").count(), 1);
await shot("quest-post");
await page.keyboard.press("Escape");
await wait(500);
// Streak sheet: week strip, milestones, shield
await page.click('[data-open="streak"]');
await wait(500);
assert.ok(await page.locator(".streakSheet .wkRow").isVisible());
assert.match(await page.locator(".streakSheet .sunBig b").textContent(), /^[1-9]/);
await shot("streak");
await page.keyboard.press("Escape");
await wait(400);
// Daily question
await page.locator(".question .chip").first().click();
await wait(600);
// Check-in
await page.click("#checkin");
await wait(600);
await shot("checkin-1");
await page.click("#ciNext");
await wait(400);
await page.locator(".feels button").nth(3).click();
await wait(700);
await shot("checkin-3");
await page.locator('[data-m="1"]').click();
await wait(900);
await typeIn("#pn", "Maya Chen");
await typeIn("#pr", "Editor");
await typeIn("#pw", "AAFF screening");
await typeIn("#ph", "Loves long takes");
await page.click('#pc [data-c="mentor"]');
await shot("add-person");
await page.click("#saveP");
await wait(1200);
await shot("people");
// Clover chat
await page.click(".tabClover");
await wait(700);
assert.equal(await page.locator(".starters button").count(), 4);
await shot("chat-start");
await typeIn(
  ".composer textarea",
  "Met Sam Ortiz, a producer, at the film night",
);
await page.keyboard.press("Enter");
await wait(1500);
await typeIn(".composer textarea", "How am I doing?");
await page.keyboard.press("Enter");
await wait(1500);
await shot("chat");
assert.ok((await page.locator(".receipt").count()) >= 1);
await page.keyboard.press("Escape");
await wait(500);
// Win
await page.click('[data-tab="today"]');
await wait(500);
await page.click("#lucky");
await wait(600);
await page.locator(".seedOpt").first().click();
await typeIn("#winTxt", "Maya replied and invited me to a screening");
await shot("win");
await page.click("#saveWin");
await wait(1500);
assert.ok(await page.locator(".surfCard .surfBars .sb").count() === 4, "luck surface card shows 4 weeks");
await shot("progress");
assert.ok((await page.locator(".hist .win").count()) >= 1);
assert.equal(await page.locator(".pStat b").nth(1).textContent(), "1");
// Channel library and a 3-week test
await page.click(".testsCard [data-lib]");
await wait(700);
assert.ok((await page.locator(".libSheet .chCard").count()) > 5, "library lists channels for the goal");
await shot("library");
await page.click('.libTypes [data-f="all"]');
await wait(300);
assert.ok((await page.locator(".libSheet .chCard").count()) >= 100, "all playbook channels listed");
await page.fill("#libQ", "screening");
await wait(300);
await shot("library-search");
await page.fill("#libQ", "");
await page.locator(".libSheet [data-t]").first().click();
await wait(500);
await page.keyboard.press("Escape");
await wait(700);
assert.equal(await page.locator(".testsCard .tRow").count(), 1, "test started");
await page.click(".testsCard [data-tc]");
await wait(300);
await shot("channel-test");
// Snap a flyer (no AI here: falls back to saving the link)
await page.click('[data-tab="today"]');
await wait(500);
await page.click("#snapBtn");
await wait(600);
await page.fill("#snapUrl", "https://example.com/event");
await page.click("#snapGo");
await wait(1200);
await shot("snap");
await page.keyboard.press("Escape");
await wait(500);
await page.click('[data-tab="progress"]');
await wait(500);
// Board
await page.click('[data-tab="board"]');
await wait(500);
// Vision board: today's line, a words tile, then a goal with a plan
await page.fill("#ciIn", "I am a director and my short is selected.");
await page.click("#ciSave");
await wait(500);
assert.match(await page.locator(".ciList").textContent(), /my short is selected/);
await page.click("#addTile");
await wait(500);
await page.fill("#vtW", "My work finds the right room");
await page.click('[data-c="mint"]');
await page.click("#vtAdd");
await wait(600);
assert.equal(await page.locator(".vTile.word.k-mint").count(), 1);
await shot("vision-tiles");
// Pictures for the goals: search, tap two, they join the board and play in the visualization.
const svg = (c) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><rect width="300" height="400" fill="${c}"/></svg>`);
await page.route("**/api/images*", (r) =>
  r.fulfill({
    contentType: "application/json",
    body: JSON.stringify({
      source: "Openverse",
      items: ["#FFAD87", "#A9B8FF", "#8EDDB8", "#D4B8FF"].map((c, k) => ({ id: "t" + k, thumb: svg(c), full: svg(c), title: "Film set " + k, by: "Test Person", page: "https://example.org/p" + k, source: "Openverse · CC BY" })),
    }),
  }),
);
assert.ok(await page.locator(".picPrompt").isVisible(), "board without pictures invites you to add some");
await page.click("#vPics");
await page.waitForSelector(".picTile");
assert.ok((await page.locator(".picRow").count()) >= 1, "ideas per goal");
await shot("pictures");
await page.locator(".picTile").nth(0).click();
await page.locator(".picTile").nth(1).click();
await page.click("#picDone");
await wait(600);
assert.equal(await page.locator(".vTile.photo").count(), 2);
assert.equal(await page.locator(".picPrompt").count(), 0);
await page.click("#vizGo");
await wait(800);
await shot("visualize");
await page.click("#vSkip");
await wait(400);
await page.click("#addTile");
await wait(500);
await page.click('[data-tab="goal"]');
await page.click("#tGoal");
await wait(600);
await typeIn("#w", "I direct films people talk about");
await typeIn("#o", "My short plays at AAFF");
await typeIn("#ob", "I don't show my work");
await typeIn("#pl", "If I finish a cut, I post 30 seconds that night");
await page.click("#save");
await wait(900);
assert.ok((await page.locator(".dream:not(.add)").count()) >= 1);
await shot("board");
// Turn the dream into today's quest
await page.locator(".dream [data-q]").first().click();
await wait(900);
await page.keyboard.press("Escape");
await wait(400);
// People: filters and search
await page.click('[data-tab="people"]');
await wait(500);
// Map first: you in the middle, people around, organisations on the edge
assert.ok((await page.locator(".netMap .nd").count()) >= 1);
await shot("people-map");
if (await page.locator(".netMap .og").count()) {
  await page.locator(".netMap .og").first().click();
  await wait(500);
  assert.ok((await page.locator(".orgSheet details").count()) >= 1);
  await shot("people-org");
  await page.keyboard.press("Escape");
  await wait(300);
}
await page.click('[data-view="list"]');
await wait(400);
assert.ok((await page.locator(".prow").count()) >= 1);
await shot("people-list");
// Look up someone you met, and the send-with picker
await page.locator(".prow .pmain").first().click();
await wait(700);
assert.ok(await page.locator("#lookup").isVisible());
// One tap says how you know them; saved at once.
await page.click('#howRow [data-how="school"]');
assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem("gyst.v2")).people.some((p) => p.how === "school")));
await page.click("#lkGo");
await page.waitForFunction(() => !document.querySelector("#lkOut .scouting") && document.querySelector("#lkOut").textContent.trim().length > 0, null, { timeout: 40000 });
await shot("lookup");
await page.click("#ml");
await wait(500);
assert.ok(await page.locator(".mailPick").isVisible());
await page.keyboard.press("Escape");
await wait(400);
await page.keyboard.press("Escape");
await wait(400);
assert.ok(await page.locator("#discover").isVisible());
// Contacts for this place: a website's published emails become an email quest with a draft.
await page.route("**/api/contacts*", (r) =>
  r.fulfill({
    contentType: "application/json",
    body: JSON.stringify({
      site: "michtheater.org",
      pages: ["https://michtheater.org/", "https://michtheater.org/about"],
      items: [
        { name: "Jordan Lee", role: "Programming Director", email: "jordan@michtheater.org", emailCheck: { status: "mail_server", note: "Mail server checked" }, sourceUrl: "https://michtheater.org/about" },
        { name: "", role: "Shared inbox", email: "info@michtheater.org", emailCheck: { status: "mail_server", note: "Shared inbox" }, sourceUrl: "https://michtheater.org/" },
      ],
    }),
  }),
);
await page.fill("#siteIn", "michtheater.org");
await page.click("#siteGo");
await page.waitForSelector("#siteOut .fCard");
assert.equal(await page.locator("#siteOut .fCard").count(), 2);
await shot("site-contacts");
await page.click('#siteOut [data-cq="0"]');
await wait(400);
const sq = await page.evaluate(() => {
  const st = JSON.parse(localStorage.getItem("gyst.v2"));
  const q = Object.values(st.quests).find((x) => /^Email Jordan Lee/.test(x.title));
  const p = st.people.find((x) => x.email === "jordan@michtheater.org");
  return { q: q && { title: q.title, draft: q.draft, link: q.link, person: q.personId === p?.id }, p: !!p };
});
assert.ok(sq.q && sq.p && sq.q.person && /Jordan/.test(sq.q.draft) && sq.q.link.includes("michtheater.org"), JSON.stringify(sq));
await page.click("#dsPl");
await page.waitForFunction(() => !document.querySelector("#dsOut .scouting") && document.querySelector("#dsOut").textContent.trim().length > 0, null, { timeout: 90000 });
// Daily log: tick a quest, add a picture to it and one to the day, see them on the calendar views.
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC", "base64");
await page.click('[data-tab="today"]');
await wait(500);
await page.click("#logTodayBtn");
await page.waitForSelector(".logSheet");
await page.fill("#lgNew", "Walked the festival lobby and said hi");
await page.click("#lgAddQ");
await wait(400);
assert.ok((await page.locator(".logQ li.done").count()) >= 1, "something I did shows as done");
await page.locator("[data-qp]").first().setInputFiles({ name: "a.png", mimeType: "image/png", buffer: png });
await page.waitForSelector(".logQ .thumb");
await page.locator("#lgPick").setInputFiles({ name: "b.png", mimeType: "image/png", buffer: png });
await page.waitForSelector(".lgDay .thumb");
await page.fill("#lgNote", "Good day at the screening");
await shot("log-day");
await page.click("#lgDone");
await page.waitForSelector(".wrapStory");
await wait(900);
await shot("wrapped-intro");
await page.click(".wTap.next");
await wait(1200);
assert.ok((await page.locator(".wNum").count()) === 1, "count slide shows a number");
await shot("wrapped-count");
for (let i = 0; i < 8 && (await page.locator(".wrapStory").count()); i++) {
  if (await page.locator(".wPics img").count()) await shot("wrapped-photos");
  if (await page.locator("#wShare").count()) break;
  await page.click(".wTap.next");
  await wait(500);
}
assert.ok(await page.locator("#wShare").count(), "ends on the share slide");
await shot("wrapped-end");
await page.keyboard.press("Escape");
await wait(400);
assert.equal(await page.locator(".wrapStory").count(), 0);
const jr = await page.evaluate(() => {
  const st = JSON.parse(localStorage.getItem("gyst.v2"));
  const day = Object.keys(st.journal || {})[0];
  return { day, photos: st.journal?.[day]?.photos?.length, note: st.journal?.[day]?.note, qph: Object.values(st.quests).filter((q) => q.photos?.length).length };
});
assert.equal(jr.photos, 1);
assert.ok(jr.qph >= 1);
assert.match(jr.note, /screening/);
await page.click("[data-go=calendar]");
await wait(600);
assert.ok((await page.locator(".calDay.hasPic").count()) >= 1, "month shows the picture");
await shot("calendar-month-pics");
await page.click('[data-cm="week"]');
await wait(400);
assert.ok((await page.locator(".wkDay .wkPh img").count()) >= 2, "week shows both pictures");
await shot("calendar-week-pics");
await page.click('[data-cm="day"]');
await wait(400);
assert.ok((await page.locator(".dayPics .thumb").count()) >= 2, "day shows both pictures");
await shot("calendar-day-pics");
await page.click('[data-cm="month"]');
await wait(300);
await page.click('[data-tab="today"]');
// Calendar
await page.click('[data-tab="today"]');
await wait(500);
await page.click("[data-go=calendar]");
await wait(600);
assert.ok((await page.locator(".calDay").count()) >= 28);
// The next 30 days are planned: most days ahead hold quests, and one weekday a week is a rest day.
await wait(800);
const plan = await page.evaluate(() => {
  const st = JSON.parse(localStorage.getItem("gyst.v2"));
  const days = Object.entries(st.deals).filter(([, ids]) => ids.length);
  return { days: days.length, auto: Object.values(st.quests).filter((q) => q.auto).length };
});
assert.ok(plan.days >= 20 && plan.days <= 29, "30-day plan has quests on 20-29 days: " + JSON.stringify(plan));
assert.ok((await page.locator(".calDay.rest").count()) >= 1, "rest days show on the calendar");
await shot("calendar");
// Add your own quest to a later day, then move it
await page.locator(".calDay:not(.out):not(.rest)").nth(20).click();
await page.click("#addQ");
await typeIn("#aqT", "Email the festival programmer");
await page.click("#aqOwn");
await wait(500);
assert.match(await page.locator(".qList").first().textContent(), /festival programmer/);
await page.click(".mvBtn");
await wait(300);
await page.click("#mvGo");
await wait(500);
assert.ok(await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("gyst.v2")).quests).some((q) => q.manual && /festival programmer/.test(q.title))));
// Rest day toggle
await page.locator(".calDay:not(.out):not(.rest)").last().click();
await page.click("#togRest");
await wait(900);
assert.ok((await page.locator(".calDay.rest.sel").count()) === 1);
await page.click("[data-go=today]");
await wait(500);
// Profile + letter
await page.click('[data-tab="today"]');
await wait(500);
await page.click(
  (await page.locator(".avatar").isVisible()) ? ".avatar" : ".tabMe",
);
await wait(700);
await shot("settings");
for (const pane of ["prefs", "conn", "data"]) {
  await page.click(`.setNav [data-pane=${pane}]`);
  await wait(300);
  assert.ok(await page.locator(`.setPane[data-p=${pane}]`).isVisible());
}
await page.click(".setNav [data-pane=conn]");
await wait(600);
assert.ok((await page.locator("#chanList .chanGroup").count()) >= 3);
await shot("channels");
await page.click(".setNav [data-pane=prefs]");
await page.click('[data-seg=minutes] [data-v="30"]');
await wait(200);
assert.equal(
  await page.evaluate(() => JSON.parse(localStorage.getItem("gyst.v2")).profile.minutes),
  30,
);
await shot("settings-prefs");
await page.keyboard.press("Escape");
await wait(400);
// Follow-ups: a quest from yesterday that is still open gets a check-in
await page.evaluate(() => {
  const s = JSON.parse(localStorage.getItem("gyst.v2"));
  const y = new Date(Date.now() - 864e5);
  const key = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, "0")}-${String(y.getDate()).padStart(2, "0")}`;
  s.quests.fu1 = { id: "fu1", kind: "show_up", diff: "stretch", min: 60, title: "Go to Test Screening", why: "", steps: [], status: "open" };
  (s.deals[key] ||= []).push("fu1");
  localStorage.setItem("gyst.v2", JSON.stringify(s));
});
await page.reload();
await wait(1200);
assert.match(await page.locator(".followUp").textContent(), /Test Screening/);
await shot("follow-up");
await page.click('.followUp [data-fu="done"]');
await wait(600);
assert.equal(await page.locator('.followUp[data-type="met"]').count(), 1);
await page.click('.followUp [data-fu="nobody"]');
await wait(500);
assert.equal(await page.locator('.followUp[data-id="fu1"]').count(), 0);
assert.equal(
  await page.evaluate(() => JSON.parse(localStorage.getItem("gyst.v2")).quests.fu1.status),
  "done",
);
if (await page.locator("#letter").count()) {
  await page.click("#letter");
  await wait(800);
  await shot("letter");
  await page.keyboard.press("Escape");
}
// Night
await page.evaluate(() => document.body.classList.add("night"));
await page.click('[data-tab="today"]');
await wait(600);
await shot("today-night");

assert.deepEqual(errors, []);
assert.deepEqual(emojiHits, [], "emoji found on screen");
await browser.close();
console.log(
  "ok: onboarding and all screens",
  SHOTS ? `(${n} screenshots in ${SHOTS})` : "",
);
