package dev.codexstudio.android;

import android.os.Handler;
import android.os.Looper;
import android.util.Base64;
import android.webkit.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.concurrent.*;
import java.util.regex.*;
import org.json.*;

/** One headless WebView, with no StudioHost or cookie-bearing origin, per approved script. */
final class ScriptJob {
  static final String HELP =
      "You can also run python test.py (MicroPython, not CPython) or js test.js (JS with console.log "
      + "and local require, no Node APIs). Only a relative script path, no arguments. Use quotes for spaces. "
      + "No network or installed packages. 15s, 2 MiB total text. Writes in scripts are discarded.";
  private static final Pattern SCRIPT =
      Pattern.compile("(python3?|micropython|js) +(?:\"([^\"]+)\"|'([^']+)'|([^\\s\"']+))");
  private final Handler main = new Handler(Looper.getMainLooper());
  private final CompletableFuture<String> result = new CompletableFuture<>();
  private WebView view;

  static boolean handles(String command) {
    return SCRIPT.matcher(command.trim()).matches();
  }
  static String run(Studio ui, File dir, String command) throws Exception {
    Matcher match = SCRIPT.matcher(command.trim());
    if (!match.matches()) throw new IOException(HELP);
    String path = match.group(2) != null ? match.group(2)
        : match.group(3) != null ? match.group(3) : match.group(4);
    if (path.startsWith("./")) path = path.substring(2);
    ProjectTree.validatePath(path);
    boolean python = !"js".equals(match.group(1));
    if (!path.endsWith(python ? ".py" : ".js")) throw new IOException(HELP);
    JSONObject files = new JSONObject();
    collect(dir, "", files, new long[] {0});
    if (!files.has(path)) throw new IOException("Script not found in project.");
    String data = Engine.obj("files", files, "path", path, "python", python).toString();
    String html;
    try (InputStream input = ui.getAssets().open("runner.html")) {
      ByteArrayOutputStream buf = new ByteArrayOutputStream();
      byte[] chunk = new byte[16384];
      int n;
      while ((n = input.read(chunk)) != -1) buf.write(chunk, 0, n);
      html = buf.toString("UTF-8").replace("__INPUT__", encode(data));
    }
    ScriptJob job = new ScriptJob();
    String page = encode(html);
    job.main.post(() -> job.start(ui, page));
    try {
      return job.result.get(35, TimeUnit.SECONDS);
    } catch (TimeoutException e) {
      throw new IOException("Script runner timed out.");
    } finally {
      job.result.cancel(false);
      job.main.post(() -> {
        if (job.view != null) {
          job.view.destroy();
          job.view = null;
        }
      });
    }
  }
  private static String encode(String s) {
    return Base64.encodeToString(s.getBytes(StandardCharsets.UTF_8), Base64.NO_WRAP);
  }
  private static void collect(File dir, String prefix, JSONObject files, long[] size) throws Exception {
    File[] entries = dir.listFiles();
    if (entries == null) throw new IOException("Cannot read project snapshot.");
    for (File f : entries) {
      if (Files.isSymbolicLink(f.toPath())) throw new IOException("Unexpected link.");
      if (f.isDirectory()) collect(f, prefix + f.getName() + "/", files, size);
      else {
        if ((size[0] += f.length()) > 2097152) throw new IOException("Choose a smaller folder. Script limit is 2 MiB.");
        files.put(prefix + f.getName(), new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8));
      }
    }
  }
  private void start(Studio ui, String page) {
    if (ui.isDestroyed() || result.isDone()) return;
    try {
      view = new WebView(ui);
      WebSettings prefs = view.getSettings();
      prefs.setAllowFileAccess(false);
      prefs.setAllowContentAccess(false);
      prefs.setBlockNetworkLoads(true);
      prefs.setJavaScriptEnabled(true);
      view.setWebViewClient(new WebViewClient() {
        @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
          return true;
        }
        @Override public void onPageFinished(WebView w, String ignored) {
          poll();
        }
        @Override public boolean onRenderProcessGone(WebView w, RenderProcessGoneDetail detail) {
          result.complete("Exit code: 1\nScript worker terminated.");
          return true;
        }
      });
      view.loadData(page, "text/html", "base64");
    } catch (RuntimeException e) {
      result.complete("Exit code: 1\nScript runner unavailable.");
    }
  }
  private void poll() {
    if (view == null || result.isDone()) return;
    view.evaluateJavascript("window.result", s -> {
      if (s != null && s.startsWith("\"")) {
        try {
          result.complete((String) new JSONTokener(s).nextValue());
          return;
        } catch (JSONException ignored) {
        }
      }
      if (!result.isDone()) main.postDelayed(this::poll, 150);
    });
  }
}
