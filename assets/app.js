"use strict";
const words = window.AndroidWords, tr = words.get;
const $ = (s) => document.querySelector(s);
const create = (name, cls, value) => {
  const n = document.createElement(name);
  if (cls) n.className = cls;
  if (value != null) n.textContent = value;
  return n;
};
const paths = {
  key: "M16 3a6 6 0 0 0-5.7 7.9L2 19v3h4v-3h3v-3h2l2-2A6 6 0 1 0 16 3Zm1.5 4v.5",
  forward: "M4 12h16m-7-7 7 7-7 7",
  profile: "M20 21a8 7 0 0 0-16 0M16 7a4 4 0 1 0-8 0 4 4 0 0 0 8 0",
  exit: "M11 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6m-2-9h12m-5-5 5 5-5 5",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.4",
  chat: "M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 4V6a2 2 0 0 1 2-2Z",
  chip: "M6 5h12a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3",
  globe: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c5 5 5 15 0 20M12 2c-5 5-5 15 0 20",
  qr: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM21 14v3M14 21h3M21 20v1",
  unlink: "M3 3l18 18M10 14a5 5 0 0 1-7-7m7 13a5 5 0 0 1-7-7M14 4a5 5 0 0 1 7 7M14 10l3-3M7 17l3-3",
  panel: "M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2M9 4v16",
  new: "M13 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-8M10 14l1-4 8-8 3 3-8 8z",
  plus: "M12 4v16M4 12h16",
  up: "M12 21V4m-7 7 7-7 7 7",
  close: "M6 6l12 12M6 18 18 6",
  down: "M6 9l6 6 6-6",
  stop: "M6 6h12v12H6z",
  shield: "M12 2c3 2 5 3 9 4v5c0 5-4 9-9 11-5-2-9-6-9-11V6c4-1 6-2 9-4z",
  folder: "M2 7V5q0-2 2-2h5l3 3h8q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7Zm0 2h20",
  terminal: "m4 6 6 6-6 6m9 0h7",
  code: "m7 6-6 6 6 6m10-12 6 6-6 6M14 4l-4 16",
  file: "M14 2H5v20h14V7l-5-5v5h5M9 12h6m-6 4h4",
  bug: "M7 10a5 5 0 0 1 10 0v5a5 5 0 0 1-10 0zM9 5 6 2m9 3 3-3M7 10 3 7m14 3 4-3M7 14H2m15 0h5M7 17l-4 3m14-3 4 3",
  zap: "M14 2 4 14h7l-1 8 10-12h-7z",
  reset: "M4 4v6h6M4 10a8 8 0 1 1 1 7",
  check: "M4 12l5 5L20 6",
  history: "M4 4v6h6M4 10a8 8 0 1 1 1 7M12 7v5l3 2",
  save: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
};
paths.shieldAlert = paths.shield + "M12 7.25v5M12 16v.25";
function icon(name) {
  const ns = "http://www.w3.org/2000/svg",
    s = document.createElementNS(ns, "svg"),
    p = document.createElementNS(ns, "path");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("aria-hidden", "true");
  p.setAttribute("d", paths[name]);
  s.append(p);
  return s;
}
document
  .querySelectorAll("[data-icon]")
  .forEach((n) => n.prepend(icon(n.dataset.icon)));
const post = (cmd, opts = {}) =>
  StudioHost.post(JSON.stringify({ cmd, ...opts }));
const dialog = $("#sheet"),
  review = $("#review"),
  content = $("#content"),
  input = $("#input"),
  log = $("#log");
let connected = false,
  build = null,
  offline = false,
  account = "",
  project = "",
  fullAccess = false,
  changingAccess = false,
  pendingReview = null,
  fixture = false,
  models = [],
  active,
  level,
  fast = false,
  entries = [],
  id = "",
  file = null,
  working = false;
let draft = "",
  lastFile = null,
  pendingMessage = null,
  replied = false;
let lastNotice = "";
function notice(message) {
  lastNotice = message || "";
  $("#notice span").textContent = words.message(lastNotice);
  $("#notice").hidden = !message;
}
$("#notice button").onclick = () => notice("");
// Capture only the explicitly marked chrome in the local template. Names,
// transcripts, code and drafts never take part in the language lookup.
const labels = [
  "h1", "#subtitle", "#busy span:last-child", "#login span",
  "#linkLogin span", "#apikey span", "#reject", "#suggestions button span",
].flatMap((selector) => [...document.querySelectorAll(selector)])
  .map((node) => [node, node.textContent.trim()]);
const accessible = [...document.querySelectorAll("[aria-label]")]
  .map((node) => [node, node.getAttribute("aria-label")]);
const prompts = [...document.querySelectorAll("[data-prompt]")]
  .map((node) => [node, node.dataset.prompt]);
function languageButton(node) {
  const { languages, lang } = window.StudioI18n;
  const name = languages[lang];
  const label = node.querySelector("span");
  label.lang = lang;
  label.textContent = name;
  node.setAttribute("aria-label", tr("Language") + " · " + name);
  node.title = tr("Language") + " · " + name;
}
function applyLanguage() {
  labels.forEach(([node, text]) => (node.textContent = tr(text)));
  accessible.forEach(([node, label]) => node.setAttribute("aria-label", tr(label)));
  prompts.forEach(([node, prompt]) => (node.dataset.prompt = tr(prompt)));
  input.placeholder = tr("Ask Codex anything");
  languageButton($("#language"));
  log.querySelectorAll("[data-save]").forEach((b) => {
    b.querySelector("span").textContent = tr("Save") + " " + b.dataset.save;
  });
  log.querySelectorAll("details.activity").forEach(localizeActivity);
  notice(lastNotice);
  paint();
  resize();
  post("language", { lang: window.StudioI18n.lang });
}
function languages(fromAccount) {
  sheet("Language");
  const i18n = window.StudioI18n;
  for (const [lang, name] of Object.entries(i18n.languages)) {
    const current = lang === i18n.lang;
    const select = item(name, () => {
      words.set(lang);
      applyLanguage();
      if (fromAccount) {
        sign();
        $("#accountLanguage").focus({ preventScroll: true });
      } else {
        closeSheet();
      }
    }, null, current ? "active" : "");
    const tag = create("bdi", "lang-mark", lang.toUpperCase());
    tag.setAttribute("aria-hidden", "true");
    select.prepend(tag);
    if (current) select.append(icon("check"));
    select.dataset.lang = lang;
    select.lang = lang;
    select.setAttribute("aria-pressed", String(current));
  }
}
$("#language").onclick = () => languages(false);
function sheet(title) {
  content.replaceChildren();
  dialog.dataset.panel = title;
  $(".sheet-header strong").textContent = tr(title);
  if (!dialog.open) dialog.showModal();
  content.scrollTop = 0;
}
const closeSheet = () => dialog.close();
$(".sheet-header button").onclick = closeSheet;
dialog.addEventListener("click", (e) => {
  if (e.target === dialog && e.clientY < dialog.getBoundingClientRect().top)
    closeSheet();
});
window.backAction = () => {
  if (window.StudioSession.back()) return true;
  if (review.open) {
    decide(false);
    return true;
  }
  if (dialog.open) {
    closeSheet();
    return true;
  }
  return false;
};
function button(label, fn, ico, cls = "") {
  const b = create("button", cls);
  if (ico) b.append(icon(ico));
  const text = create("span", "", label);
  text.dir = "auto";
  b.append(text);
  b.onclick = fn;
  return b;
}
function item(label, fn, ico, cls) {
  const b = button(label, fn, ico, cls);
  content.append(b);
  return b;
}
function help(text) {
  content.append(create("p", "", tr(text)));
}
function sign() {
  sheet(account ? "Account" : "Sign in to Codex");
  const language = item("", () => languages(true), "globe");
  language.id = "accountLanguage";
  languageButton(language);
  language.insertBefore(create("b", "", tr("Language")), language.lastChild);
  if (!connected) {
    help(
      "Codex is starting on this device. If it cannot start, close this app and reopen it.",
    );
    return;
  }
  if (account) {
    help(
      tr("Connected with {account}. Conversations are stored on this device.")
        .replace("{account}", () => tr(account)),
    );
    if (!fixture)
      item(tr("Sign out"), () => {
        post("logout");
        closeSheet();
      }, "exit", "sign-out");
  } else {
    help(
      "Use your ChatGPT account to start a conversation. A code will appear here. Enter it only in the official browser sign-in page.",
    );
    item(
      tr("Continue with ChatGPT"),
      () => {
        closeSheet();
        notice("Requesting a sign-in code…");
        post("login");
      },
      null,
      "primary",
    );
    item(tr("Use an API key"), () => {
      closeSheet();
      post("key");
    }, "key");
  }
  if (build) {
    const description = tr(
      "Independent Android client · {version}\nCodex CLI {cli} runs on this device. Model requests require internet.",
    );
    content.append(create("p", "about", description.replace(
      /\{(version|cli)\}/g, (_, key) => "\u2066" + build[key] + "\u2069",
    )));
  }
}
function chooseProject() {
  if (working || pendingReview || changingAccess) return;
  closeSheet();
  post("chooseProject");
}
const fullAccessHint =
  "Codex can save edits and run supported commands for this project without asking again.";
function canChangeAccess() {
  return Boolean(project && account && connected && !working && !pendingReview &&
    !changingAccess && !window.StudioSession.active());
}
function reportAccess(full) {
  changingAccess = false;
  fullAccess = Boolean(project && account && connected && full === true &&
    !window.StudioSession.active());
}
function requestAccess(full) {
  if (!canChangeAccess() || full === fullAccess) return;
  // Keep the previous selection until Android reports approval or cancellation.
  changingAccess = true;
  paintAccess();
  post("projectAccess", { full });
}
function accessOptions() {
  const heading = create("h3", "", tr("Folder access"));
  heading.id = "accessHeading";
  const group = create("div");
  group.id = "accessOptions";
  group.setAttribute("role", "group");
  group.setAttribute("aria-labelledby", heading.id);
  for (const [full, id, label, description] of [
    [false, "askEachTime", "Ask each time", "Approve each edit and command separately."],
    [true, "fullAccess", "Full access", fullAccessHint],
  ]) {
    const option = button(tr(label), () => requestAccess(full), full ? "shieldAlert" : "shield");
    option.id = id;
    const detail = create("small", "", tr(description));
    detail.id = id + "Detail";
    option.setAttribute("aria-label", tr(label));
    option.setAttribute("aria-describedby", detail.id);
    option.querySelector("span").append(detail);
    option.append(icon("check"));
    group.append(option);
  }
  content.append(heading, group);
  const linked = create("p", "", tr("Disconnect the linked device to change folder access."));
  linked.id = "accessLinked";
  content.append(linked);
  help("Codex can read files in the selected folder and send their contents to the model. Commands run on a temporary copy.");
  help("Full access ends if you change or disconnect the folder, sign out, or restart the app. Hosting or joining a QR chat also turns it off.");
}
function paintAccess() {
  const shield = $("#access");
  const label = tr("Project and permissions");
  const mode = tr(fullAccess ? "Full access" : "Ask each time");
  shield.setAttribute("aria-label", project ? label + " · " + mode : label);
  shield.classList.toggle("active", Boolean(project));
  if (shield.classList.contains("full") !== fullAccess) {
    shield.classList.toggle("full", fullAccess);
    shield.replaceChildren(icon(fullAccess ? "shieldAlert" : "shield"));
  }
  shield.disabled = $("#workspace").disabled = working || !connected || changingAccess;
  const status = $("#accessStatus");
  status.hidden = !fullAccess;
  if (status.textContent !== (fullAccess ? mode : ""))
    status.textContent = fullAccess ? mode : "";
  $("#projectHint").textContent = tr(fullAccess ? fullAccessHint :
    "Codex can read files in this folder. You approve each edit and command.");
  if (!dialog.open || dialog.dataset.panel !== "Project and permissions") return;
  $("#accessLinked").hidden = !window.StudioSession.active();
  $("#accessOptions").setAttribute("aria-busy", String(changingAccess));
  for (const [option, selected] of [[$("#askEachTime"), !fullAccess], [$("#fullAccess"), fullAccess]]) {
    option.disabled = !canChangeAccess();
    option.setAttribute("aria-pressed", String(selected));
  }
  $("#chooseProject").disabled = changingAccess;
  if ($("#leaveProject")) $("#leaveProject").disabled = changingAccess;
}
function info() {
  if (working || pendingReview || changingAccess || !connected || !account) return;
  sheet("Project and permissions");
  if (project) {
    const label = create("div", "project-name");
    label.append(icon("folder"), create("bdi", "", project));
    content.append(label);
    accessOptions();
  }
  item(tr(project ? "Change folder" : "Open project"), chooseProject, "folder").id =
    "chooseProject";
  if (project)
    item(
      tr("Disconnect folder"),
      () => {
        if (working || pendingReview || changingAccess) return;
        closeSheet();
        post("leaveProject");
      },
      "close",
    ).id = "leaveProject";
  else accessOptions();
  paintAccess();
  item(
    tr("Attach a text file"),
    () => {
      closeSheet();
      post("pick");
    },
    "plus",
  );
  help("Attach a UTF-8 file up to 120 KB to your next message. Tap Save on a code block to export it.");
}
function localizeActivity(trace) {
  const { title, detail, status } = trace.activity;
  const summary = trace.querySelector("summary bdi");
  const pre = trace.querySelector("pre");
  const operation = /^(List|Read|Edit|Create) (.+)$/s.exec(title);
  summary.textContent = operation ? tr(operation[1]) + " " + operation[2]
    : title === "Project" ? tr(title) : title;
  pre.textContent = detail || tr("Working…");
  pre.dir = "ltr";
  if (window.StudioI18n.lang === "en") return;
  let label;
  if (!detail || status === "running") label = tr(detail || "Working…");
  else if (/^Exit code: -?\d+\n/.test(detail)) {
    // The following lines are process output. Preserve every byte of text.
    pre.textContent = detail.replace(/^Exit code: (-?\d+)\n/, (_, n) =>
      tr("Exit code") + " " + words.number(n) + "\n");
  } else if (status === "error") label = words.message(detail);
  else if (operation?.[1] === "Read" && /^\d+ characters$/.test(detail))
    label = words.number(detail.split(" ")[0]) + " " + tr("characters");
  else if (operation?.[1] === "List" && detail === "(empty folder)") label = tr(detail);
  else if (["Edit", "Create"].includes(operation?.[1]))
    label = detail.replace(/^(Created|Updated|Unchanged) /, (_, verb) => tr(verb) + " ");
  if (label) {
    pre.dir = "auto";
    pre.textContent = label;
  }
}
function activity({ title, detail, status }) {
  const main = $("main");
  const follow = main.scrollHeight - main.scrollTop - main.clientHeight < 140;
  const last = log.lastElementChild;
  const trace =
    last?.matches("details.running") && last.dataset.title === title
      ? last
      : create("details");
  trace.className = "activity " + status;
  trace.dataset.title = title;
  const summary = create("summary");
  summary.append(
    icon(status === "ok" ? "check" : status === "error" ? "close" : "terminal"),
    create("bdi", "", title),
    icon("down"),
  );
  trace.activity = { title, detail, status };
  trace.replaceChildren(summary, create("pre"));
  localizeActivity(trace);
  if (!trace.isConnected) log.append(trace);
  if (follow) down();
}

// Bound diff work even on generated files with thousands of changed lines.
// The common prefix/suffix are omitted except for two lines of context.
function showDiff(pre, before, after) {
  const lines = (text) => text?.match(/[^\n]*\n|[^\n]+$/g) || [];
  const old = lines(before), next = lines(after);
  let start = 0, end = old.length, stop = next.length;
  while (start < end && start < stop && old[start] === next[start]) start++;
  while (end > start && stop > start && old[end - 1] === next[stop - 1]) {
    end--;
    stop--;
  }
  const from = Math.max(0, start - 2);
  const block = (cls, mark, rows) => {
    if (!rows.length) return;
    const text = rows.map((row) => mark + " " + row).join("");
    pre.append(create("span", cls, text));
    if (!text.endsWith("\n"))
      pre.append(create("span", "context", "  " + tr("No newline at end of file")));
  };
  if (!old.length && !next.length) {
    pre.textContent = tr("Empty file");
    return;
  }
  pre.append(create("span", "location", tr("Line") + " " + words.number(from + 1)));
  block("context", " ", old.slice(from, start));
  block("removed", "−", old.slice(start, end));
  block("added", "+", next.slice(start, stop));
  block("context", " ", next.slice(stop, stop + 2));
}

const reviewed = new Set();
function closeReview() {
  if (!pendingReview) return;
  reviewed.add(pendingReview);
  pendingReview = null;
  review.close();
  $("#preview").replaceChildren();
}
function decide(allow) {
  if (!pendingReview) return;
  const id = pendingReview;
  closeReview();
  post("decision", { id, allow });
}
function requestReview(data) {
  const id = data?.id;
  if (id == null || reviewed.has(id) || id === pendingReview) return;
  const command = data.kind === "command";
  const valid = command
    ? typeof data.command === "string" && data.command.trim()
    : data.kind === "write" &&
      typeof data.path === "string" && data.path &&
      (data.before === null || typeof data.before === "string") &&
      typeof data.after === "string";
  if (!working || !account || !project || data.project !== project ||
      typeof id !== "string" || !id || pendingReview || !valid) {
    reviewed.add(id);
    post("decision", { id, allow: false });
    return;
  }
  pendingReview = id;
  try {
    closeSheet();
    const action = command ? "Run command" : data.before === null ? "Create file" : "Apply edit";
    review.dataset.kind = command ? "command" : "edit";
    $("#reviewTitle").textContent = tr(action + "?");
    $("#approve").textContent = tr(action);
    $(".review-project bdi").textContent = project;
    $("#reviewPath").hidden = command;
    $("#reviewPath").textContent = command ? "" : data.path;
    const pre = $("#preview");
    pre.replaceChildren();
    if (command) pre.textContent = data.command;
    else showDiff(pre, data.before, data.after);
    $("#reviewInfo").textContent = tr(command
      ? "Runs once on a temporary copy. Output is shared with Codex."
      : "This saves the change directly to your project.");
    review.showModal();
    $("#reviewBody").scrollTop = 0;
  } catch {
    decide(false);
    notice("Couldn’t open the preview. The request was declined.");
  }
}
$("#approve").onclick = () => decide(true);
$("#reject").onclick = $("#dismissReview").onclick = () => decide(false);
review.addEventListener("cancel", (e) => {
  e.preventDefault();
  decide(false);
});
review.addEventListener("close", () => {
  if (!review.open) decide(false);
});
review.addEventListener("click", (e) => {
  if (e.target === review && e.clientY < review.getBoundingClientRect().top)
    decide(false);
});

function history() {
  if (working) return;
  sheet("Chats on this device");
  item(tr("New chat"), reset, "new", "start-chat");
  if (!entries.length) help("Your recent conversations will appear here.");
  entries.forEach((t) =>
    item(
      t.title || tr("New chat"),
      () => {
        closeSheet();
        post("open", { id: t.id });
      },
      "chat",
      t.id === id ? "active" : "",
    ),
  );
}
function resize() {
  input.dir = input.value ? "auto" : document.documentElement.dir;
  input.style.height = "auto";
  input.style.height = Math.max(60, input.scrollHeight + 2) + "px";
}
function paint() {
  const signedOut = !account;
  document.body.classList.toggle("signed-out", signedOut);
  $("#subtitle").hidden = $("#onboarding").hidden = !signedOut;
  for (const selector of [
    "#menu",
    "#new",
    "#device",
    "#workspace",
    "#composer",
  ])
    $(selector).hidden = signedOut;
  $("#login").disabled = $("#apikey").disabled = !connected;
  $("#send").disabled =
    !working && (!connected || !input.value.trim() || !active);
  $("#send").replaceChildren(icon(working ? "stop" : "up"));
  $("#send").setAttribute("aria-label", tr(working ? "Stop" : "Send"));
  $("#device").setAttribute("aria-label", tr($("#device").classList.contains("linked")
    ? "Disconnect device" : "Link devices"));
  $("#language").hidden = !signedOut && !working;
  $("#account").hidden = signedOut || working;
  $("#account").setAttribute("aria-label", tr("Account") + " · " + tr(account || "Sign in"));
  $("#file").setAttribute("aria-label", tr("Remove attachment") + (file ? " " + file.name : ""));
  $("#file").hidden = !file;
  if (file && $("#file span")?.textContent !== file.name)
    $("#file").replaceChildren(icon("file"), create("span", "", file.name), icon("close"));
  if (!file && $("#file").firstChild) $("#file").replaceChildren();
  $("#busy").hidden = !working;
  $("#welcome").hidden = $("#suggestions").hidden = Boolean(
    log.children.length || id || working,
  );
  log.hidden = !$("#welcome").hidden;
  if (signedOut) {
    $("#suggestions").hidden = true;
    $("#welcome").hidden = false;
    log.hidden = true;
  }
  $("#account").title = tr(offline ? "Offline" : connected ? account || "Sign in" : "Starting…");
  $("#device").disabled = working && !$("#device").classList.contains("linked");
  $("#state").textContent = tr(offline ? "Disconnected" : connected
    ? fixture
      ? "Local test provider"
      : signedOut
        ? "Independent client · Android"
        : "Codex · On device"
    : "Starting Codex…");
  $("#status").classList.toggle("connected", connected);
  $("#projectCaption").hidden = !project || !id || signedOut;
  $("#projectCaption bdi").textContent = project;
  $("#workspace bdi").textContent = project || tr("Open project");
  $("#projectHint").hidden = !project || signedOut;
  paintAccess();
  $("#model span").textContent = active ? modelName(active) : "Codex";
  $("#model").classList.toggle("fast", fast);
  $("#model").setAttribute("aria-label", [
    active ? modelName(active) : "Codex", effort(level), fast && tr("Fast mode"),
  ].filter(Boolean).join(" · "));
  $("#model").disabled = !active || working;
  $("#new").disabled = $("#menu").disabled = $("#account").disabled = working;
  $("#title").textContent = id
    ? entries.find((x) => x.id === id)?.title || tr("Conversation")
    : "Codex Studio";
}
function reset() {
  if (working) return;
  window.StudioSession.stop();
  closeSheet();
  id = "";
  file = null;
  input.value = "";
  draft = "";
  log.replaceChildren();
  notice("");
  resize();
  paint();
}
const modelName = (m) => m.name.replace(/^(GPT-[\d.]+)-/i, "$1 ");
const effort = (x) =>
  tr(x === "xhigh"
    ? "Extra High"
    : x
      ? x[0].toUpperCase() + x.slice(1)
      : "Default");
function remember() {
  localStorage.setItem(
    "choice",
    JSON.stringify({ id: active.id, level, fast }),
  );
  paint();
}
function choose(m) {
  active = m;
  level = m.level || m.levels[0];
  fast = false;
  remember();
  tune();
}
function tune() {
  if (!active) return;
  sheet("Model and reasoning");
  const top = create("div", "tuning");
  const speed = button(
    "",
    () => {
      fast = !fast;
      remember();
      tune();
    },
    "zap",
    fast ? "active" : "",
  );
  speed.disabled = !active.fast;
  speed.setAttribute("aria-label", tr("Fast mode"));
  speed.setAttribute("aria-pressed", String(fast));
  const reset = button(
    "",
    () => choose(models.find((m) => m.active) || models[0]),
    "reset",
  );
  reset.setAttribute("aria-label", tr("Reset to defaults"));
  const center = create("div"),
    value = create("strong", "", effort(level));
  center.append(value, create("small", "", modelName(active)));
  top.append(speed, center, reset);
  content.append(top);
  const extra = active.levels.filter((x) =>
    ["ultra", "persistent"].includes(x),
  );
  const levels = active.levels.filter((x) => !extra.includes(x));
  if (extra.includes(level) && levels.length)
    item(tr("Return to slider"), () => {
      level = levels.at(-1);
      remember();
      tune();
    });
  else if (levels.length > 1) {
    const rail = create("div", "rail"),
      track = create("div", "track"),
      inner = create("div"),
      range = create("input");
    range.type = "range";
    range.min = "0";
    range.max = String(levels.length - 1);
    range.step = "1";
    range.value = String(Math.max(0, levels.indexOf(level)));
    range.setAttribute("aria-label", tr("Reasoning effort"));
    inner.append(create("b"));
    levels.forEach((v, i) => {
      const dot = create("i");
      dot.style.left = (100 * i) / (levels.length - 1) + "%";
      inner.append(dot);
    });
    inner.append(create("span"));
    track.append(inner);
    rail.append(track, range);
    content.append(rail);
    function show() {
      level = levels[Number(range.value)];
      value.textContent = effort(level);
      range.setAttribute("aria-valuetext", effort(level));
      track.style.setProperty(
        "--pos",
        (100 * range.value) / (levels.length - 1) + "%",
      );
      inner.querySelectorAll("i").forEach((point, index) =>
        point.classList.toggle("filled", index < Number(range.value)),
      );
    }
    show();
    range.oninput = () => {
      show();
      remember();
    };
  }
  content.append(
    create(
      "p",
      "caption",
      !active.fast
        ? tr("Standard speed")
        : fast
          ? tr("Fast mode · increased usage")
          : tr("Standard speed · tap the bolt for Fast"),
    ),
  );
  if (extra.length) {
    content.append(create("h3", "", tr("Additional modes")));
    extra.forEach((x) =>
      item(
        effort(x),
        () => {
          level = x;
          remember();
          tune();
        },
        level === x ? "check" : null,
        level === x ? "active" : "",
      ),
    );
  }
  content.append(create("h3", "", tr("Models")));
  models.forEach((m) => {
    const choice = item(modelName(m), () => choose(m), "chip", active === m ? "active" : "");
    choice.setAttribute("aria-pressed", String(active === m));
    if (active === m) choice.append(icon("check"));
  });
}
function append(who, text, ref) {
  const el = create("article", who);
  el.message = text;
  el.dir = "auto";
  el.dataset.id = ref || "";
  el.textContent = text;
  log.append(el);
  if (who === "assistant") render(el, text);
  return el;
}
function render(el, text) {
  el.message = text;
  el.replaceChildren();
  const fence = new RegExp("\\x60{3}([^\\n]*)\\n([\\s\\S]*?)\\x60{3}", "g");
  let last = 0;
  for (const match of text.matchAll(fence)) {
    el.append(document.createTextNode(text.slice(last, match.index)));
    const pre = create("pre", "", match[2]);
    pre.dir = "ltr";
    const type = match[1].trim().toLowerCase();
    const ext =
      {
        javascript: "js",
        typescript: "ts",
        python: "py",
        kotlin: "kt",
        rust: "rs",
        shell: "sh",
      }[type] || (/^[a-z0-9]{1,10}$/.test(type) ? type : "txt");
    const tools = create("div", "tools");
    const save = button(
      tr("Save") + " " + ext,
      () => post("export", { filename: "snippet." + ext, text: match[2] }),
      "save",
    );
    save.dataset.save = ext;
    tools.append(create("bdi", "", ext), save);
    el.append(pre, tools);
    last = match.index + match[0].length;
  }
  el.append(document.createTextNode(text.slice(last)));
}
function down() {
  requestAnimationFrame(() => {
    $("main").scrollTop = $("main").scrollHeight;
  });
}
function send() {
  if (working) {
    post("stop");
    return;
  }
  if (!account) {
    sign();
    return;
  }
  draft = input.value.trim();
  lastFile = file;
  if (!draft || !active) return;
  const text =
    draft +
    (file
      ? "\n\n--- Attached text file: " + file.name + " ---\n" + file.text
      : "");
  working = true;
  window.StudioSession.relay("user",draft);
  replied = false;
  notice("");
  pendingMessage = append("user", draft + (file ? "\n📎 " + file.name : ""));
  input.value = "";
  file = null;
  resize();
  paint();
  down();
  post("send", { id, text, model: active.id, level, fast });
}
function finish(reason) {
  if (working) window.StudioSession.relay(reason?"error":"status",reason?"The host could not complete this request. Check the host.":"Ready");
  closeReview();
  if (reason && working && !replied && !input.value && !file) {
    pendingMessage?.remove();
    input.value = draft;
    file = lastFile;
    resize();
  }
  working = false;
  pendingMessage = null;
  lastFile = null;
  draft = "";
  notice(reason);
}
const pairRequests = new Map();
let sequence = 0;
function pairTransport(body) {
  return new Promise((resolve,reject) => {
    const seq = ++sequence;
    const timeout = setTimeout(() => {
      pairRequests.delete(seq);
      reject(Error("Device link timed out."));
    },25000);
    pairRequests.set(seq, result => {
      clearTimeout(timeout);
      pairRequests.delete(seq);
      resolve(result);
    });
    post("pair", {seq, body});
  });
}
$("#linkLogin").onclick = $("#device").onclick = () => window.StudioSession.open({
  title: id ? $("#title").textContent : "New chat",
  canHost: !!(account && active && connected && !working),
  transport: pairTransport,
  available: () => !!(connected && account && active && !working && !file && !input.value && !review.open && !dialog.open),
  mark: linked => {
    const control = $("#device");
    control.classList.toggle("linked",linked);
    control.replaceChildren(icon(linked?"unlink":"qr"));
    paint();
  },
  submit: text => {input.value = text; send();},
  snapshot: () => Array.from(log.querySelectorAll("article.user,article.assistant"), el => ({
    role: el.classList.contains("user")?"user":"assistant",
    text: (el.message || "").replace(/\n📎 [^\n]*$/,""),
  })),
});
window.receive = ({ event, data }) => {
  switch (event) {
    case "build":
      build = data;
      $("#appVersion").textContent = "v" + build.version;
      $("#appVersion").hidden = false;
      return;
    case "pair":
      pairRequests.get(data.seq)?.(data.result);
      return;
    case "ready":
      fixture = data.test;
      connected = true;
      offline = false;
      notice("");
      break;
    case "account":
      if (!data) reportAccess(false);
      if (account && !data) {
        window.StudioSession.stop();
        decide(false);
        reset();
      }
      account = data;
      notice("");
      break;
    case "models": {
      models = data;
      let pref = {};
      try {
        pref = JSON.parse(localStorage.getItem("choice")) || {};
      } catch {}
      active =
        models.find((m) => m.id === pref.id) ||
        models.find((m) => m.active) ||
        models[0];
      if (active) {
        level = active.levels.includes(pref.level) ? pref.level : active.level;
        fast = Boolean(pref.fast && active.fast && pref.id === active.id);
      }
      break;
    }
    case "file":
      file = data;
      notice("");
      break;
    case "project":
      if (data.changed) {
        decide(false);
        entries = [];
        reset();
      }
      project = data.name;
      reportAccess(data.full);
      break;
    case "projectAccess":
      reportAccess(data?.full);
      break;
    case "activity":
      activity(data);
      break;
    case "approval":
      requestReview(data);
      break;
    case "approvalClosed":
      if (!data?.id || data.id === pendingReview) closeReview();
      break;
    case "history":
      entries = data;
      break;
    case "chat":
      reset();
      id = data.id;
      data.messages.forEach((m) => append(m.who, m.text));
      down();
      break;
    case "thread":
      id = data;
      break;
    case "assistant":
    case "delta": {
      const m = $("main"),
        follow = m.scrollHeight - m.scrollTop - m.clientHeight < 140;
      let last = log.lastElementChild;
      if (!last || last.dataset.id !== data.id)
        last = append("assistant", "", data.id);
      if (event === "delta") {
        last.message += data.text;
        last.append(document.createTextNode(data.text));
      } else {
        render(last, data.text);
        window.StudioSession.relay("assistant",data.text);
      }
      replied = true;
      if (follow) down();
      break;
    }
    case "note":
      notice(data);
      break;
    case "offline":
      if (account) window.StudioSession.stop();
      reportAccess(false);
      if (dialog.dataset.panel === "Project and permissions") closeSheet();
      connected = false;
      offline = true;
      finish(data);
      break;
    case "done":
    case "error":
      finish(data);
      break;
  }
  paint();
};
input.oninput = () => {
  resize();
  paint();
};
$("#new").onclick = reset;
$("#menu").onclick = history;
$("#account").onclick = sign;
$("#login").onclick = () => {
  notice("Requesting a sign-in code…");
  post("login");
};
$("#apikey").onclick = () => post("key");
$("#workspace").onclick = () => (project ? info() : chooseProject());
$("#access").onclick = info;
$("#model").onclick = tune;
$("#attach").onclick = () => post("pick");
$("#file").onclick = () => {
  file = null;
  paint();
};
$("#send").onclick = send;
document.querySelectorAll("[data-prompt]").forEach(
  (b) =>
    (b.onclick = () => {
      input.value = b.dataset.prompt;
      resize();
      paint();
      input.focus();
    }),
);
applyLanguage();
post("start");
