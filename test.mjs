import { chromium } from "playwright";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(3000);
  p.on("pageerror", console.error);
  await p.goto("http://localhost:5173");
  await p.waitForSelector(".hero");
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "/tmp/web.png" });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "/tmp/mobile.png" });
  const click = (t) => p.getByText(t, { exact: true }).last().click(),
    fill = (k, s) => p.locator("[name=" + k + "]").fill(s);
  await click("Get started");
  await fill("name", "Test");
  await fill("goal", "Film director");
  await fill("city", "Ann Arbor");
  await click("Next");
  await click("Deal my cards");
  await click("View quest");
  await click("Mark done ✓");
  await click("Plant a seed");
  await click("Ledger");
  await click("Something lucky happened");
  await fill("text", "Got invited");
  await click("Save win");
  await p.reload();
  await click("Ledger");
  await p.getByText(/Got invited/).waitFor();
  await click("Board");
  await click("＋ Pin a dream");
  for (let k of ["wish", "outcome", "obstacle", "plan"]) await fill(k, k);
  await click("Pin it");
  await click("Add to today");
  await click("Answer");
  await fill("answer", "Jaws");
  await click("Create quest");
  await p.getByText("Explore Jaws").waitFor();
  console.log("Passed");
} finally {
  await b.close();
}
