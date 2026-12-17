import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--disable-webgl"],
});
try {
  const base = process.env.BASE_URL || "http://localhost:3000";
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(4500);
  const loc = (x) => p.locator(x),
    click = (x) => loc(x).first().click();
  await p.goto(base + "/?onboarding=1");
  await loc(".buddy").waitFor();
  await p.evaluate(() => document.fonts.ready);
  if (process.env.SHOTS) await p.screenshot({ path: "../work/new-clover.png" });
  await click(".buddy");
  await click('[data-idea="Direct a film"]');
  await click(".proceed");
  await click(".pick");
  await click(".pick");
  await click(".proceed");
  await click(".proceed");
  await loc(".briefing").waitFor();
  assert(await loc(".briefing .companion").isVisible());
  const before = await p.evaluate(() => localStorage.gyst);
  await click("[data-act=settings]");
  await click("dialog [data-act=edit]");
  await loc("[name=goal]").fill("Test ambition");
  await click("[data-exit]");
  await loc(".briefing").waitFor();
  assert.equal(await p.evaluate(() => localStorage.gyst), before);
  await click(".top .brand");
  await click(".hero [data-act=edit]");
  await loc(".buddy").waitFor();
  assert.equal(await loc("[name=goal]").inputValue(), "Direct a film");
  await p.goto(base + "/?onboarding=1");
  await loc(".buddy").waitFor();
  assert.equal(await loc("[name=goal]").inputValue(), "Direct a film");
  console.log(
    "Direct entry and both replay paths passed. Exiting preserved data.",
  );
} finally {
  await b.close();
}
