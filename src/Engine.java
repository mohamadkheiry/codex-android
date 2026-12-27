package dev.codexstudio.android;

import android.os.Build;
import android.net.Uri;
import android.content.Intent;
import android.content.SharedPreferences;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;

final class Engine implements Closeable {
  private final Studio ui;
  private final File home, plain;
  private File project;
  private volatile ProjectTree tree;
  // Worker-owned, never persisted or taken from a model, chat or pairing request.
  private ProjectTree fullAccess;
  private long accessRevision;
  private final SharedPreferences preferences;
  private final ProjectTools tools;
  private final ExecutorService toolWorker = Executors.newSingleThreadExecutor();
  private static final int ACCESS = Intent.FLAG_GRANT_READ_URI_PERMISSION
      | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
  private final boolean fixture;
  private final Map<Integer, CompletableFuture<JSONObject>> requests = new ConcurrentHashMap<>();
  private final Set<String> known = ConcurrentHashMap.newKeySet();
  private final Set<String> loaded = ConcurrentHashMap.newKeySet();
  private final ExecutorService worker = Executors.newSingleThreadExecutor();
  private final Map<String, JSONObject> models = new HashMap<>();
  private java.lang.Process process;
  private BufferedWriter writer;
  private volatile String selected = "", turn = "", login = "";
  private volatile boolean closed, busy, ready, connected, stopping;
  private int seq;
  Engine(Studio ui) {
    this.ui = ui;
    home = new File(ui.getFilesDir(), "codex");
    plain = project = new File(ui.getFilesDir(), "workspace");
    preferences = ui.getSharedPreferences("project", 0);
    tools = new ProjectTools(ui);
    fixture = ui.getPackageName().endsWith(".fixture");
  }

  boolean canSwitch() {
    return !busy && !closed && ready && connected;
  }
  private void resetAccess() {
    accessRevision++;
    fullAccess = null;
    tools.requireReview();
  }
  private void reportAccess() {
    ui.emit("projectAccess", obj("full", tree != null && fullAccess == tree));
  }
  void pairingStarted() {
    queue(() -> {
      resetAccess();
      reportAccess();
    });
  }
  private void requestAccess(boolean full) {
    final ProjectTree folder = tree;
    if (!full || folder == null || ui.isPairing()) {
      resetAccess();
      reportAccess();
      return;
    }
    if (!canSwitch() || fullAccess == folder) {
      reportAccess();
      return;
    }
    final long request = ++accessRevision;
    ui.confirmProjectAccess(folder.name, allowed -> queue(() -> {
      // The picker, sign-out or a new connection can invalidate an open dialog.
      if (request != accessRevision) return;
      accessRevision++;
      if (allowed && tree == folder && canSwitch() && !ui.isPairing())
        fullAccess = folder;
      reportAccess();
    }));
  }
  private void release(Uri uri) {
    try {
      ui.getContentResolver().releasePersistableUriPermission(uri, ACCESS);
    } catch (SecurityException ignored) {
    }
  }
  private void switchTo(ProjectTree next) throws IOException {
    File dir = plain;
    if (next != null) {
      String scope = UUID.nameUUIDFromBytes(next.uri.toString().getBytes(StandardCharsets.UTF_8)).toString();
      dir = new File(ui.getFilesDir(), "projects/" + scope);
      if (!dir.isDirectory() && !dir.mkdirs())
        throw new IOException("Cannot open a private chat directory for this project.");
    }
    ProjectTree previous = tree;
    boolean changed = !dir.equals(project);
    resetAccess();
    project = dir;
    tree = next;
    if (changed) {
      selected = "";
      known.clear();
      loaded.clear();
      if (previous != null) release(previous.uri);
    }
    ui.emit("project", obj("name", next == null ? "" : next.name, "changed", changed, "full", false));
  }
  void selectTree(Uri uri, int flags) {
    queue(() -> {
      if (!canSwitch()) return;
      if ((flags & ACCESS) != ACCESS || !android.provider.DocumentsContract.isTreeUri(uri))
        throw new IOException("Choose a folder with read and write access.");
      ProjectTree next = new ProjectTree(ui.getContentResolver(), uri);
      boolean persisted = false;
      try {
        ui.getContentResolver().takePersistableUriPermission(uri, ACCESS);
        persisted = true;
      } catch (SecurityException ignored) {
      }
      try {
        switchTo(next);
      } catch (IOException e) {
        if (persisted && (tree == null || !tree.uri.equals(uri))) release(uri);
        throw e;
      }
      preferences.edit().putString("tree", persisted ? uri.toString() : null).apply();
      if (!persisted) ui.emit("note", "This provider grants temporary access. Select the folder again after restart.");
      history();
    });
  }
  private void disconnect() throws IOException {
    preferences.edit().remove("tree").apply();
    switchTo(null);
  }

  static JSONObject obj(Object... pairs) {
    JSONObject out = new JSONObject();
    try {
      for (int i = 0; i < pairs.length; i += 2) out.put((String) pairs[i], pairs[i + 1]);
    } catch (JSONException e) {
      throw new IllegalArgumentException(e);
    }
    return out;
  }
  static String clean(String s) {
    return s.replaceAll("(?i)(bearer\\s+|sk-)[a-zA-Z0-9._~-]+", "[redacted]")
        .replaceAll("https?://[^\\s]+", "[service]")
        .replaceAll("/data/[^\\s]+", "[local file]");
  }
  private void start() throws Exception {
    if (ready) {
      refresh();
      return;
    }
    if (process != null)
      throw new IOException("Please reopen Studio.");
    home.mkdirs();
    project.mkdirs();
    String config = "cli_auth_credentials_store = \"file\"\ncheck_for_update_on_startup = false\n"
        + "[features]\nshell_tool = false\n";
    if (fixture)
      config = "model = \"gpt-5.4\"\nmodel_provider = \"studio_test\"\n" + config
          + "[model_providers.studio_test]\nname = \"Studio local test\"\nbase_url = \"http://127.0.0.1:48261/v1\"\n"
          + "wire_api = \"responses\"\nrequest_max_retries = 0\nstream_max_retries = 0\n";
    Files.write(new File(home, "config.toml").toPath(), config.getBytes(StandardCharsets.UTF_8));
    String cli = ui.getApplicationInfo().nativeLibraryDir + "/libcodex.so";
    ProcessBuilder pb = new ProcessBuilder(cli, "app-server", "--listen", "stdio://");
    Map<String, String> env = pb.environment();
    env.put("CODEX_HOME", home.toString());
    env.put("HOME", ui.getFilesDir().toString());
    env.put("SHELL", "/system/bin/sh");
    env.put("TMPDIR", ui.getCacheDir().toString());
    env.put("NO_COLOR", "1");
    env.put("LANG", "C.UTF-8");
    File links = new File(ui.getFilesDir(), "libs");
    links.mkdirs();
    for (String name : new String[] {"ssl", "crypto"}) {
      File src = new File(ui.getApplicationInfo().nativeLibraryDir, "lib" + name + "4.so");
      File link = new File(links, "lib" + name + ".so.4");
      Files.deleteIfExists(link.toPath());
      android.system.Os.symlink(src.toString(), link.toString());
    }
    env.put("LD_LIBRARY_PATH", links + ":" + ui.getApplicationInfo().nativeLibraryDir);
    File roots = new File(ui.getFilesDir(), "roots.pem");
    java.security.KeyStore store = java.security.KeyStore.getInstance("AndroidCAStore");
    store.load(null);
    try (PrintWriter out = new PrintWriter(roots, "UTF-8")) {
      for (String alias : Collections.list(store.aliases())) {
        if (!alias.startsWith("system:"))
          continue;
        java.security.cert.Certificate cert = store.getCertificate(alias);
        if (cert == null)
          continue;
        out.println("-----BEGIN CERTIFICATE-----");
        out.println(Base64.getMimeEncoder(64, new byte[] {10}).encodeToString(cert.getEncoded()));
        out.println("-----END CERTIFICATE-----");
      }
    }
    env.put("SSL_CERT_FILE", roots.toString());
    env.put("CODEX_CA_CERTIFICATE", roots.toString());
    pb.directory(project);
    process = pb.start();
    writer = new BufferedWriter(
        new OutputStreamWriter(process.getOutputStream(), StandardCharsets.UTF_8));
    new Thread(() -> {
      try (InputStream stderr = process.getErrorStream()) {
        // Diagnostics can include personal paths. Keep them out of Android logs.
        byte[] buf = new byte[4096];
        while (stderr.read(buf) >= 0) {
        }
      } catch (IOException ignored) {
      }
    }, "studio-errors").start();
    new Thread(this::read, "studio-rpc").start();
    call("initialize",
        obj("clientInfo",
            obj("name", "codex_android_community", "title", "Codex Studio", "version", StudioBuild.VERSION),
            "capabilities", obj("experimentalApi", true)));
    send(obj("method", "initialized"));
    ready = true;
    ui.emit("ready", obj("test", fixture, "platform", Build.SUPPORTED_ABIS[0]));
    refresh();
  }
  private synchronized void send(JSONObject v) throws IOException {
    if (closed || writer == null)
      throw new IOException();
    writer.write(v.toString());
    writer.newLine();
    writer.flush();
  }
  private JSONObject call(String name, JSONObject p) throws Exception {
    int id = ++seq;
    CompletableFuture<JSONObject> f = new CompletableFuture<>();
    requests.put(id, f);
    try {
      send(obj("id", id, "method", name, "params", p));
      JSONObject response = f.get(65, TimeUnit.SECONDS);
      if (response.has("error"))
        throw new IOException(clean(
            response.getJSONObject("error").optString("message", "Codex rejected the request.")));
      JSONObject result = response.optJSONObject("result");
      return result == null ? obj() : result;
    } finally {
      requests.remove(id);
    }
  }
  private void read() {
    try (BufferedReader r = new BufferedReader(
             new InputStreamReader(process.getInputStream(), StandardCharsets.UTF_8))) {
      String line;
      while ((line = r.readLine()) != null) {
        try {
          JSONObject m = new JSONObject(line);
          if (m.has("method")) {
            if (m.has("id")) {
              if ("item/tool/call".equals(m.optString("method"))) {
                toolWorker.execute(() -> respondToTool(m));
              } else {
                send(obj("id", m.get("id"), "error",
                    obj("code", -32601, "message", "Not available in Codex Studio for Android.")));
              }
            } else
              notify(m.optString("method"), m.optJSONObject("params"));
          } else {
            CompletableFuture<JSONObject> f = requests.get(m.optInt("id"));
            if (f != null)
              f.complete(m);
          }
        } catch (JSONException ignored) {
        }
      }
    } catch (IOException ignored) {
    }
    ready = false;
    tools.cancel();
    for (CompletableFuture<JSONObject> f : requests.values())
      f.completeExceptionally(new IOException());
    if (!closed)
      ui.emit("offline", "The on-device Codex process stopped. Reopen Studio to reconnect.");
  }
  private void respondToTool(JSONObject request) {
    JSONObject p = request.optJSONObject("params");
    JSONObject response;
    ProjectTree active = tree;
    if (p == null || active == null || !busy || stopping || closed || !connected ||
        !selected.equals(p.optString("threadId")) || turn.isEmpty() ||
        !turn.equals(p.optString("turnId"))) {
      response = ProjectTools.result(false, "No active project turn.");
    } else {
      response = tools.invoke(active, p);
    }
    try {
      send(obj("id", request.opt("id"), "result", response));
    } catch (IOException ignored) {
    }
  }
  private void notify(String event, JSONObject p) {
    if (p == null || closed)
      return;
    if (event.equals("account/login/completed")) {
      login = "";
      ui.closeLogin();
      if (p.optBoolean("success"))
        queue(this::refresh);
      else
        ui.fail("Sign-in was cancelled or expired. Please retry.");
      return;
    }
    if (!busy || !selected.equals(p.optString("threadId")))
      return;
    switch (event) {
      case "turn/started":
        turn = p.optJSONObject("turn").optString("id");
        break;
      case "item/agentMessage/delta":
        ui.emit("delta", obj("id", p.optString("itemId"), "text", p.optString("delta")));
        break;
      case "item/completed": {
        JSONObject item = p.optJSONObject("item");
        if (item != null && "agentMessage".equals(item.optString("type")))
          ui.emit("assistant", obj("id", item.optString("id"), "text", item.optString("text")));
        break;
      }
      case "turn/completed": {
        JSONObject t = p.optJSONObject("turn");
        if (t == null || (!turn.isEmpty() && !turn.equals(t.optString("id"))))
          break;
        busy = false;
        tools.cancel();
        turn = "";
        JSONObject err = t.optJSONObject("error");
        ui.emit("done",
            err != null ? clean(err.optString("message", "Codex could not complete this request."))
                        : ("interrupted".equals(t.optString("status")) ? "Stopped" : ""));
        queue(this::history);
        break;
      }
    }
  }

  private void refresh() throws Exception {
    resetAccess();
    reportAccess();
    JSONObject acc = call("account/read", obj("refreshToken", false)).optJSONObject("account");
    connected = fixture || acc != null;
    ui.emit("account",
        fixture
            ? "Local test"
            : (acc == null ? ""
                           : ("chatgpt".equals(acc.optString("type")) ? "ChatGPT" : "API key")));
    String saved = preferences.getString("tree", null);
    if (connected && tree == null && saved != null) {
      try {
        switchTo(new ProjectTree(ui.getContentResolver(), Uri.parse(saved)));
      } catch (Exception e) {
        preferences.edit().remove("tree").apply();
        release(Uri.parse(saved));
        ui.emit("note", "Folder permission expired. Choose the project again.");
      }
    } else if (!connected && (tree != null || saved != null)) {
      if (tree == null && saved != null) release(Uri.parse(saved));
      disconnect();
    }
    JSONArray data = call("model/list", obj()).getJSONArray("data");
    JSONArray choices = new JSONArray();
    models.clear();
    for (int i = 0; i < data.length(); i++) {
      JSONObject m = data.getJSONObject(i);
      if (m.optBoolean("hidden"))
        continue;
      String id = m.getString("model");
      JSONArray levels = new JSONArray(), opts = m.optJSONArray("supportedReasoningEfforts");
      if (opts != null)
        for (int j = 0; j < opts.length(); j++)
          levels.put(opts.getJSONObject(j).getString("reasoningEffort"));
      String fast = "";
      JSONArray tiers = m.optJSONArray("serviceTiers");
      if (tiers != null)
        for (int j = 0; j < tiers.length(); j++) {
          String key = tiers.getJSONObject(j).optString("id");
          if (key.equals("priority") || key.equals("fast"))
            fast = key;
        }
      JSONObject choice =
          obj("id", id, "name", m.optString("displayName", id), "active", m.optBoolean("isDefault"),
              "levels", levels, "level", m.optString("defaultReasoningEffort"), "fast", fast);
      choices.put(choice);
      models.put(id, choice);
    }
    ui.emit("models", choices);
    history();
  }
  private void history() throws Exception {
    JSONArray rows = call("thread/list",
        obj("limit", 60, "cwd", project.toString(), "sortKey", "updated_at", "sourceKinds",
            new JSONArray().put("appServer").put("cli").put("vscode")))
                         .getJSONArray("data");
    JSONArray result = new JSONArray();
    for (int i = 0; i < rows.length(); i++) {
      JSONObject t = rows.getJSONObject(i);
      if (!project.toString().equals(t.optString("cwd")))
        continue;
      String id = t.getString("id");
      String title =
          t.optString("preview", "New chat").split("--- Attached text file:|[\\r\\n]", 2)[0].trim();
      known.add(id);
      result.put(obj("id", id, "title", title.substring(0, Math.min(96, title.length()))));
    }
    ui.emit("history", result);
  }
  private void open(String id) throws Exception {
    if (busy || !known.contains(id))
      return;
    JSONObject thread =
        call("thread/read", obj("threadId", id, "includeTurns", true)).getJSONObject("thread");
    // Only IDs created here or returned by the workspace-filtered list are known.
    // The persisted thread view can report the same Android directory under a
    // different path. Check its identity against the requested ID.
    if (!id.equals(thread.optString("id")))
      throw new IOException("This chat is unavailable.");
    JSONArray turns = thread.getJSONArray("turns"), messages = new JSONArray();
    for (int i = 0; i < turns.length(); i++) {
      JSONArray items = turns.getJSONObject(i).getJSONArray("items");
      for (int j = 0; j < items.length(); j++) {
        JSONObject a = items.getJSONObject(j);
        if ("agentMessage".equals(a.optString("type")))
          messages.put(obj("who", "assistant", "text", a.optString("text")));
        if ("userMessage".equals(a.optString("type"))) {
          JSONArray content = a.optJSONArray("content");
          if (content != null)
            for (int k = 0; k < content.length(); k++) {
              JSONObject c = content.getJSONObject(k);
              if ("text".equals(c.optString("type"))) {
                String text = c.optString("text");
                int file = text.indexOf("\n\n--- Attached text file: ");
                if (file >= 0)
                  text = text.substring(0, file) + "\n[Attached text file]";
                messages.put(obj("who", "user", "text", text));
              }
            }
        }
      }
    }
    selected = id;
    ui.emit("chat", obj("id", id, "messages", messages));
  }

  private void submit(JSONObject p) throws Exception {
    if (busy)
      return;
    if (!connected) throw new IOException("Sign in to use Codex.");
    JSONObject model = models.get(p.optString("model"));
    if (model == null)
      throw new IOException("Select a model first.");
    String text = p.getString("text");
    if (text.trim().isEmpty() || text.length() > 150000)
      throw new IOException("Send between 1 and 150,000 characters.");
    String id = p.optString("id");
    JSONObject start = obj("cwd", project.toString(), "model", model.getString("id"),
        "approvalPolicy", "never", "sandbox", "read-only", "environments", new JSONArray(),
        "developerInstructions",
        tree != null ? ProjectTools.INSTRUCTIONS :
        "You are running on Android without a selected folder. Work with text the user supplies, or suggest choosing a project folder for edits and commands. Never claim to run commands or edit files.");
    if (id.isEmpty()) {
      if (tree != null)
        start.put("dynamicTools", ProjectTools.specs());
      id = call("thread/start", start).getJSONObject("thread").getString("id");
      known.add(id);
      loaded.add(id);
    } else {
      if (!known.contains(id))
        throw new IOException("Select a chat from history.");
      if (!loaded.contains(id)) {
        start.remove("environments");
        start.put("threadId", id);
        // The user already read the transcript. Avoid loading it a second time.
        start.put("excludeTurns", true);
        JSONObject thread = call("thread/resume", start).getJSONObject("thread");
        if (!id.equals(thread.optString("id")))
          throw new IOException("Cannot resume this chat.");
        loaded.add(id);
      }
    }
    selected = id;
    turn = "";
    stopping = false;
    tools.startTurn(tree == fullAccess && !ui.isPairing() ? fullAccess : null);
    busy = true;
    JSONObject params = obj("threadId", id, "model", model.getString("id"), "environments",
        new JSONArray(), "input",
        new JSONArray().put(obj("type", "text", "text", text, "text_elements", new JSONArray())));
    JSONArray levels = model.getJSONArray("levels");
    for (int i = 0; i < levels.length(); i++)
      if (levels.getString(i).equals(p.optString("level")))
        params.put("effort", p.getString("level"));
    String fast = model.optString("fast");
    if (!fast.isEmpty())
      params.put("serviceTierForTurn", p.optBoolean("fast") ? fast : "default");
    ui.emit("thread", id);
    try {
      JSONObject response = call("turn/start", params);
      if (busy)
        turn = response.getJSONObject("turn").getString("id");
    } catch (Exception e) {
      tools.cancel();
      busy = false;
      throw e;
    }
  }

  interface Work {
    void run() throws Exception;
  }
  private void queue(Work f) {
    if (closed)
      return;
    worker.execute(() -> {
      try {
        f.run();
      } catch (Exception e) {
        if (closed)
          return;
        String msg = (e instanceof IOException && e.getMessage() != null)
            ? clean(e.getMessage())
            : "Could not reach Codex. Check the connection and try again.";
        if (msg.length() > 380)
          msg = msg.substring(0, 380);
        ui.emit(ready ? "error" : "offline", msg);
      }
    });
  }
  void command(JSONObject msg) {
    if ("decision".equals(msg.optString("cmd"))) {
      tools.decide(msg.optString("id"), Boolean.TRUE.equals(msg.opt("allow")));
      return;
    }
    queue(() -> {
      switch (msg.getString("cmd")) {
        case "projectAccess":
          requestAccess(Boolean.TRUE.equals(msg.opt("full")));
          break;
        case "leaveProject":
          if (canSwitch()) {
            disconnect();
            history();
          }
          break;
        case "start":
          ui.emit("build", obj("version", StudioBuild.VERSION, "cli", StudioBuild.CLI_VERSION));
          start();
          break;
        case "history":
          history();
          break;
        case "open":
          open(msg.getString("id"));
          break;
        case "send":
          submit(msg);
          break;
        case "stop":
          if (busy && !turn.isEmpty()) {
            stopping = true;
            tools.cancel();
            call("turn/interrupt", obj("threadId", selected, "turnId", turn));
          }
          break;
        case "login": {
          if (fixture || !login.isEmpty())
            break;
          JSONObject response = call("account/login/start", obj("type", "chatgptDeviceCode"));
          login = response.getString("loginId");
          ui.deviceLogin(response.getString("userCode"), response.getString("verificationUrl"));
          break;
        }
      }
    });
  }
  void cancelLogin() {
    queue(() -> {
      String id = login;
      login = "";
      if (!id.isEmpty())
        call("account/login/cancel", obj("loginId", id));
    });
  }
  void keyLogin(String key) {
    if (fixture)
      return;
    queue(() -> {
      call("account/login/start", obj("type", "apiKey", "apiKey", key));
      refresh();
    });
  }
  void signOut() {
    if (fixture)
      return;
    queue(() -> {
      resetAccess();
      reportAccess();
      call("account/logout", obj());
      refresh();
    });
  }
  public void close() {
    closed = true;
    tools.cancel();
    toolWorker.shutdownNow();
    if (process != null)
      process.destroy();
    worker.shutdownNow();
  }
}
