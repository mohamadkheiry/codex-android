// Shared by the desktop renderer and the app's local Android WebView.
(() => {
  "use strict";
  const { t } = window.StudioI18n;
  const internetFailure = "Couldn’t link the devices. Check your Internet connection and try again.";
  let active;
  const make = (tag, id, text) => {
    const el = document.createElement(tag);
    if (id) el.id = "cslink-" + id;
    if (text) el.textContent = text;
    return el;
  };
  const button = (id, label, action) => {
    const b = make("button", id, t(label));
    b.type = "button";
    b.onclick = action;
    return b;
  };
  const glyphs = {
    idle: "M12 16H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2M6 20h6m-2-4v4M16.5 10h4a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5v-8a1.5 1.5 0 0 1 1.5-1.5M18.5 18.5h.01",
    showing: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM21 14v3M14 21h3m4 0h.01",
    confirm: "M12 2c2.4 2 5.3 3.2 8.5 3.8v5.6q0 6.7-8.5 10.6-8.5-3.9-8.5-10.6V5.8C6.7 5.2 9.6 4 12 2ZM8.5 11.6l2.4 2.4 4.8-4.8",
    linked: "M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.8 1.8M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.8-1.8",
    closed: "M13 6l2.1-2.1a4 4 0 0 1 5.7 5.7l-2.1 2.1M11 18l-2.1 2.1a4 4 0 0 1-5.7-5.7l2.1-2.1M3 3l18 18",
    connecting: "M21 12a9 9 0 1 1-9-9",
    local: "M2 8a15 15 0 0 1 20 0M5 11.5a10.5 10.5 0 0 1 14 0M8.25 15a5.65 5.65 0 0 1 7.5 0M12 19h.01",
    internet: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c5.5 5.2 5.5 14.8 0 20-5.5-5.2-5.5-14.8 0-20Z",
    camera: "M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3M2 12h20",
    image: "M5 3.5h14A2.5 2.5 0 0 1 21.5 6v12a2.5 2.5 0 0 1-2.5 2.5H5A2.5 2.5 0 0 1 2.5 18V6A2.5 2.5 0 0 1 5 3.5ZM4 19l5-5 3 3 5-6 4.5 5M10 9a1.8 1.8 0 1 1-3.6 0A1.8 1.8 0 0 1 10 9Z",
    chat: "M21 11.5c0 4.6-4 8.4-9 8.4q-2.1 0-4-.8L3 21l1.4-4.9A8 8 0 0 1 3 11.5c0-4.6 4-8.4 9-8.4s9 3.8 9 8.4ZM8 10h8m-8 4h4",
    close: "M6 6l12 12M18 6 6 18",
    send: "M12 20V4m-7 7 7-7 7 7",
  };
  function icon(name) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    const path = document.createElementNS(ns, "path");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    path.setAttribute("d", glyphs[name]);
    svg.append(path);
    return svg;
  }
  function open(options) {
    active?.close();
    const modal = make("dialog", "dialog");
    modal.setAttribute("aria-labelledby", "cslink-title");
    const head = make("div", "head");
    const emblem = make("div", "emblem");
    const title = make("strong", "title");
    const dismiss = button("close", "", () => close());
    dismiss.append(icon("close"));
    head.append(emblem, title, dismiss);
    const body = make("div", "body");
    const alert = make("div", "error");
    alert.setAttribute("role", "alert");
    const cancel = button("cancel", "Cancel", () => close());
    modal.append(head, body, alert, cancel);
    document.body.append(modal);

    let phase, role, busy = false, fault = "", addresses = [], address = "";
    let supportsInternet = false, internet = false, transport;
    let request = 0, clock, deadline, code, pin, composer;
    const session = { close, update, receive };
    active = session;
    const current = () => active === session;
    function close(notify = true) {
      if (!current()) return;
      active = null;
      clearInterval(clock);
      modal.close();
      modal.remove();
      options.stopScan?.();
      if (notify) options.onClose();
    }
    modal.addEventListener("cancel", (e) => {
      e.preventDefault();
      close();
    });
    modal.addEventListener("close", () => close());
    modal.addEventListener("click", (e) => {
      if (e.target !== modal) return;
      const r = modal.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        close();
    });
    function screen(next, heading) {
      clearInterval(clock);
      deadline = 0;
      pin = code = composer = null;
      phase = modal.dataset.phase = next;
      fault = alert.textContent = "";
      emblem.replaceChildren(icon(next === "waiting" ? "confirm" : next));
      title.textContent = t(heading);
      dismiss.setAttribute("aria-label", t(next === "linked" ? "Close and disconnect" : "Close"));
      cancel.hidden = next === "linked";
      cancel.textContent = t(next === "closed" ? "Close" : "Cancel");
      body.replaceChildren();
      body.scrollTop = 0;
    }
    function note(text) {
      body.append(make("p", null, t(text)));
    }
    function disclosure() {
      note("Once you confirm, the other device can see up to the last 12 visible messages in this chat. You approve each new prompt here.");
    }
    function connectionPicker(onChange) {
      const group = make("div", "connection");
      group.setAttribute("role", "radiogroup");
      group.setAttribute("aria-label", t("Host connection"));
      for (const [mode, label] of [["local", "Local network"], ["internet", "Internet"]]) {
        const choice = make("label");
        const radio = make("input", mode);
        radio.type = "radio";
        radio.name = "cslink-connection";
        radio.value = mode;
        radio.checked = mode === (internet ? "internet" : "local");
        radio.setAttribute("aria-describedby", "cslink-guide");
        radio.onchange = () => {
          internet = mode === "internet";
          fault = "";
          onChange();
          paint();
        };
        const caption = make("span", null, t(label));
        caption.prepend(icon(mode));
        choice.append(radio, caption);
        group.append(choice);
      }
      return group;
    }
    function home() {
      screen("idle", "Link a device");
      const guide = make("p", "guide");
      const network = make("label", "network", t("Host address"));
      const missing = make("p", null, t(supportsInternet
        ? "No local address found. Choose Internet or reconnect to Wi-Fi."
        : "No Wi-Fi address found. Check your connection and reopen this dialog."));
      function describeConnection() {
        network.hidden = internet || !addresses.length;
        missing.hidden = internet || !!address || !request;
        guide.textContent = t(internet
          ? "For different networks, keep the host online to approve each prompt. The relay sees IP addresses and connection times. Messages stay encrypted."
          : "Connect both devices to the same trusted Wi-Fi. Keep the host open. Only this chat is shared. Your login stays on the host.");
      }
      const row = (key, label, action) => {
        const b = button(key, label, action);
        b.prepend(icon(key === "host" ? "showing" : key));
        b.className = "cslink-choice";
        body.append(b);
      };
      if (options.canHost) {
        if (supportsInternet) body.append(connectionPicker(describeConnection));
        const chat = make("div", "chat");
        chat.append(icon("chat"), make("bdi", null, options.title || t("New chat")));
        const select = make("select", "address");
        select.dir = "ltr";
        for (const ip of addresses) select.append(new Option(ip, ip));
        if (!addresses.includes(address)) address = addresses[0] || "";
        select.value = address;
        select.onchange = () => { address = select.value; };
        network.append(select);
        describeConnection();
        body.append(guide, chat, network);
      } else {
        note(supportsInternet
          ? "Scan a code from the host. Keep it online to approve each prompt. For Internet links, the relay sees IP addresses and connection times. Messages stay encrypted."
          : "Keep both devices on the same trusted Wi-Fi.");
      }
      row("host", "Log in on another device", () => run("host"));
      if (!options.canHost) note("Sign in first to host a chat on this device.");
      else body.append(missing);
      body.append(make("div", "divider", t("Join from this device")));
      row("camera", "Scan QR code", () => run("camera"));
      row("image", "Open QR image", () => run("image"));
      paint();
    }
    function paint() {
      alert.textContent = t(fault);
      body.setAttribute("aria-busy", String(busy));
      const hostReady = options.canHost && (internet ? supportsInternet : !!address);
      for (const b of body.querySelectorAll("button,select,input"))
        b.disabled = busy || (b.id === "cslink-host" && !hostReady);
      if (composer) composer.refresh();
    }
    async function run(kind) {
      if (busy || !current()) return;
      const seq = ++request;
      busy = true;
      fault = "";
      let scanning = kind === "camera" || kind === "image";
      paint();
      try {
        let payload = { action: kind };
        if (kind === "host") {
          transport = internet ? "internet" : "local";
          if (internet) payload.internet = true;
          else payload.address = address;
        }
        if (kind === "allow") payload.pin = pin;
        if (scanning) {
          const qr = await options.scan(kind);
          if (!qr || !current() || seq !== request) return;
          scanning = false;
          transport = qr.startsWith("cs2|") ? "internet" : "local";
          if (transport === "internet" && !supportsInternet) {
            fault = "Internet links are unavailable in this version. Use a local code.";
            return;
          }
          payload = { action: "join", qr };
        }
        const data = await options.action(payload);
        if (!current() || seq !== request) return;
        if (kind === "status") supportsInternet = data?.internet === true;
        // A previous transport stays "closed" until the next host or join request.
        if (kind === "close" || (kind === "status" && data?.phase === "closed")) {
          if (data?.addresses) addresses = data.addresses;
          internet = false;
          transport = undefined;
          home();
          return;
        }
        update(data);
      } catch {
        if (!current() || seq !== request) return;
        fault = scanning
          ? "Couldn’t read this code. Scan a new code or choose a QR image."
          : transport === "internet"
            ? internetFailure
            : "Couldn’t link the devices. Check Wi-Fi and try again.";
      } finally {
        if (current() && seq === request) {
          busy = false;
          paint();
        }
      }
    }
    function disconnected(reason) {
      if (phase === "closed") return;
      request++;
      busy = false;
      screen("closed", "Link closed");
      note(reason || "The devices are no longer connected.");
      body.append(button("again", "Link again", () => run("close")));
    }
    function countdown(seconds) {
      const ms = (Number.isFinite(seconds) ? Math.min(seconds, 120) : 120) * 1000;
      const until = Date.now() + ms;
      deadline = deadline ? Math.min(deadline, until) : until;
      const tick = () => {
        const left = Math.ceil((deadline - Date.now()) / 1000);
        if (left <= 0) return disconnected("This code expired. Create a new code to try again.");
        const timer = body.querySelector("#cslink-timer");
        const time = Math.floor(left / 60) + "∶" + String(left % 60).padStart(2, "0");
        timer.textContent = t("Expires in {time}", { time });
        timer.dataset.urgent = String(left <= 15);
      };
      clearInterval(clock);
      clock = setInterval(tick, 1000);
      tick();
    }
    function showCode(qr) {
      screen("showing", "Scan on the other device");
      code = qr;
      const wrap = make("div", "code");
      const image = make("img", "qr");
      image.alt = t("Device link QR code");
      wrap.append(image);
      body.append(wrap, make("div", "timer"));
      disclosure();
      const failed = () => {
        if (current() && code === qr) disconnected("Couldn’t display the code. Try linking again.");
      };
      image.onerror = failed;
      Promise.resolve().then(() => options.makeQR(qr)).then((url) => {
        if (!current() || code !== qr) return;
        if (!url?.startsWith("data:image/")) return failed();
        image.src = url;
      }).catch(failed);
    }
    function compare(next, value) {
      const host = next === "confirm" && role === "host";
      screen(next, "Compare the codes");
      pin = value;
      note("Check that the same six digits appear on both devices.");
      const digits = make("div", "pin");
      for (const digit of pin) digits.append(make("span", null, digit));
      body.append(digits, make("div", "timer"));
      if (host) {
        disclosure();
        body.append(button("allow", "Codes match · Allow", () => run("allow")));
      } else {
        note("Waiting for the host to confirm the code.");
      }
    }
    function liveChat() {
      screen("linked", "Linked chat");
      const log = make("div", "log");
      log.setAttribute("role", "log");
      log.setAttribute("aria-label", t("Shared conversation"));
      const hint = make("div", "hint", t("The host approves each prompt."));
      hint.setAttribute("role", "status");
      const input = make("textarea", "input");
      input.rows = 1;
      input.enterKeyHint = "enter";
      input.dir = "auto";
      input.placeholder = t("Suggest a prompt");
      input.setAttribute("aria-label", input.placeholder);
      const send = button("send", "", submit);
      send.setAttribute("aria-label", t("Send for approval"));
      send.append(icon("send"));
      const row = make("div", "composer");
      row.append(input, send);
      body.append(log, hint, row);
      let waiting = false, turn = 0;
      function refresh() {
        send.disabled = waiting || !input.value.trim();
        input.readOnly = waiting;
        hint.dataset.pending = String(waiting);
      }
      input.oninput = refresh;
      input.onkeydown = (e) => {
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing && matchMedia("(pointer:fine)").matches) {
          e.preventDefault();
          submit();
        }
      };
      async function submit() {
        const text = input.value.trim();
        if (!text || waiting) return;
        const id = ++turn;
        waiting = true;
        input.value = "";
        hint.dataset.role = "status";
        hint.textContent = t("Waiting for host approval…");
        refresh();
        try {
          await options.sendPrompt(text);
        } catch {
          if (!current() || !waiting || id !== turn || phase !== "linked") return;
          input.value = text;
          message({ role: "error", text: "Prompt not sent. Check the connection and try again." });
        }
      }
      function message({ role, text }) {
        if (!["user", "assistant", "status", "error"].includes(role)) return;
        if (role === "status" || role === "error") {
          waiting = false;
          hint.dataset.role = role;
          hint.textContent = t(text || "The host approves each prompt.");
          refresh();
          return;
        }
        if (waiting && role === "user") hint.textContent = t("Waiting for Codex…");
        const follow = log.scrollHeight - log.clientHeight - log.scrollTop < 80;
        const entry = make("div", null, text);
        entry.dir = "auto";
        entry.dataset.role = role;
        log.append(entry);
        if (follow || role === "user") log.scrollTop = log.scrollHeight;
      }
      composer = { refresh, message };
      refresh();
    }
    function receive(message) {
      composer?.message(message);
    }
    function update(data) {
      if (!current() || !data || phase === "closed") return;
      const { phase: next, qr } = data;
      if (phase === "linked" && next !== "linked" && next !== "closed") return;
      if (pin && (next === "showing" || next === "connecting")) return;
      if (data.addresses) addresses = data.addresses;
      if (data.transport) transport = data.transport === "relay" ? "internet" : data.transport;
      const error = data.error === "relay" ? internetFailure : data.error;
      if (next === "closed") return disconnected(error);
      if (next === "linked" && data.role === "host") return close(false);
      if (next === "linked" && data.role === "guest" && !composer) {
        liveChat();
      } else if (next === "idle" && phase === "idle") {
        home();
      } else if (next === "showing" && qr) {
        if (code !== qr) showCode(qr);
        countdown(data.seconds);
      } else if (next === "connecting" && phase !== next) {
        if (phase !== "idle") return;
        screen(next, "Connecting…");
        note(transport === "internet" ? "Keep both devices online." : "Keep both devices on the same trusted Wi-Fi.");
      } else if (next === "confirm" || next === "waiting") {
        if (!/^\d{6}$/.test(data.pin)) return disconnected("The confirmation code is unavailable.");
        if (pin !== data.pin || phase !== next || role !== data.role) {
          role = data.role;
          compare(next, data.pin);
        }
        countdown(data.seconds);
      }
      if (error) fault = error;
      paint();
    }
    home();
    modal.showModal();
    return run("status");
  }
  window.StudioLinkUI = {
    open,
    update: (status) => active?.update(status),
    receive: (message) => active?.receive(message),
    close: () => active?.close(),
  };
})();
