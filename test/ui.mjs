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
    assert(await page.locator("#workspace").isVisible());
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
  await event("chat", { id: "abc", messages: [{ who: "user", text: "old" }] });
  await tap("#access");
  await tap("#chooseProject");
  assert.equal((await last()).cmd, "chooseProject");
  const project = "پروژه-" + "a".repeat(90);
  await event("project", { name: project, changed: true });
  assert.equal(await page.locator("#log article").count(), 0);
  assert.equal(await page.textContent("#workspace bdi"), project);
  await tap("#menu");
  assert.equal(await page.getByText("A saved chat").count(), 0);
  await tap(".sheet-header button");
  await page.fill("#input", "Update the project");
  await tap("#send");
  assert.equal((await last()).id, "");
  assert(await page.locator("#access").isDisabled());
  await event("thread", "project-chat");
  assert.equal(await page.textContent("#projectCaption bdi"), project);
  const activity = { title: "Read demo.py", status: "running" };
  await event("activity", activity);
  await event("activity", { ...activity, status: "ok", detail: "<img src=x>" });
  assert.equal(await page.locator("details.activity").count(), 1);
  await tap("details.activity summary");
  assert.equal(await page.textContent("details.activity pre"), "<img src=x>");
  const edit = {
    id: "first", project, kind: "write", path: "src/hello.py",
    before: "a\nold\nz\n", after: "a\n<img src=x>\nz\n",
  };
  const run = { id: "run", project, kind: "command", command: "wc -l src/hello.py" };
  const decisions = () => page.evaluate(() => calls.filter((v) => v.cmd === "decision"));
  await event("approval", edit);
  assert.equal(await page.textContent("#reviewPath"), edit.path);
  assert.equal(await page.textContent("#preview .removed"), "− old\n");
  assert.equal(await page.textContent("#preview .added"), "+ <img src=x>\n");
  assert.equal(await page.locator("#review img, details img").count(), 0);
  assert.deepEqual(await decisions(), []);
  await event("approvalClosed", { id: "different" });
  assert(await page.locator("#review").isVisible());
  await tap("#approve");
  await event("approval", edit);
  assert.deepEqual(await decisions(), [{ cmd: "decision", id: "first", allow: true }]);
  await event("approval", run);
  assert.equal(await page.textContent("#preview"), run.command);
  assert.equal(await page.evaluate(() => window.backAction()), true);
  assert.deepEqual(await last(), { cmd: "decision", id: "run", allow: false });
  await event("approval", { ...run, id: "close" });
  await tap("#dismissReview");
  assert.deepEqual(await last(), { cmd: "decision", id: "close", allow: false });
  await event("approval", { ...run, id: "expired" });
  await event("approvalClosed", { id: "expired" });
  assert(await page.locator("#review").isHidden());
  assert.equal((await decisions()).length, 3);
  await event("approval", { ...run, id: "unknown", project: "other" });
  assert.deepEqual(await last(), { cmd: "decision", id: "unknown", allow: false });
  await event("approval", { ...edit, id: "bad", after: null });
  assert.deepEqual(await last(), { cmd: "decision", id: "bad", allow: false });
  await event("approval", { ...run, id: "approved-command" });
  await tap("#approve");
  assert.deepEqual(await last(), { cmd: "decision", id: "approved-command", allow: true });
  for (const [width, height] of [[320, 568], [740, 360]]) {
    await page.setViewportSize({ width, height });
    const id = "create-" + width;
    await event("approval", { ...edit, id, before: null, after: "x".repeat(9000) });
    assert.equal(await page.textContent("#approve"), "Create file");
    const overflow = await page.evaluate(() =>
      ["body", "header", "#review", "#reviewBody", "#preview", "#reviewActions"].filter((s) => {
        const el = document.querySelector(s);
        return el.scrollWidth > el.clientWidth + 1;
      }),
    );
    assert.deepEqual(overflow, []);
    const box = await page.locator("#approve").boundingBox();
    assert(box && box.y + box.height <= height + 1);
    await tap("#reject");
    assert.deepEqual(await last(), { cmd: "decision", id, allow: false });
  }
  await page.setViewportSize({ width: 384, height: 768 });
  await event("done", "");
  await tap("#access");
  await tap("#leaveProject");
  assert.equal((await last()).cmd, "leaveProject");
  await event("project", { name: "", changed: true });
  await tap("#workspace");
  assert.equal((await last()).cmd, "chooseProject");
  assert.deepEqual(errors, []);
  console.log(
    "Sign-in, layouts, model, attachments, chat, retry, history, folders, tool traces and approvals passed.",
  );
} finally {
  await browser.close();
}
