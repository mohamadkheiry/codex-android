"use strict";
const $ = (s) => document.querySelector(s);
const create = (name, cls, value) => {
  const n = document.createElement(name);
  if (cls) n.className = cls;
  if (value != null) n.textContent = value;
  return n;
};
const paths = {
  panel: "M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2M9 4v16",
  new: "M13 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-8M10 14l1-4 8-8 3 3-8 8z",
  plus: "M12 4v16M4 12h16",
  up: "M12 21V4m-7 7 7-7 7 7",
  close: "M6 6l12 12M6 18 18 6",
  down: "M6 9l6 6 6-6",
  stop: "M6 6h12v12H6z",
  shield: "M12 2c3 2 5 3 9 4v5c0 5-4 9-9 11-5-2-9-6-9-11V6c4-1 6-2 9-4z",
  phone: "M8 2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2V4q0-2 2-2M11 18h2",
  code: "m7 6-6 6 6 6m10-12 6 6-6 6M14 4l-4 16",
  file: "M14 2H5v20h14V7l-5-5v5h5M9 12h6m-6 4h4",
  bug: "M7 10a5 5 0 0 1 10 0v5a5 5 0 0 1-10 0zM9 5 6 2m9 3 3-3M7 10 3 7m14 3 4-3M7 14H2m15 0h5M7 17l-4 3m14-3 4 3",
  zap: "M14 2 4 14h7l-1 8 10-12h-7z",
  reset: "M4 4v6h6M4 10a8 8 0 1 1 1 7",
  check: "M4 12l5 5L20 6",
  history: "M4 4v6h6M4 10a8 8 0 1 1 1 7M12 7v5l3 2",
  save: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
};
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
  content = $("#content"),
  input = $("#input"),
  log = $("#log");
let connected = false,
  account = "",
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
function notice(message) {
  $("#notice span").textContent = message;
  $("#notice").hidden = !message;
}
$("#notice button").onclick = () => notice("");
function sheet(title) {
  content.replaceChildren();
  $(".sheet-header strong").textContent = title;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
const closeSheet = () => dialog.close();
$(".sheet-header button").onclick = closeSheet;
dialog.addEventListener("click", (e) => {
  if (e.target === dialog && e.clientY < dialog.getBoundingClientRect().top)
    closeSheet();
});
window.backAction = () => {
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
  content.append(create("p", "", text));
}
function sign() {
  sheet(account ? "Account" : "Sign in to Codex");
  if (!connected) {
    help(
      "Codex is starting on this device. If it cannot start, close this app and reopen it.",
    );
    return;
  }
  if (account) {
    help(
      "Connected with " +
        account +
        ". Conversations are stored on this device.",
    );
    if (!fixture)
      item("Sign out", () => {
        post("logout");
        closeSheet();
      });
  } else {
    help(
      "Use your ChatGPT account to start a conversation. A code will appear here. Enter it only in the official browser sign-in page.",
    );
    item(
      "Continue with ChatGPT",
      () => {
        closeSheet();
        notice("Requesting a sign-in code…");
        post("login");
      },
      null,
      "primary",
    );
    item("Use an API key", () => {
      closeSheet();
      post("key");
    });
  }
  help(
    "Independent Android client · 0.1.0\nCodex CLI 0.180.0 runs on this device. Model requests require internet.",
  );
}
function info() {
  sheet("On this device");
  help(
    "The CLI runs on this phone. Model requests use your signed-in account. Local chats stay in the app’s private storage.",
  );
  help(
    "Attach a UTF-8 source file up to 120 KB using +. It is sent with your next message. Use Save on a code block to choose an output file. Studio can't run shell commands or change other files on your phone.",
  );
  item(
    "Attach a text file",
    () => {
      closeSheet();
      post("pick");
    },
    "plus",
  );
}
function history() {
  if (working) return;
  sheet("Chats on this device");
  item("New chat", reset, "new");
  if (!entries.length) help("Your recent conversations will appear here.");
  entries.forEach((t) =>
    item(
      t.title || "New chat",
      () => {
        closeSheet();
        post("open", { id: t.id });
      },
      "history",
      t.id === id ? "active" : "",
    ),
  );
}
function resize() {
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
    "#account",
    "#workspace",
    "#composer",
  ])
    $(selector).hidden = signedOut;
  $("#login").disabled = $("#apikey").disabled = !connected;
  $("#send").disabled =
    !working && (!connected || !input.value.trim() || !active);
  $("#send").replaceChildren(icon(working ? "stop" : "up"));
  $("#send").setAttribute("aria-label", working ? "Stop" : "Send");
  $("#file").hidden = !file;
  $("#file").textContent = file ? file.name + "   ×" : "";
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
  $("#account").textContent = connected ? account || "Sign in" : "Starting…";
  $("#state").textContent = connected
    ? fixture
      ? "Local test provider"
      : signedOut
        ? "Independent client · Android"
        : "Codex · On device"
    : "Starting Codex…";
  $("#status").classList.toggle("connected", connected);
  $("#model span").textContent = active
    ? modelName(active) + (fast ? " ⚡" : "")
    : "Codex";
  $("#model").disabled = !active || working;
  $("#new").disabled = $("#menu").disabled = $("#account").disabled = working;
  $("#title").textContent = id
    ? entries.find((x) => x.id === id)?.title || "Conversation"
    : "Codex Studio";
}
function reset() {
  if (working) return;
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
  x === "xhigh"
    ? "Extra High"
    : x
      ? x[0].toUpperCase() + x.slice(1)
      : "Default";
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
  speed.setAttribute("aria-label", "Fast mode");
  speed.setAttribute("aria-pressed", String(fast));
  const reset = button(
    "",
    () => choose(models.find((m) => m.active) || models[0]),
    "reset",
  );
  reset.setAttribute("aria-label", "Reset to defaults");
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
    item("Return to slider", () => {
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
    range.setAttribute("aria-label", "Reasoning effort");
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
        ? "Standard speed"
        : fast
          ? "Fast mode · increased usage"
          : "Standard speed · tap the bolt for Fast",
    ),
  );
  if (extra.length) {
    content.append(create("h3", "", "Additional modes"));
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
  content.append(create("h3", "", "Models"));
  models.forEach((m) =>
    item(
      modelName(m),
      () => choose(m),
      active === m ? "check" : null,
      active === m ? "active" : "",
    ),
  );
}
function append(who, text, ref) {
  const el = create("article", who);
  el.dir = "auto";
  el.dataset.id = ref || "";
  el.textContent = text;
  log.append(el);
  if (who === "assistant") render(el, text);
  return el;
}
function render(el, text) {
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
    tools.append(
      button(
        "Save " + ext,
        () => post("export", { filename: "snippet." + ext, text: match[2] }),
        "save",
      ),
    );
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
window.receive = ({ event, data }) => {
  switch (event) {
    case "ready":
      fixture = data.test;
      connected = true;
      notice("");
      break;
    case "account":
      if (account && !data) reset();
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
      if (event === "delta") last.append(document.createTextNode(data.text));
      else render(last, data.text);
      replied = true;
      if (follow) down();
      break;
    }
    case "note":
      notice(data);
      break;
    case "offline":
      connected = false;
      finish(data);
      break;
    case "done":
    case "error":
      finish(data);
      break;
  }
  paint();
  if (event === "offline") {
    $("#state").textContent = "Disconnected";
    $("#account").textContent = "Offline";
  }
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
$("#workspace").onclick = $("#access").onclick = info;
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
paint();
post("start");
