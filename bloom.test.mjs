import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  await p.goto(process.env.BASE_URL || "http://localhost:5173");
  const c = p.locator("canvas.loaded");
  await c.waitFor({ timeout: 10000 });
  const capture = () => c.screenshot();
  const a = await capture();
  assert(a.equals(await capture()));
  await p.getByLabel("Spin the flower").tap();
  const after = await capture();
  assert(!a.equals(after));
  await c.press("ArrowRight");
  assert(!after.equals(await capture()));
  const before = await capture();
  const rect = await c.boundingBox();
  assert(Math.abs(rect.x + rect.width / 2 - 195) < 2);
  await p.mouse.move(170, rect.y + 100);
  await p.mouse.down();
  await p.mouse.move(255, rect.y + 105);
  await p.mouse.up();
  assert(!before.equals(await capture()));
  console.log("Rotation and reduced motion passed");
} finally {
  await b.close();
}
