// Optional browser checks. The tester itself runs without Node.js or Playwright.
// npm install --no-save --no-package-lock playwright
// npx playwright install chromium
// node --test tests/keyboard-tester.test.cjs
const { before, after, test } = require("node:test");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const url = pathToFileURL(resolve(__dirname, "../keyboard-tester.html")).href;
let browser;
before(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
});
after(async () => browser?.close());

function check(name, run) {
  test(name, async t => {
    const page = await browser.newPage();
    t.after(() => page.close());
    const errors = [];
    page.on("pageerror", err => errors.push(err.message));
    page.setDefaultTimeout(4000);
    await page.goto(url);
    const text = id => page.locator("#" + id).textContent();
    await run(page, text);
    assert.deepEqual(errors, []);
  });
}

check("layout coverage includes only visible keys and preserves history", async (page, text) => {
  await page.keyboard.press("Enter");
  await page.keyboard.press("NumpadEnter");
  for (const [size, count] of [[108, 2], [87, 1], [104, 2], [108, 2]]) {
    await page.click('[data-layout="' + size + '"]');
    const codes = await page.locator(".key:visible").evaluateAll(keys => keys.map(k => k.dataset.code));
    assert.equal(codes.length, size);
    assert.equal(new Set(codes).size, size);
    assert.equal(await text("coverage"), count + " / " + size);
  }
});

check("releasing one key leaves the other held, blur preserves coverage", async (page, text) => {
  await page.keyboard.down("a");
  await page.keyboard.down("s");
  await page.keyboard.up("a");
  assert.equal(await page.locator(".key.active").getAttribute("data-code"), "KeyS");
  assert.equal(await text("held"), "1");
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  assert.equal(await text("held"), "0");
  assert.equal(await text("maxHeld"), "2");
  assert.equal(await text("coverage"), "2 / 108");
});

check("reset rejects orphan releases and returns Enter to the tester", async (page, text) => {
  await page.keyboard.down("a");
  await page.click("#resetBtn");
  await page.keyboard.down("a"); // OS repeat following reset
  await page.keyboard.up("a");
  assert.equal(await page.locator(".key.hit").count(), 0);
  assert.equal(await text("total"), "0");
  await page.keyboard.press("Enter");
  assert.equal(await text("coverage"), "1 / 108");
  assert.equal(await text("last"), "Enter");
});

check("repeat filtering and pause affect future key events only", async (page, text) => {
  await page.keyboard.down("a");
  await page.keyboard.down("a");
  assert.equal(await text("total"), "2");
  await page.uncheck("#countRepeat");
  await page.keyboard.down("a");
  await page.click("#pauseBtn");
  assert.equal(await text("held"), "0");
  await page.keyboard.up("a");
  await page.keyboard.press("b");
  await page.click("#pauseBtn");
  await page.keyboard.press("c");
  assert.equal(await text("total"), "3");
  assert.equal(await text("coverage"), "2 / 108");
});

check("an IME Shift with no code or location lights right Shift and reports the inference", async (page, text) => {
  const shift = { key: "Shift", code: "", location: 0 };
  await page.dispatchEvent("body", "keydown", shift);
  assert.equal(await page.locator(".key.active").getAttribute("data-code"), "ShiftRight");
  assert.equal(await text("last"), "右 Shift");
  assert.match(await text("diagnostics"), /推定.*空.*位置 0/);
  assert.equal(await text("held"), "1");
  await page.dispatchEvent("body", "keyup", shift);
  assert.equal(await text("held"), "0");
  assert.equal(await page.locator(".key.hit").getAttribute("data-code"), "ShiftRight");
  assert.equal(await text("coverage"), "1 / 108");
  assert.equal(await text("total"), "1");
});

check("Shift location wins over conflicting code, explicit sides stay independent", async (page, text) => {
  const left = { key: "Shift", code: "ShiftLeft", location: 0 };
  const right = { key: "Shift", code: "ShiftLeft", location: 2 };
  await page.dispatchEvent("body", "keydown", left);
  assert.equal(await page.locator(".key.active").getAttribute("data-code"), "ShiftLeft");
  await page.dispatchEvent("body", "keydown", right);
  assert.equal(await text("held"), "2");
  assert.doesNotMatch(await text("diagnostics"), /推定/);
  await page.dispatchEvent("body", "keyup", right);
  assert.equal(await page.locator(".key.active").getAttribute("data-code"), "ShiftLeft");
  await page.dispatchEvent("body", "keyup", { key: "Shift", code: "", location: 0 });
  assert.equal(await text("held"), "0");
});

check("releasing an inferred right Shift keeps left Shift held", async (page, text) => {
  await page.keyboard.down("ShiftLeft");
  const shift = { key: "Shift", code: "Unidentified", location: 0 };
  await page.dispatchEvent("body", "keydown", shift);
  assert.equal(await text("held"), "2");
  await page.dispatchEvent("body", "keyup", shift);
  assert.equal(await page.locator(".key.active").getAttribute("data-code"), "ShiftLeft");
  await page.keyboard.up("ShiftLeft");
  assert.equal(await text("held"), "0");
  assert.equal(await text("coverage"), "2 / 108");
});

check("Shift is tested on focused controls without breaking Shift+Tab", async (page, text) => {
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  assert.equal(await page.locator(":focus").getAttribute("id"), "resetBtn");
  await page.keyboard.down("ShiftRight");
  assert.equal(await page.locator(".key.active").getAttribute("data-code"), "ShiftRight");
  await page.keyboard.press("Tab");
  assert.equal(await page.locator(":focus").getAttribute("id"), "pauseBtn");
  await page.keyboard.up("ShiftRight");
  assert.equal(await text("held"), "0");
});

check("ambiguous non-Shift events do not light a key", async page => {
  for (const key of ["Control", "Alt", "Meta", "Unidentified"]) {
    for (const type of ["keydown", "keyup"]) {
      await page.dispatchEvent("body", type, { key, code: "", location: 0 });
    }
  }
  assert.equal(await page.locator(".key.hit").count(), 0);
});

check("APM expires after one second, the peak survives until reset", async (page, text) => {
  await page.clock.install({ time: new Date("2026-01-01T12:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T12:00:02Z"));
  await page.keyboard.press("a");
  await page.clock.runFor(490);
  await page.keyboard.press("b");
  await page.clock.runFor(509);
  assert.equal(await text("apm"), "120");
  await page.clock.runFor(1);
  assert.equal(await text("apm"), "60");
  await page.clock.runFor(490);
  assert.equal(await text("apm"), "0");
  assert.equal(await text("peak"), "120");
  await page.locator("#resetBtn").evaluate(el => el.click());
  assert.equal(await text("peak"), "0");
});

check("only the keyboard scrolls on narrow screens", async page => {
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  }
});
