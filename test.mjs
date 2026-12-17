import { chromium } from "playwright";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(10000);
  p.on("pageerror", console.error);
  await p.goto(process.env.BASE_URL || "http://localhost:5173");
  await p.waitForSelector(".hero");
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "/tmp/web.png" });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "/tmp/mobile.png" });
  const click = (t) => p.getByText(t, { exact: true }).last().click(),
    fill = (k, s) => p.locator("[name=" + k + "]").fill(s);
  await click("Get started");
  await fill("goal", "Film director");
  await click("Let’s go");
  await click("I’ve directed a film");
  await click("Build a crew");
  await fill("name", "Test");
  await fill("city", "Ann Arbor");
  await click("Preview my plan");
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
  await click("People");
  await p.locator(".node button, button.node").first().click();
  await p.keyboard.press("Escape");
  for (const name of ["Mel", "Sid"]) {
    await click("＋ Add someone");
    await fill("name", name);
    await fill("place", "Studio");
    await fill("note", "Editor");
    if (name === "Sid") await p.locator("[name=via]").selectOption("0");
    await click("Save");
  }
  await p.reload();
  await click("People");
  await p.locator(".tree [data-act='person:1']").click();
  if ((await p.locator("[name=via]").inputValue()) !== "0")
    throw Error("Introduction lost");
  await p.keyboard.press("Escape");
  await p.locator(".tree [data-act='person:0']").click();
  if ((await p.locator("[name=via] option").count()) !== 1)
    throw Error("Cycle allowed");
  console.log("Passed");
} finally {
  await b.close();
}
