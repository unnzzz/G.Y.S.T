import { chromium } from "playwright";
import assert from "node:assert/strict";
import { plan, domain } from "./intelligence.js";
import { opportunities } from "./quests.js";
const date = "2026-12-17";
const profile = {
  goal: "Direct a film",
  goals: ["Direct a film"],
  focus: "Build a crew",
  time: 30,
  stage: 1,
  city: "Ann Arbor",
  name: "Robin",
  comfort: 2,
};
const seed = {
  profile,
  log: [],
  people: [
    {
      name: "Alex Jones",
      place: "NCSU",
      note: "Theatre and film crew",
      email: "alex@example.org",
      date,
    },
    { name: "Taylor", place: "Town", note: "Baker", date },
  ],
  plans: {},
  pins: [],
  sent: [],
};
for (const goal of [
  "film",
  "find a job",
  "make friends",
  "dating",
  "money",
  "running",
  "write a novel",
  "startup",
  "I’m not sure yet",
  "Mandarin",
]) {
  for (const focus of domain(goal).options)
    for (const stage of [0, 2])
      for (const comfort of [1, 2, 3]) {
        const p = { ...profile, goal, focus, stage, comfort };
        const list = plan(p, seed, date);
        assert.equal(list.length, 3);
        assert.equal(
          list.reduce((n, c) => n + c.min, 0),
          30,
        );
        for (const x of list) {
          assert(x.steps.length >= 2 && x.prep && x.where && x.title);
          if (goal === "dating")
            assert(
              !x.contact &&
                !["Ask", "Give", "Follow through"].includes(x.channel),
            );
        }
        const later = plan(
          p,
          { ...seed, plans: { [date]: list } },
          "2026-12-18",
        );
        assert(
          later.some((item, i) => item.title !== list[i].title),
          goal,
        );
      }
}
const cards = plan(profile, seed, date);
assert.equal(cards[0].who, "Alex Jones");
assert.match(cards[0].prep, /Hi Alex/);
assert.equal(cards[1].dates, "20270323/20270329");
assert.equal(cards[2].url, "https://marshallcurry.com/contact");
assert(
  !plan({ ...profile, travel: "online" }, seed, date).some((x) => x.dates),
);
assert(!plan(profile, seed, "2027-04-01").some((x) => x.dates));
assert.equal(
  plan(profile, { ...seed, lightDay: date }, date).reduce(
    (n, c) => n + c.min,
    0,
  ),
  6,
);
assert.equal(plan(profile, seed, "2026-12-20")[0].channel, "Follow through");
const base = process.env.BASE_URL || "http://localhost:3000";
const live = await fetch(base + "/api/events").then((r) => r.json());
const upcoming = opportunities("film", profile, seed, date, live, []);
if (live.some((x) => x.key === "film")) {
  assert(upcoming.length > 0);
  assert.equal(upcoming[0].zone, "America/Detroit");
}
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--disable-webgl"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const loc = (x) => p.locator(x),
    tap = (x) => loc(x).first().click(),
    act = (x) => tap('[data-act="' + x + '"]');
  await p.goto(base + "/#onboarding");
  await p.evaluate((seed) => {
    localStorage.gyst = JSON.stringify(seed);
    location.hash = "app";
  }, seed);
  await p.reload();
  await loc(".app").waitFor();
  if (upcoming.length) await loc("#radar article").first().waitFor();
  await act("quest:0");
  assert.match(await loc("dialog").innerText(), /Alex Jones/);
  await tap("[data-step]");
  await act("email");
  assert.equal(await loc("[name=to]").inputValue(), "alex@example.org");
  await p.reload();
  await act("quest:0");
  assert(await loc("[data-step]").first().isChecked());
  await act("turn:1");
  assert.match(await loc("dialog").innerText(), /volunteers@aafilmfest.org/);
  if (process.env.SHOTS) await p.screenshot({ path: "../work/check.png" });
  await p.evaluate(() => (window.open = (url) => (window.opened = url)));
  await act("calendar");
  const hold = new URL(await p.evaluate(() => window.opened));
  assert.equal(hold.searchParams.get("dates"), "20270323/20270329");
  await act("close");
  if (upcoming.length) {
    await act("extra:0");
    await act("quest:3");
    await act("calendar");
    const event = new URL(await p.evaluate(() => window.opened));
    assert.equal(event.searchParams.get("ctz"), "America/Detroit");
    assert(event.searchParams.get("location").includes("Ann Arbor"));
    await act("close");
  }
  await act("quest:2");
  const initial = await loc("#dialog-title").innerText();
  await act("swap");
  assert.notEqual(await loc("#dialog-title").innerText(), initial);
  await act("close");
  await act("answer");
  await loc("[name=answer]").fill("The Neighbors’ Window");
  await loc("[name=craft]").selectOption("Editing");
  await loc("[name=moment]").fill("the change in perspective");
  await tap("dialog form>.btn");
  await tap(".tile:last-child");
  assert.match(await loc(".prep p").innerText(), /Marshall Curry/);
  assert.deepEqual(errors, []);
  console.log(
    "All planning cases, saved contact, checklist, film chain and calendar passed. Feed items",
    live.length,
  );
} finally {
  await browser.close();
}
