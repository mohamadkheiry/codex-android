// Shared by the Android WebView and Windows renderer. Peers have no RPC access.
(() => {
  const { t } = window.StudioI18n;
  const ui = () => window.StudioLinkUI;
  const make = (tag, text, cls) => {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };
  const button = (text, fn, cls) => {
    const b = make("button", t(text), cls);
    b.type = "button";
    b.onclick = fn;
    return b;
  };
  let abortScan, requestDialog, current;
  function scan(source) {
    abortScan?.();
    return new Promise((resolve, reject) => {
      let stream, timer, ended = false;
      const dialog = make("dialog", "", "studio-pair-modal");
      const video = make("video");
      video.muted = video.playsInline = true;
      const title = make("h2", t(source === "camera" ? "Scan QR code" : "Choose a QR image"));
      title.id = "studio-scan-title";
      dialog.setAttribute("aria-labelledby", title.id);
      const hint = make("p", t("Only scan a code you just created in Codex Studio on a device you control."));
      const surface = make("canvas");
      const ctx = surface.getContext("2d", {willReadFrequently:true});
      const picker = make("input");
      picker.type = "file";
      picker.accept = "image/*";
      picker.hidden = true;
      function stop(value, error) {
        if (ended) return;
        ended = true;
        clearTimeout(timer);
        stream?.getTracks().forEach(t => t.stop());
        video.srcObject = null;
        dialog.close();
        dialog.remove();
        document.removeEventListener("visibilitychange", hide);
        abortScan = null;
        if (error) reject(Error(error));
        else resolve(value);
      }
      const hide = () => { if (document.hidden && source === "camera") stop(); };
      document.addEventListener("visibilitychange", hide);
      abortScan = () => stop();
      dialog.oncancel = e => { e.preventDefault(); stop(); };
      dialog.append(title, hint, picker);
      document.body.append(dialog);
      dialog.showModal();
      function read(img,w,h) {
        if (!w || !h || ended) return false;
        const scale = Math.min(1, (source === "camera" ? 850 : 1800) / Math.max(w,h));
        surface.width = Math.max(1, Math.floor(w * scale));
        surface.height = Math.max(1, Math.floor(h * scale));
        ctx.drawImage(img, 0, 0, surface.width, surface.height);
        const code = window.StudioCodes.read(ctx.getImageData(0,0,surface.width,surface.height));
        if (!code) return false;
        const local = /^cs1\|[\d.]{7,15}\|[1-9]\d{3,4}\|[a-f0-9]{64}\|[a-f0-9]{32}$/.test(code);
        const internet = /^cs2\|[a-f0-9]{32}\|[a-f0-9]{64}\|[a-f0-9]{32}$/.test(code);
        if (!local && !internet)
          stop(null, "Not a Studio pairing code. Create a fresh QR in Codex Studio.");
        else stop(code);
        return true;
      }
      if (source === "camera") {
        const viewfinder = make("div", "", "pair-viewfinder");
        viewfinder.append(video);
        dialog.append(viewfinder);
        (async () => {
          try {
            stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}},audio:false});
            if (ended) return stream.getTracks().forEach(t => t.stop());
            video.srcObject = stream;
            await video.play();
            const check = () => {
              if (ended) return;
              try {
                if (!read(video, video.videoWidth, video.videoHeight))
                  timer = setTimeout(check, 220);
              } catch { stop(null, "Unable to scan. Choose a QR image instead."); }
            };
            check();
          } catch { stop(null, "Camera unavailable. Allow camera access or choose a QR image."); }
        })();
      } else {
        picker.oncancel = () => stop();
        picker.onchange = async () => {
          const file = picker.files[0];
          if (!file || file.size > 12000000) return stop(null, "Choose an image smaller than 12 MB.");
          let image;
          try {
            image = await createImageBitmap(file);
            if (!read(image, image.width, image.height)) stop(null, "No QR found. Choose a clear, uncropped image.");
          } catch { stop(null, "Choose a valid QR image."); }
          finally { image?.close(); }
        };
        dialog.append(button("Select image", () => picker.click(), "pair-primary"));
        picker.click();
      }
      dialog.append(button("Cancel", () => stop()));
    });
  }

  function consent(text) {
    return new Promise(resolve => {
      const dialog = make("dialog", "", "studio-pair-modal");
      dialog.id = "studio-peer-request";
      const title = make("h2", t("Message from linked device"));
      title.id = "studio-consent-title";
      dialog.setAttribute("aria-labelledby", title.id);
      const prompt = make("pre", text);
      prompt.dir = "auto";
      const row = make("div", "", "pair-decisions");
      function finish(ok) {
        if (requestDialog !== dialog) return;
        requestDialog = null;
        dialog.close();
        dialog.remove();
        resolve(ok);
      }
      row.append(button("Decline", () => finish(false)), button("Send message", () => finish(true), "pair-primary"));
      dialog.append(title, prompt,
        make("p", t("Send this prompt to the current chat? It uses your account, model and current project permissions.")), row);
      requestDialog = dialog;
      document.body.append(dialog);
      dialog.oncancel = e => {e.preventDefault(); finish(false);};
      dialog.showModal();
    });
  }
  function stop() {
    const link = current;
    if (!link) return;
    current = null;
    clearTimeout(link.timer);
    abortScan?.();
    requestDialog?.oncancel({preventDefault(){}});
    ui()?.close();
    link.adapter.mark(false);
    link.adapter.transport({action:"close"}).catch(() => {});
  }
  function safeText(text) {
    return String(text).replace(/--- Attached text file:[\s\S]*$/,"[Attachment omitted]")
      .replace(/(?:Bearer\s+|sk-)[A-Za-z0-9_.~-]{10,}/gi,"[redacted]");
  }
  function open(adapter) {
    if (current) { stop(); return; }
    const link = {adapter, linked:false, polling:false, pending:false, timer:null};
    current = link;
    const raw = adapter.transport;
    async function send(object) {
      if (current !== link || !link.linked) throw Error("The link is no longer active.");
      const state = await raw({action:"send",text:JSON.stringify(object)});
      if (state.phase !== "linked") throw Error("Device disconnected.");
    }
    function sendLine(role,text) {
      return send({role,text:safeText(text).slice(0,21000)});
    }
    async function incoming(text) {
      if (current !== link || !link.linked) return;
      let m;
      try { m = JSON.parse(text); } catch { return; }
      if (!m || typeof m.text !== "string" || m.text.length > 30000) return;
      if (link.role === "guest") {
        if (["assistant","user","status","error"].includes(m.role)) ui().receive(m);
        return;
      }
      if (m.role !== "prompt" || !m.text.trim() || m.text.length > 12000 || link.pending) return;
      if (!adapter.available()) return sendLine("error","The host is busy or has a draft. Try again later.");
      link.pending = true;
      try {
        const accepted = await consent(m.text);
        if (current !== link || !link.linked) return;
        if (!accepted || !adapter.available()) return await sendLine("error", "The host declined this message.");
        // Check for revocation before forwarding the reviewed prompt.
        const state = await raw({action:"status"});
        if (state.phase !== "linked" || current !== link || !adapter.available()) return;
        await adapter.submit(m.text);
      } catch {
        if (current === link && link.linked) await sendLine("error","The host could not send this message.");
      } finally { link.pending = false; }
    }
    function failed() {
      if (current !== link) return;
      if (link.role === "host" && link.linked) return stop();
      link.linked = false;
      link.polling = false;
      ui().update({phase:"closed",error:"Device link ended. Pair again to reconnect."});
    }
    async function observe(state) {
      if (current !== link) return;
      if (state.phase === "closed" || state.phase === "idle") {
        if (link.role === "host" && link.linked) return stop();
        link.polling = link.linked = false;
      }
      if (state.phase === "linked" && !link.linked) {
        link.role = state.role;
        link.linked = true;
        if (state.role === "host") {
          adapter.mark(true);
          const thread = adapter.snapshot().filter(m => ["user","assistant"].includes(m.role)).slice(-12);
          for (const msg of thread)
            await sendLine(msg.role, String(msg.text || "").slice(0,2400));
        }
      }
      if (current !== link) return;
      ui().update(state);
      for (const packet of state.incoming || []) incoming(packet).catch(failed);
    }
    async function poll() {
      if (!link.polling || current !== link) return;
      try { await observe(await raw({action:"status"})); }
      catch { failed(); }
      if (link.polling && current === link)
        link.timer = setTimeout(poll, link.linked ? 630 : 460);
    }
    async function action(b) {
      if (current !== link) throw Error("Closed");
      if (b.action === "host" && !adapter.canHost) throw Error("Sign in first.");
      if (b.action === "close") {
        clearTimeout(link.timer);
        link.polling = link.linked = false;
      }
      const state = await raw(b);
      if (current !== link) throw Error("Closed");
      if (["host","join"].includes(b.action) && !link.polling && state.phase !== "closed") {
        link.polling = true;
        link.timer = setTimeout(poll,260);
      }
      if (b.action === "allow" && state.phase === "linked") await observe(state);
      return state;
    }
    link.sendLine = sendLine;
    ui().open({
      canHost:adapter.canHost,title:adapter.title,action,scan,stopScan:()=>abortScan?.(),
      makeQR:code=>window.StudioCodes.draw(code),onClose:stop,
      sendPrompt:async text=>{
        if (!text.trim() || text.length>12000) throw Error("Use 1 to 12,000 characters.");
        await send({role:"prompt",text});
      }
    });
  }
  function relay(role,text) {
    const link = current;
    if (!link?.linked || link.role !== "host") return;
    link.sendLine(role,text).catch(() => { if (current === link) stop(); });
  }
  function back() {
    if (abortScan) {abortScan();return true;}
    if (requestDialog) {requestDialog.oncancel({preventDefault(){}});return true;}
    if (document.querySelector("#cslink-dialog[open]")) {stop();return true;}
    return false;
  }
  window.addEventListener("pagehide", stop);
  window.StudioSession = {open,stop,relay,back,active:()=>!!current};
})();
