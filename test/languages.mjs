// Run from the Android source root with CHROME_BIN and playwright-core.
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN,
  headless: true,
  timeout: 95000,
});
const out = resolve(process.env.SHOTS || "build/language-check");
await mkdir(out, { recursive: true });
const langs = ["en", "fa", "ar", "tr", "de", "fr"];
const manifest = await readFile("AndroidManifest.xml", "utf8");
const version = manifest.match(/android:versionName="([^"]+)"/)[1];
const lock = JSON.parse(await readFile("native.lock.json", "utf8"));
const cli = lock.aarch64.codex.Version;
const p = await browser.newPage({
  isMobile: true,
  hasTouch: true,
  viewport: { width: 390, height: 824 },
  colorScheme: "dark",
});
const shot = (id) =>
  p.screenshot({
    path: join(out, "android-" + id + ".png"),
    animations: "disabled",
    mask: [p.locator("#cslink-address, #cslink-qr, #cslink-pin, .studio-pair-modal video")],
    maskColor: "#697385",
  });
const errors = [];
p.setDefaultTimeout(45000);
p.on("pageerror", (err) => errors.push(err.message));
const tap = (selector) => p.locator(selector).tap();
const event = (event, data) =>
  p.evaluate((packet) => window.receive(packet), { event, data });
const selectLang = async (lang, signedIn = false) => {
  if (signedIn) await tap("#account");
  await tap(signedIn ? "#accountLanguage" : "#language");
  assert.deepEqual(
    await p
      .locator("#content [data-lang]")
      .evaluateAll((elements) => elements.map((e) => e.dataset.lang)),
    langs,
  );
  if (lang === "fa" && !signedIn) await shot("picker");
  await tap('[data-lang="' + lang + '"]');
  if (signedIn) {
    const about = await p.locator("#content p").last().innerText();
    assert.ok(about.includes(version) && about.includes(cli));
    assert.doesNotMatch(about, /\{(version|cli)\}/);
    await tap(".sheet-header button");
  }
  assert.equal(await p.locator("html").getAttribute("lang"), lang);
  assert.equal(
    await p.locator("html").getAttribute("dir"),
    ["fa", "ar"].includes(lang) ? "rtl" : "ltr",
  );
};
async function layout(lang, stage) {
  for (const [width, height] of [
    [320, 568],
    [740, 360],
    [390, 824],
  ]) {
    await p.setViewportSize({ width, height });
    await p.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        ),
    );
    const wide = await p
      .locator("body,header,main,footer,#composer,.row,#onboarding")
      .evaluateAll((els) =>
        els
          .filter((e) => e.scrollWidth > e.clientWidth + 2)
          .map((e) => [e.id || e.tagName, e.scrollWidth, e.clientWidth]),
      );
    if (wide.length) await shot("overflow-" + lang);
    assert.deepEqual(wide, [], JSON.stringify({ lang, stage, width, wide }));
    if (width !== 740) await shot(stage + "-" + lang + "-" + width);
  }
}
try {
  await p.addInitScript(() => {
    window.sent = [];
    window.StudioHost = {
      post: (raw) => {
        const msg = JSON.parse(raw);
        window.sent.push(msg.cmd);
        if (msg.cmd === "pair")
          queueMicrotask(() =>
            window.receive({
              event: "pair",
              data: { seq: msg.seq, result: { phase: "idle", addresses: [] } },
            }),
          );
      },
    };
  });
  await p.goto(pathToFileURL(resolve("assets/index.html")).href);
  const localTitles = new Set(),
    linkTitles = new Set();
  for (const lang of langs) {
    await event("build", { version, cli });
    const label = p.locator("#appVersion");
    assert.ok(await label.isVisible());
    assert.equal(await label.textContent(), "v" + version);
    await event("ready", { test: false });
    await event("account", "");
    await selectLang(lang);
    localTitles.add(await p.locator("h1").textContent());
    await layout(lang, "login");
    await tap("#linkLogin");
    await p.locator("#cslink-image:enabled").waitFor();
    linkTitles.add(await p.locator("#cslink-title").textContent());
    await shot("qr-" + lang);
    await tap("#cslink-close");
    await p.reload();
    await p.waitForFunction(() => window.sent?.includes("start"));
    assert.equal(await p.locator("html").getAttribute("lang"), lang);
    console.log("Android login, QR and persistence", lang);
  }
  assert.equal(localTitles.size, 6);
  assert.equal(linkTitles.size, 6);
  await event("build", { version, cli });
  await event("ready", { test: true });
  await event("account", "ChatGPT");
  await event("models", [
    {
      id: "fixture",
      name: "GPT-6.3-Astra",
      active: true,
      levels: ["low", "medium", "high", "xhigh"],
      level: "medium",
    },
  ]);
  for (const lang of langs) {
    await selectLang(lang, true);
    await layout(lang, "home");
    await tap("#model");
    await shot("model-" + lang);
    await tap(".sheet-header button");
  }
  const msg = "New chat",
    draft = "فایل README.md / Save";
  await event("chat", {
    id: "kept",
    messages: [
      { who: "user", text: msg },
      { who: "assistant", text: "Open project" },
    ],
  });
  await event("file", { name: "Language.txt", text: "unchanged" });
  await p.fill("#input", draft);
  for (const lang of langs) {
    await selectLang(lang, true);
    assert.equal(await p.locator("#log .user").textContent(), msg);
    assert.equal(
      await p.locator("#log .assistant").textContent(),
      "Open project",
    );
    assert.equal(await p.inputValue("#input"), draft);
    assert((await p.locator("#file").textContent()).includes("Language.txt"));
    assert.equal(
      await p.evaluate(() => window.sent.filter((m) => m === "send").length),
      0,
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "All Android languages, directions, chat, draft and file checks passed",
  );
} catch (e) {
  await shot("error").catch(() => {});
  console.log(errors);
  throw e;
} finally {
  await browser.close();
}
