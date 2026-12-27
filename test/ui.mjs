import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN,
  headless: true,
  timeout: 90000,
});
try {
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 384, height: 768 },
  });
  const page = await context.newPage(),
    errors = [];
  page.setDefaultTimeout(25000);
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    window.calls = [];
    window.StudioHost = { post: (s) => calls.push(JSON.parse(s)) };
  });
  await page.goto(pathToFileURL(resolve("assets/index.html")).href);
  const event = (event, data) =>
    page.evaluate(([event, data]) => receive({ event, data }), [event, data]);
  const last = () => page.evaluate(() => calls.at(-1));
  const tap = (selector) => page.locator(selector).tap();
  assert.equal((await last()).cmd, "start");
  await event("ready", { test: false });
  await event("account", "");
  await tap("#login");
  assert.equal((await last()).cmd, "login");
  await tap("#apikey");
  assert.equal((await last()).cmd, "key");
  await event("account", "ChatGPT");
  await event("models", [
    {
      id: "fixture",
      name: "GPT-6.3-Astra",
      active: true,
      levels: ["low", "medium", "high", "xhigh", "max", "ultra"],
      level: "medium",
      fast: "priority",
    },
  ]);
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [414, 896],
    [768, 1024],
    [740, 360],
  ]) {
    await page.setViewportSize({ width, height });
    const issues = await page.evaluate(() =>
      [...document.querySelectorAll("body,main,footer,#composer,.row")]
        .filter((n) => n.scrollWidth > n.clientWidth + 1)
        .map((n) => n.id || n.tagName),
    );
    assert.deepEqual(issues, []);
    assert(await page.locator("#model").isVisible());
  }
  await page.setViewportSize({ width: 384, height: 768 });
  await tap("#model");
  await tap('[aria-label="Fast mode"]');
  const slider = page.getByRole("slider");
  await slider.press("End");
  await slider.press("ArrowLeft");
  assert.equal(await slider.getAttribute("aria-valuetext"), "Extra High");
  await tap(".sheet-header button");
  await event("file", { name: "fixture.txt", text: "sample" });
  await page.fill("#input", "سلام");
  await tap("#send");
  const send = await last();
  assert.equal(send.model, "fixture");
  assert.equal(send.fast, true);
  assert.equal(send.level, "xhigh");
  assert(send.text.includes("sample"));
  assert(send.text.includes("سلام"));
  await event("thread", "example");
  await event("delta", { id: "a", text: "text" });
  const fence = String.fromCharCode(96).repeat(3);
  await event("assistant", {
    id: "a",
    text:
      "<img src=x onerror=alert(1)>\n" +
      fence +
      "js\nconsole.log(42)\n" +
      fence,
  });
  await event("done", "");
  assert.equal(await page.locator("article img").count(), 0);
  await tap(".tools button");
  assert.equal((await last()).cmd, "export");
  await tap("#new");
  await page.fill("#input", "test failure");
  await tap("#send");
  await tap("#send");
  assert.equal((await last()).cmd, "stop");
  await event("error", "test failure");
  assert.equal(await page.inputValue("#input"), "test failure");
  assert.equal(await page.locator("article.user").count(), 0);
  await tap("#send");
  assert.equal(await page.locator("article.user").count(), 1);
  await event("assistant", { id: "retry", text: "ok" });
  await event("done", "");
  assert.equal(await page.locator("article.user").count(), 1);
  assert.equal(await page.inputValue("#input"), "");
  await event("history", [{ id: "abc", title: "A saved chat" }]);
  await tap("#menu");
  await page.getByText("A saved chat").tap();
  assert.deepEqual(await last(), { cmd: "open", id: "abc" });
  assert.deepEqual(errors, []);
  console.log(
    "Sign-in actions, layouts, effort, speed, file input/output, text rendering, stop, retry and history passed.",
  );
} finally {
  await browser.close();
}
