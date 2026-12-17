import { chromium } from "playwright";
import { strict as assert } from "node:assert";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--disable-webgl"],
});
const base = process.env.BASE_URL || "http://localhost:3100";
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(3600);
  p.on("pageerror", console.error);
  const sel = (s) => p.locator(s),
    tap = (s) => sel(s).first().click(),
    click = (s) => p.getByText(s, { exact: true }).last().click();
  await p.goto(base + "/#onboarding");
  await sel(".obForm").waitFor();
  await p.evaluate(() => document.fonts.ready);
  const snap = async (n) => {
    if (process.env.SHOTS)
      await p.screenshot({ path: "../work/" + n + ".png", fullPage: true });
  };
  await snap("intro1");
  await click("Direct a film");
  await click("Make friends");
  await tap(".proceed");
  await tap('[data-answer="0"]');
  await snap("intro2");
  await tap('[data-answer="2"]');
  await click("Build a crew");
  await tap('[data-time="15"]');
  await tap(".proceed");
  await snap("intro3");
  await click("Deal my cards");
  await sel(".app").waitFor();
  assert.equal(await sel(".tile").count(), 3);
  await snap("intro4");
  await tap("[data-act=advisor]");
  await tap('[data-ask="1"]');
  await tap(".chat button");
  assert.match(await sel("#dialog-title").innerText(), /two-person/);
  await tap(".close");
  await click("Check in");
  await sel("[name=note]").fill(
    "I had a terrible day but I met Sam. I promised to send a script.",
  );
  await click("Review with Clover");
  assert.equal(await sel("[name=who]").inputValue(), "Sam");
  await click("6 minutes");
  await click("Save check-in");
  assert.equal(
    await p.evaluate(() => JSON.parse(localStorage.gyst).people.length),
    0,
  );
  await click("Change pace");
  await tap(".goal");
  await tap(".proceed");
  await click("Make friends");
  await tap('[data-answer="0"]');
  await tap(".pick");
  await tap(".proceed");
  await tap(".proceed");
  await sel(".app").waitFor();
  await click("People");
  await click("Meet a collaborator");
  await sel("dialog [name=offer]").waitFor();
  await sel(".close").click();
  await p.evaluate(() => localStorage.clear());
  await p.goto(base + "/?test=explore#onboarding");
  await click("I’m not sure yet");
  await tap(".proceed");
  await tap('[data-answer="3"]');
  await tap(".proceed");
  await tap(".proceed");
  await sel(".app").waitFor();
  assert.match(await sel(".tile").first().innerText(), /curiosity/);
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.evaluate(() => localStorage.clear());
  await p.goto(base + "/?test=film#onboarding");
  await sel("[name=goal]").fill(
    "I have already directed two short films and need a crew",
  );
  await tap(".proceed");
  await snap("intro5");
  assert.equal(await sel("[name=stage]").inputValue(), "2");
  console.log("Onboarding and check-in tests passed");
} finally {
  await b.close();
}
