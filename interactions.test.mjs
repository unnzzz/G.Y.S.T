import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: "reduce",
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(7000);
  await p.goto(process.env.BASE_URL || "http://localhost:5173");
  const find = (s) => p.locator(s);
  const tap = (s) => find(s).first().tap();
  const act = (s) => tap('[data-act="' + s + '"]');
  await find("canvas.loaded").waitFor();
  await p.getByLabel("Play motion").tap();
  await p.getByLabel("Pause motion").tap();
  await act("step:1");
  assert.match(await find("#story").innerText(), /Tuesday/);
  await act("example:1");
  await act("sample:0");
  assert.match(await find("#dialog-title").innerText(), /coworker/);
  await act("copy");
  assert.match(await p.evaluate(() => navigator.clipboard.readText()), /team/);
  const rect = await find(".cover").boundingBox();
  await p.mouse.move(rect.x + 230, rect.y + 45);
  await p.mouse.down();
  await p.mouse.move(rect.x + 80, rect.y + 54);
  await p.mouse.up();
  await find("#dialog-title").filter({ hasText: "openings" }).waitFor();
  await p.keyboard.press("ArrowLeft");
  await tap("dialog [data-act=fromSample]");
  assert.equal(await find("[name=goal]").inputValue(), "Find a new job");
  await tap(".proceed");
  await tap(".pick");
  await tap(".pick");
  await find("[name=name]").fill("Test");
  await find("[name=city]").fill("Portland");
  await tap(".proceed");
  await tap("[data-back]");
  assert.equal(await find("[name=city]").inputValue(), "Portland");
  await tap(".proceed");
  await tap(".proceed");
  await act("quest:0");
  await act("close");
  await act("quest:0");
  await act("done");
  await tap("dialog form>.btn");
  await find(".complete").waitFor();
  await tap("#notice button");
  assert.equal(await find(".complete").count(), 0);
  await act("page:Board");
  await act("filmPin");
  await tap("dialog form>.btn");
  await act("use:0");
  assert.equal(await find(".tile").count(), 4);
  for (const width of [320, 390, 768, 820, 900, 1440]) {
    await p.setViewportSize({ width, height: 844 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "overflow " + width,
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "Demo, motion controls, copy, swipe, keys, setup, undo and pins passed",
  );
} finally {
  await browser.close();
}
