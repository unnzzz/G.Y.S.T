import assert from "node:assert/strict";
import { chromium } from "playwright";
import { matches, distance } from "./events.js";
import { splitShare } from "./inbox.js";
const data = {
  log: [],
  pins: [],
  plans: {},
  people: [],
  sent: [],
  profile: {
    goal: "Direct a film",
    goals: ["Direct a film"],
    focus: "Build a crew",
    city: "Ann Arbor",
    time: 30,
    stage: 1,
    travel: "local",
    miles: 25,
    comfort: 2,
  },
};
const base = process.env.BASE_URL || "http://localhost:3000";
const rows = [
  {
    title: "Filmmaking workshop",
    mode: "local",
    point: [42.35, -83.743],
    where: "Studio",
  },
  { title: "Film screening", mode: "virtual", where: "Virtual" },
  { title: "Finance", mode: "local" },
  { title: "Startup club", mode: "virtual" },
  { title: "Film class", mode: "local" },
].map((e, i) => ({
  ...e,
  url: "https://example.org/" + i,
  day: "2099-01-01",
  who: "Host",
}));
assert(distance([42, -83], [42.1, -83]) > 6);
for (const [test, count] of [
  [{}, 2],
  [{ travel: "online" }, 1],
  [{ city: "Detroit" }, 1],
  [{ miles: 2 }, 1],
  [{ city: "" }, 1],
  [{ goal: "Start a business" }, 1],
]) {
  assert.equal(
    matches(
      test.goal ? "venture" : "film",
      { ...data.profile, ...test },
      data,
      "2026-12-17",
      rows,
    ).length,
    count,
  );
}
assert.equal(splitShare("Name https://linkedin.com/in/test").kind, "person");
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--disable-webgl"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  p.on("dialog", async (m) => {
    console.log(m.message());
    await m.dismiss();
  });
  const $ = (s) => p.locator(s),
    tap = (s) => $(s).first().click(),
    act = (a) => tap('[data-act="' + a + '"]'),
    fill = (a, t) => $("[name=" + a + "]").fill(t),
    submit = () => tap("dialog form>.btn");
  const snap = async (n) => {
    if (process.env.SHOTS)
      await p.screenshot({ path: "../work/" + n + ".png" });
  };
  p.setDefaultTimeout(5500);
  if (!process.env.LIVE_EVENTS) {
    await p.route("**/api/events", (route) =>
      route.fulfill({
        json: rows.map((e) => ({
          ...e,
          source: "Test calendar",
          when: "Jan 1",
          dates: "20990101T120000Z/20990101T130000Z",
        })),
      }),
    );
  }
  await p.goto(base + "/#onboarding");
  await p.evaluate((d) => (localStorage.gyst = JSON.stringify(d)), data);
  await p.goto(base + "/?events=1");
  await $(".listing").first().waitFor();
  await snap("eventlist");
  await act("filter:virtual");
  assert(!/In person/.test(await $("#radar").innerText()));
  await tap(".listing .textLink");
  await snap("liveview");
  await act("take");
  await $(".tile").nth(3).waitFor();
  await act("page:Events");
  await act("travel");
  await fill("miles", "8");
  await $("select[name=travel]").selectOption("online");
  await submit();
  assert.equal(
    await p.evaluate(() => JSON.parse(localStorage.gyst).profile.travel),
    "online",
  );
  await act("import:event");
  await fill("url", "https://example.org/events/1");
  await fill("title", "Film practice");
  await fill("who", "Demo organizer");
  await fill("start", "2099-01-01T13:00");
  await submit();
  await p.getByText("Film practice", { exact: true }).first().waitFor();
  await act("page:Board");
  await snap("boardnew");
  await act("filmPin");
  await submit();
  await act("flip:0");
  await act("flip:0");
  await act("use:0");
  await act("quest:4");
  await act("done");
  await submit();
  await act("page:Ledger");
  await act("win:0");
  await fill("text", "Accepted");
  await submit();
  await act("page:Board");
  await $(".stamp").waitFor();
  await act("import:pin");
  await fill("url", "https://example.com/project");
  await fill("title", "Film a documentary");
  await fill("outcome", "First showing");
  await fill("obstacle", "Overthinking");
  await fill("plan", "Shoot an interview");
  await submit();
  await act("earlier:1");
  await snap("boardfilled");
  await act("page:Today");
  await act("habit");
  await submit();
  await act("notice");
  await fill("surprise", "A chance meeting");
  await fill("title", "Exchanged notes");
  await submit();
  await p.getByText("A chance meeting", { exact: true }).waitFor();
  await act("page:Today");
  await act("quest:3");
  await act("linkPin");
  await $("select[name=pin]").selectOption("1");
  await submit();
  await act("done");
  await tap('input[name=met][value="Yes"] + span');
  await submit();
  await fill("name", "Lana");
  await fill("note", "Editor");
  await submit();
  await act("page:People");
  await tap('[data-act^="sourceAction:"]');
  await act("seePin:1");
  await p.getByText("1 action · 0 wins", { exact: true }).waitFor();
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.evaluate(() => {
    let form = document.createElement("form");
    form.action = "/receive";
    form.method = "POST";
    form.innerHTML =
      '<input name="text" value="Maya https://www.linkedin.com/in/demo">';
    document.body.append(form);
    form.submit();
  });
  await act("review:0");
  await fill("note", "Sound producer");
  await submit();
  await p.getByText("Maya", { exact: true }).first().waitFor();
  for (const w of [320, 390, 830, 1024, 1440]) {
    await p.setViewportSize({ width: w, height: 844 });
    await act("page:Events");
    await $(".listing").first().waitFor();
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Overflow " + w,
    );
  }
  assert.deepEqual(errs, []);
  console.log(
    "Radius, relevance, events, share target, People, pin order, linked wins and luck habits passed",
  );
} finally {
  await browser.close();
}
