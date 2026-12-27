// Shared by the desktop renderer and the app's local Android WebView.
(() => {
  "use strict";
  const { t } = window.StudioI18n;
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
    host: "M3 4h18v13H3zM12 17v4M8 21h8M9 10h6m-3-3 3 3-3 3",
    camera: "M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M2 12h20",
    image: "M3 4h18v16H3zM3 17l5-5 4 4 5-6 4 5M8 8h.1",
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
    const title = make("strong", "title");
    const dismiss = button("close", "", () => close());
    dismiss.setAttribute("aria-label", t("Close and disconnect"));
    dismiss.append(icon("close"));
    head.append(title, dismiss);
    const body = make("div", "body");
    const alert = make("div", "error");
    alert.setAttribute("role", "alert");
    const cancel = button("cancel", "Cancel", () => close());
    modal.append(head, body, alert, cancel);
    document.body.append(modal);

    let phase, role, busy = false, fault = "", addresses = [], address = "";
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
      title.textContent = t(heading);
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
    function home() {
      screen("idle", "Link a device");
      note("Connect both devices to the same trusted Wi-Fi. Keep the host open. Only this chat is shared. Your login stays on the host.");
      const row = (key, label, action) => {
        const b = button(key, label, action);
        b.prepend(icon(key));
        b.className = "cslink-choice";
        body.append(b);
      };
      row("host", "Log in on another device", () => run("host"));
      if (!options.canHost) {
        note("Sign in first to host a chat on this device.");
      } else {
        const chat = make("bdi", "chat", options.title || t("New chat"));
        body.append(chat);
        const label = make("label", "network", t("Host address"));
        const select = make("select", "address");
        select.dir = "ltr";
        for (const ip of addresses) select.append(new Option(ip, ip));
        if (!addresses.includes(address)) address = addresses[0] || "";
        select.value = address;
        select.onchange = () => { address = select.value; };
        label.append(select);
        label.hidden = !addresses.length;
        body.append(label);
        if (!address && request) note("No Wi-Fi address found. Check your connection and reopen this dialog.");
      }
      body.append(make("div", "divider", t("Join from this device")));
      row("camera", "Scan QR code", () => run("camera"));
      row("image", "Open QR image", () => run("image"));
      paint();
    }
    function paint() {
      alert.textContent = t(fault);
      for (const b of body.querySelectorAll("button,select"))
        b.disabled = busy || (b.id === "cslink-host" && (!options.canHost || !address));
      if (composer) composer.refresh();
    }
    async function run(kind) {
      if (busy || !current()) return;
      const seq = ++request;
      busy = true;
      fault = "";
      paint();
      try {
        let payload = { action: kind };
        if (kind === "host") payload.address = address;
        if (kind === "allow") payload.pin = pin;
        if (kind === "camera" || kind === "image") {
          const qr = await options.scan(kind);
          if (!qr || !current() || seq !== request) return;
          payload = { action: "join", qr };
        }
        const data = await options.action(payload);
        if (!current() || seq !== request) return;
        // A previous transport stays "closed" until the next host or join request.
        if (kind === "close" || (kind === "status" && data?.phase === "closed")) {
          if (data?.addresses) addresses = data.addresses;
          home();
          return;
        }
        update(data);
      } catch {
        if (!current() || seq !== request) return;
        fault = kind === "camera" || kind === "image"
          ? "Couldn’t read this code. Scan a new code or choose a QR image."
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
      body.append(make("div", "pin", pin), make("div", "timer"));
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
      if (next === "closed") return disconnected(data.error);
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
        note("Keep both devices on the same trusted Wi-Fi.");
      } else if (next === "confirm" || next === "waiting") {
        if (!/^\d{6}$/.test(data.pin)) return disconnected("The confirmation code is unavailable.");
        if (pin !== data.pin || phase !== next || role !== data.role) {
          role = data.role;
          compare(next, data.pin);
        }
        countdown(data.seconds);
      }
      if (data.error) fault = data.error;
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
