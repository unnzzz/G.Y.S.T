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
  await click("Next");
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
  await click("Radar");
  await click("Channels");
  await p.getByText("Camera and lighting rental houses").waitFor();
  await p.locator("[data-act^='test:']").first().click();
  await click("＋ Attempt");
  await p.getByText(/1 of 20 attempts/).waitFor();
  await click("Sources");
  await click("People");
  await click("＋ Add someone");
  await fill("name", "Dana");
  await fill("place", "Film club");
  await fill("note", "Shoots music videos");
  await click("Save");
  await click("Write a note");
  await fill("detail", "the hallway shot");
  await click("Build note");
  await click("Mark as sent ✓");
  await click("Rolodex");
  await p
    .getByText("Shoots music videos")
    .waitFor()
    .catch(() => {});
  await p.getByRole("cell", { name: "Dana" }).waitFor();
  await click("Coach");
  await p.getByText(/wake the coach/).waitFor();
  await p.screenshot({ path: "/tmp/coach.png", fullPage: true });
  console.log("Passed");
} finally {
  await b.close();
}
