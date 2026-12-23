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
page.on("pageerror", (e) => (errors.push(e.message), console.log("PAGEERR", e.message, e.stack?.split("\n")[1])));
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
// Clover's AI isn't reachable here, so its manifestation statements are stubbed.
// A local film place's website lists its programs director: that becomes an email quest.
await page.route("**/api/people-near*", (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify({ items: [{ type: "contact", email: "rosa@examplefilmhouse.org", name: "Rosa Lin", role: "Programs Director", page: "https://examplefilmhouse.org/staff", source: "their website", org: "Example Film House", orgKind: "cinema", orgUrl: "https://examplefilmhouse.org", address: "1 Main St, Ann Arbor", domains: ["film"] }] }) }));
await page.route("**/api/manifest", (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify({ goals: [{ goal: "Become a film director", statements: ["I am a director whose stories make strangers feel seen.", "I finish what I start, one scene at a time.", "I walk into rooms full of filmmakers and feel at home."] }], words: ["Seen", "Brave work", "Home"] }) }));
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
// A plain privacy screen, with a real choice.
assert.match(await page.locator(".obPage:last-child h2").textContent(), /your data/i);
assert.equal(await page.locator("#noAI").count(), 1);
await shot("privacy");
await next();
await wait(500);
// City comes first, with suggestions while typing.
assert.match(await page.locator(".obPage:last-child h2").textContent(), /based/i);
await page.locator("#city").fill("");
await wait(200);
await page.locator("#city").fill("Ann Arbor");
await page.locator("#city").dispatchEvent("input");
await wait(300);
await shot("city");
await next();
await wait(500);
// The goal has its own screen: one box and a mic.
assert.match(await page.locator(".obPage:last-child h2").textContent(), /want most/i);
assert.equal(await page.locator("#voice").count(), 1);
assert.equal(await page.locator(".obPage:last-child .chip").count(), 0);
await typeIn("#goal", "I want to become a film director and I want to save $5,000 this year. Also I need to get fit. I'd like to meet more friends in Ann Arbor.");
await wait(400);
await shot("goal");
await next();
await wait(1200);
// Follow-up questions about the goal (fallback set without AI).
// Questions come per goal, in plain human words (picture it, where you are, what gets in the way).
assert.ok((await page.locator(".askGoal").count()) >= 3, "questions grouped under each goal");
assert.match(await page.locator(".askGoal").first().textContent(), /film director/i);
assert.match(await page.locator(".askQ").first().textContent(), /filmmaking/i, "first, what the goal really is");
// Two questions per goal show at first; the rest are optional.
assert.ok(await page.locator(".askQ.later").first().isHidden(), "later questions hidden");
await page.locator(".askQ").first().locator('.chip[data-o="Directing"]').click();
await page.locator("#askMore").click();
await page.locator(".askQ").nth(3).locator('.chip[data-o="Finding the time"]').click();
await page.locator(".askQ").nth(1).locator("input").fill("Made two shorts");
await shot("ask");
await next();
await wait(1200);
// One big answer is split into separate goals, each with smaller goals; film leads.
assert.ok((await page.locator(".goalCard").count()) >= 3);
assert.equal(await page.locator(".goalCard.lead").count(), 1);
assert.ok((await page.locator(".goalCard.lead .gSteps li").count()) >= 3);
await shot("goals");
await page.locator(".goalCard").nth(1).locator(".gLead").click();
assert.match(await page.locator(".goalCard.lead .gText").inputValue(), /save/i);
await page.locator(".goalCard").first().locator(".gLead").click();
await next();
await wait(3500);
const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("gyst.v2")).profile);
assert.ok(saved.answers.some((x) => x.goal && /film director/i.test(x.goal)), "answers keep their goal");
assert.ok(saved.answers.some((x) => /two shorts/i.test(x.a)));
assert.ok(!saved.questions && !saved.answerMap);
assert.ok(saved.aiConsent === true, "consent recorded");
assert.ok(Array.isArray(saved.laterQs) && saved.laterQs.length > 0, "skipped questions saved for later");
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
const nCards = await page.locator(".qcard").count();
assert.equal(await page.locator(".qcard", { hasText: /pick one person to write to|Letterboxd/i }).count(), 0, "no quests that lead nowhere");
assert.ok(nCards >= 4 && nCards <= 5, "4 or 5 quests a day: " + nCards);
// Every day has a contact quest with a real email and a draft.
const allQuests = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("gyst.v2")); return (s.deals[Object.keys(s.deals).sort().find((d) => d >= new Date().toISOString().slice(0, 10))] || []).map((id) => s.quests[id]); });
assert.ok(allQuests.some((q) => (q.person?.email || q.organizer?.email) && q.draft), "a contact quest with an email: " + allQuests.map((q) => q.title).join(" | "));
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
}
// Every card names the exact thing and links to it; no generic search links.
assert.equal(await page.locator(".scoutOff [data-href]").count(), 0, "no generic search shortcuts");
if (await page.locator(".spec .facts").count()) assert.ok((await page.locator(".specifics [data-href]").count()) >= 1, "exact link shown");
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
// Save a link from inside the quest; it shows in the quest and in Saved.
await page.fill("#qsUrl", "michtheater.org/calendar");
await page.fill("#qsTitle", "Michigan Theater calendar");
await page.click("#qsGo");
await wait(600);
assert.equal(await page.locator(".qnSaved li", { hasText: "Michigan Theater calendar" }).count(), 1, "link saved from the quest");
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
// "Do it" only marks it done; the details are asked for tonight in the day log.
await wait(2000);
assert.equal(await page.locator(".debrief").count(), 0, "no debrief right after Do it");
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
// Daily question: the first ones are the questions skipped during setup.
assert.ok((await page.locator(".question h3").textContent()).length > 5);
if (await page.locator(".question .chip").count()) await page.locator(".question .chip").first().click();
else (await page.locator(".question form input").fill("Weekends, mostly"), await page.locator(".question form button").click());
await wait(400);
assert.match(await page.locator(".question").textContent(), /next quests use this/i);
await wait(600);
// No separate check-in: the Log today card replaces it.
assert.equal(await page.locator("#checkin").count(), 0);
await page.click('[data-tab="people"]');
await wait(600);
// No manual imports or finder; Google connects people you know.
assert.equal(await page.locator("#addP, #impP, #discover").count(), 0);
assert.equal(await page.locator(".gCard [data-google]").count(), 1);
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
// After a win: the doors-opened feed, with the chain back to the quest that started it.
assert.ok(await page.locator(".winsFeed").isVisible(), "doors feed opens");
assert.match(await page.locator(".doorList").textContent(), /Maya replied/);
assert.ok((await page.locator(".doorList .chain").count()) >= 1, "win traced to its quest");
await shot("doors");
await page.keyboard.press("Escape");
await wait(400);
assert.match(await page.locator("#doorsOpen").textContent(), /opened in/i);
await page.click('.stat.luck');
await wait(500);
await page.click("#luckGo");
await wait(900);
assert.ok(await page.locator(".surfCard .surfBars .sb").count() === 4, "luck surface card shows 4 weeks");
await shot("progress");
assert.ok((await page.locator(".hist .win").count()) >= 1);
assert.equal(await page.locator(".pStat b").nth(1).textContent(), "1");
assert.equal(await page.locator(".libSheet, #libBtn").count(), 0, "no channel library");
// Each goal has its own block: quests done, a two-week strip, smaller goals and what you did.
const nGoals = await page.locator(".goalsCard .gBlock").count();
assert.ok(nGoals >= 3, "a block per goal: " + nGoals);
assert.equal(await page.locator(".goalsCard .gStrip").count(), nGoals);
assert.ok((await page.locator(".goalsCard .gStrip i.on").count()) >= 1, "today shows as a day you moved a goal");
await page.locator(".goalsCard .gDone summary").first().click();
await wait(200);
await page.locator(".goalsCard").screenshot({ path: SHOTS + "/goals-progress.png" }).catch(() => {});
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
// Manifestations written for your goals; tapping one makes it today's calling-in.
await page.waitForSelector(".manifest .mfLine", { timeout: 8000 });
await page.locator(".manifest .mfLine").first().click();
await wait(400);
assert.match(await page.inputValue("#ciIn"), /director whose stories/);
await shot("manifestations");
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
assert.ok((await page.locator(".vTile.word.k-mint", { hasText: "right room" }).count()) === 1);
await shot("vision-tiles");
// A new board fills itself with pictures and words for each goal.
await page.waitForSelector(".vTile.photo", { timeout: 15000 });
await wait(600);
const auto = await page.locator(".vTile.photo").count();
assert.ok(auto >= 2, "board auto-filled with pictures");
assert.ok((await page.locator(".vTile.word").count()) >= 2, "goals as words on the board");
await shot("board-auto");
await page.click("#vPics");
await page.waitForSelector(".picTile");
await page.locator(".picTile").nth(3).click();
await page.click("#picDone");
await wait(600);
assert.equal(await page.locator(".vTile.photo").count(), auto + 1);
await page.click("#vizGo");
await page.waitForSelector(".medText.in");
await wait(600);
assert.ok((await page.locator("#mdP").textContent()).length > 60, "meditation has real text");
await shot("meditation");
for (let i = 0; i < 12 && !/felt/.test(await page.locator("#mdNext").textContent()); i++) {
  await page.click("#mdNext");
  await wait(250);
}
await page.click("#mdNext");
await wait(500);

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
// Named people Clover researched for your goal show up to reach out to, with a drafted email.
await page.evaluate(() => {
  const st = JSON.parse(localStorage.getItem("gyst.v2"));
  const g = (st.profile.goals || []).find((x) => x.lead) || { text: st.profile.goal };
  const key = `${g.text.toLowerCase().trim()}|${(st.profile.city || "").toLowerCase().trim()}`;
  st.research = st.research || {};
  const prev = st.research[key]?.items || [];
  st.research[key] = { at: Date.now(), items: [...prev, { kind: "person", name: "Jordan Lee", role: "Programming Director, Michigan Theater", org: "Michigan Theater", what: "Programs the indie and local film nights.", url: "https://michtheater.org/about", sourceUrl: "https://michtheater.org/about", email: "jordan@michtheater.org", draft: "Hi Jordan,\n\nI loved the local shorts night you programmed. I'm a director in Ann Arbor with a 9-minute short. Would you have 15 minutes to tell me what makes a short right for that night?\n\n{name}", outcome: "A path to a local screening", relevance: 9, niche: true, steps: [] }] };
  localStorage.setItem("gyst.v2", JSON.stringify(st));
});
await page.reload();
await wait(1200);
await page.click('[data-tab="people"]');
await wait(600);
assert.ok((await page.locator(".reach .reachRow", { hasText: "Jordan Lee" }).count()) === 1, "researched person to reach out to");
await shot("people-reach");
await page.locator(".reach .reachRow", { hasText: "Jordan Lee" }).click();
await wait(700);
const sq = await page.evaluate(() => {
  const st = JSON.parse(localStorage.getItem("gyst.v2"));
  const q = Object.values(st.quests).find((x) => /^Email Jordan Lee/.test(x.title));
  return q && { draft: q.draft, email: q.organizer?.email };
});
assert.ok(sq && /15 minutes/.test(sq.draft) && sq.email === "jordan@michtheater.org", JSON.stringify(sq));
await page.keyboard.press("Escape");
await wait(400);
// Daily log: tick a quest, add a picture to it and one to the day, see them on the calendar views.
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC", "base64");
await page.click('[data-tab="today"]');
await wait(500);
assert.match(await page.locator("#logTodayBtn").getAttribute("class"), /hot/, "log card is highlighted once a quest is done");
await page.click("#logTodayBtn");
await page.waitForSelector(".logSheet");
// One page per done quest: feeling, what happened, a person with a badge photo, pictures, something to save.
assert.match(await page.locator(".lgPage .mini").first().textContent(), /Quest 1 of/);
await page.locator('.lgPage .feels [data-f="4"]').click();
await page.fill(".lgPage [data-how]", "Great Q&A. Two filmmakers stayed to talk.");
await page.fill(".lgPage [data-pn]", "Priya Nair");
await page.fill(".lgPage [data-pr]", "Editor");
await page.locator(".lgPage [data-pp]").setInputFiles({ name: "badge.png", mimeType: "image/png", buffer: png });
await wait(300);
await page.click(".lgPage [data-padd]");
await wait(400);
await page.locator(".lgPage [data-ph]").setInputFiles({ name: "a.png", mimeType: "image/png", buffer: png });
await page.waitForSelector(".lgPage .lgDay .thumb");
await page.fill(".lgPage [data-su]", "aafilmfest.org/call-for-entries");
await page.fill(".lgPage [data-st]", "AAFF call for entries");
await page.click(".lgPage [data-sadd]");
await shot("log-quest");
for (let i = 0; i < 20 && !(await page.locator(".lgPage [data-note]").count()); i++) {
  await page.click("[data-next]");
  await wait(300);
}
await page.fill(".lgPage [data-new]", "Walked the festival lobby and said hi");
await page.click(".lgPage [data-addq]");
await wait(300);
await page.locator(".lgPage [data-dp]").setInputFiles({ name: "b.png", mimeType: "image/png", buffer: png });
await page.waitForSelector(".lgPage .lgDay .thumb");
await page.fill(".lgPage [data-note]", "Good day at the screening");
await shot("log-day");
await page.click("[data-next]");
const lg = await page.evaluate(() => {
  const st = JSON.parse(localStorage.getItem("gyst.v2"));
  const q = Object.values(st.quests).find((x) => x.met?.some((m) => m.name === "Priya Nair"));
  return { feel: q?.debrief?.feel, how: q?.debrief?.how, badge: !!st.people.find((p) => p.name === "Priya Nair")?.photo, photos: q?.photos?.length, saved: st.saved?.[0]?.url };
});
assert.equal(lg.feel, 4);
assert.match(lg.how, /Q&A/);
assert.ok(lg.badge, "badge photo saved on the person");
assert.equal(lg.photos, 1);
assert.equal(lg.saved, "https://aafilmfest.org/call-for-entries");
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
assert.ok(plan.days >= 10 && plan.days <= 29, "30-day plan has quests on 10-29 days (no research offline): " + JSON.stringify(plan));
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
// All about you opens first: links, notes and files that shape quests and replies.
assert.ok(await page.locator(".setPane[data-p=about]").isVisible());
assert.ok(await page.locator("#abFile").count());
await page.fill("#abLl", "Reel");
await page.fill("#abLu", "vimeo.com/adi/reel");
await page.click("#abLa");
await wait(900);
await page.fill("#abNotes", "DP on two shorts. Own a Sony FX3.");
await page.click("#abRead");
await wait(1200);
const ab = await page.evaluate(() => JSON.parse(localStorage.getItem("gyst.v2")).profile.about);
assert.equal(ab.links[0].url, "https://vimeo.com/adi/reel");
assert.match(ab.notes, /FX3/);
await shot("about-you");

for (const pane of ["goal", "prefs", "conn", "data"]) {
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
// Rating, snoozing, a low-energy day and pausing.
await page.click('[data-tab="today"]');
await wait(600);
const openCards = page.locator(".qcard:not(.done)");
if (await openCards.count()) {
  const before = await openCards.first().locator("h3").textContent();
  await openCards.first().click();
  await wait(500);
  assert.equal(await page.locator(".rateRow [data-rate]").count(), 3, "three rating buttons");
  await shot("quest-rate");
  await page.locator('.rateRow [data-rate="meh"]').click();
  await wait(1200);
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem("gyst.v2")));
  assert.ok(Object.values(st.ratings).includes("meh"), "rating saved");
  assert.notEqual(await page.locator(".qcard").first().locator("h3").textContent(), before, "rated-down quest leaves the hand");
  // Not today: move to another day.
  await page.locator(".qcard:not(.done)").first().click();
  await wait(500);
  await page.click("#notToday");
  await wait(400);
  assert.equal(await page.locator("[data-sn]").count(), 3);
  await shot("snooze");
  await page.locator("[data-sn]").first().click();
  await wait(1200);
  const st2 = await page.evaluate(() => JSON.parse(localStorage.getItem("gyst.v2")));
  assert.ok(Object.keys(st2.snoozed).length >= 1, "snoozed");
  // Low-energy day swaps untouched cards for gentle ones, and can be undone.
  await page.click("#lowGo");
  await wait(600);
  assert.ok((await page.locator(".qcard", { hasText: /thank-you|walk|one line|Save “|work you love/i }).count()) >= 1, "gentle quests");
  await shot("low-energy");
  await page.click("#lowUndo");
  await wait(600);
  assert.equal(await page.locator(".qcard", { hasText: /10-minute walk/ }).count(), 0, "undo brings the quests back");
}
await page.click("#pauseGo");
await wait(400);
await page.locator("[data-pa]").first().click();
await wait(900);
assert.match(await page.locator(".paused").textContent(), /paused/i);
await shot("paused");
await page.click("#unpause");
await wait(900);
assert.equal(await page.locator(".paused").count(), 0);

// Night
await page.evaluate(() => document.body.classList.add("night"));
await page.click('[data-tab="today"]');
await wait(600);
await shot("today-night");

if (errors.length) console.log("ERRORS", errors);
assert.deepEqual(errors, []);
assert.deepEqual(emojiHits, [], "emoji found on screen");
await browser.close();
console.log(
  "ok: onboarding and all screens",
  SHOTS ? `(${n} screenshots in ${SHOTS})` : "",
);
