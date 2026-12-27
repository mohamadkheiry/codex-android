// Run from the Android source root with CHROME_BIN and playwright-core.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN,
  headless: true,
  timeout: 90000,
});
try {
  const page = await browser.newPage({
    isMobile: true, hasTouch: true, offline: true, reducedMotion: "reduce",
    viewport: { width: 390, height: 824 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.requests = [];
    let role;
    window.StudioHost = { post(raw) {
      const { cmd, body, seq, full } = JSON.parse(raw);
      if (cmd === "projectAccess") window.requests.push(full);
      if (cmd !== "pair") return;
      if (body.action === "host" || body.action === "join") {
        role = body.action === "host" ? "host" : "guest";
        window.receive({ event: "projectAccess", data: { full: false } });
      }
      const result = { role, phase: body.action === "close" ? "closed" : "linked" };
      queueMicrotask(() => window.receive({ event: "pair", data: { seq, result } }));
    }};
  });
  const event = (event, data) => page.evaluate((p) => window.receive(p), { event, data });
  const tap = (s) => page.locator(s).tap();
  const close = () => tap(".sheet-header button");
  const posted = () => page.evaluate(() => window.requests);
  const mode = async (full) => {
    assert.equal(await page.getAttribute("#fullAccess", "aria-pressed"), String(full));
    assert.equal(await page.getAttribute("#askEachTime", "aria-pressed"), String(!full));
    assert.equal(await page.locator("#access.full").count(), Number(full));
  };
  const project = "پروژه-<img src=x>" + "a".repeat(82);
  const layout = async () => {
    const overflow = await page.locator(
      "body,header,main,footer,#status,.row,#sheet,#content,#accessOptions,#fullAccess,#askEachTime",
    ).evaluateAll(nodes => nodes
      .filter(n => n.scrollWidth > n.clientWidth + 1)
      .map(n => n.id || n.tagName));
    assert.deepEqual(overflow, []);
  };
  await page.goto(pathToFileURL(resolve("assets/index.html")).href);
  await event("ready", { test: true });
  await event("account", "Local test provider");
  await event("build", { version: "1.2.3", cli: "fixture" });
  await event("models", [{ id: "fixture", name: "Fixture", levels: ["low"], level: "low" }]);
  await tap("#access");
  assert(await page.isDisabled("#fullAccess"));
  assert(await page.isEnabled("#chooseProject"));
  await close();
  await event("project", { name: project, changed: true });
  await tap("#workspace");
  assert.equal(await page.locator(".project-name bdi").textContent(), project);
  assert.equal(await page.locator("#sheet img").count(), 0);
  await mode(false);
  await tap("#fullAccess");
  await mode(false);
  assert(await page.isDisabled("#fullAccess"));
  await event("projectAccess", { full: false });
  await mode(false);
  await tap("#fullAccess");
  await event("projectAccess", { full: true });
  await mode(true);
  await tap("#askEachTime");
  await mode(true);
  await event("projectAccess", { full: false });
  await mode(false);
  assert.deepEqual(await posted(), [true, true, false]);
  await close();

  const labels = new Set();
  for (const lang of ["en", "fa", "ar", "tr", "de", "fr"]) {
    await tap("#account");
    await tap("#accountLanguage");
    await tap('[data-lang="' + lang + '"]');
    await close();
    await tap("#access");
    const label = await page.getAttribute("#fullAccess", "aria-label");
    labels.add(label);
    if (lang === "fa") assert.equal(label, "دسترسی کامل");
    await tap("#fullAccess");
    await event("projectAccess", { full: true });
    await mode(true);
    assert.equal(await page.textContent("#accessStatus"), label);
    for (const [width, height] of [[320, 568], [740, 360], [390, 824]]) {
      await page.setViewportSize({ width, height });
      await layout();
    }
    await close();
    await event("project", { name: project, changed: false });
    assert(await page.isHidden("#accessStatus"));
  }
  assert.equal(labels.size, 6);
  await event("project", { name: project, changed: false, full: true });
  await page.fill("#input", "Test");
  await tap("#send");
  await event("thread", "chat");
  assert(await page.isVisible("#accessStatus"));
  assert(await page.isDisabled("#access"));
  await event("done", "");
  const before = await posted();
  // Keep the real session adapter, substituting only the QR picker and native transport.
  await page.evaluate(() => {
    window.StudioLinkUI = {
      open: ({ action }) => { window.pairAction = action; },
      update: state => { window.linkRole = state.role; },
      close: () => { window.linkRole = null; },
    };
  });
  for (const action of ["host", "join"]) {
    await event("projectAccess", { full: true });
    await tap("#device");
    await page.evaluate(action => window.pairAction({ action }), action);
    await page.waitForFunction(role => window.linkRole === role, action === "host" ? "host" : "guest");
    await tap("#access");
    await mode(false);
    assert(await page.isDisabled("#fullAccess"));
    await page.evaluate(() => document.querySelector("#fullAccess").click());
    await close();
    await page.evaluate(() => window.StudioSession.stop());
  }
  assert.deepEqual(await posted(), before);
  for (const [name, data] of [
    ["project", { name: "", changed: true }],
    ["account", ""],
    ["offline", "Disconnected"],
  ]) {
    await event("account", "Local test provider");
    await event("project", { name: project, changed: true, full: false });
    await event("projectAccess", { full: true });
    assert(await page.isVisible("#accessStatus"));
    await event(name, data);
    await event("projectAccess", { full: true });
    assert(await page.isHidden("#accessStatus"));
    assert.equal(await page.locator("#access.full").count(), 0);
  }
  assert.deepEqual(errors, []);
  console.log("Android project access, confirmation, resets, QR restrictions and six locales passed.");
} finally {
  await browser.close();
}
