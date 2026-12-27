package dev.codexstudio.android;

import android.app.*;
import android.content.*;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.provider.OpenableColumns;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.nio.*;
import java.nio.charset.*;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;

/** Only bundled, local content can reach this bridge. All file access uses the Android picker. */
public final class Studio extends Activity {
  private WebView view;
  private Engine engine;
  private PairLink link;
  private PermissionRequest camera;
  private ValueCallback<Uri[]> imagePicker;
  private static final int CAMERA = 61, IMAGE = 62;
  private final ExecutorService io = Executors.newSingleThreadExecutor();
  private String saveText;
  private AlertDialog login;
  private static final String SITE = "https://studio.invalid/";
  private static final int OPEN = 31, SAVE = 32, PROJECT = 33;

  @Override
  public void onCreate(Bundle b) {
    super.onCreate(b);
    view = new WebView(this);
    view.setBackgroundColor(Color.rgb(23, 23, 23));
    getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
    FrameLayout screen = new FrameLayout(this);
    screen.setBackgroundColor(Color.rgb(23, 23, 23));
    screen.addView(view, new FrameLayout.LayoutParams(-1, -1));
    if (Build.VERSION.SDK_INT >= 30) {
      getWindow().setDecorFitsSystemWindows(false);
      screen.setOnApplyWindowInsetsListener((v, i) -> {
        android.graphics.Insets a = i.getInsets(WindowInsets.Type.systemBars()
            | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
        v.setPadding(a.left, a.top, a.right, a.bottom);
        return WindowInsets.CONSUMED;
      });
    }
    setContentView(screen);
    screen.requestApplyInsets();
    WebSettings s = view.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setBlockNetworkLoads(true);
    s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    link = new PairLink(getPackageName().endsWith(".fixture"));
    view.setWebChromeClient(new WebChromeClient() {
      @Override public void onPermissionRequest(PermissionRequest r) {
        String[] wanted = r.getResources();
        if (camera != null || !(SITE + "index.html").equals(view.getUrl()) ||
            !"https".equals(r.getOrigin().getScheme()) ||
            !"studio.invalid".equals(r.getOrigin().getEncodedAuthority()) ||
            wanted.length != 1 || !PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(wanted[0])) {
          r.deny();
          return;
        }
        if (checkSelfPermission(android.Manifest.permission.CAMERA) == android.content.pm.PackageManager.PERMISSION_GRANTED) {
          r.grant(wanted);
        } else {
          camera = r;
          requestPermissions(new String[]{android.Manifest.permission.CAMERA}, CAMERA);
        }
      }
      @Override public void onPermissionRequestCanceled(PermissionRequest r) {
        if (camera == r) camera = null;
      }
      @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> result,
          FileChooserParams params) {
        if (imagePicker != null || w != view || !(SITE + "index.html").equals(w.getUrl())) return false;
        imagePicker = result;
        try {
          startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT)
              .addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), IMAGE);
        } catch (ActivityNotFoundException e) {
          imagePicker = null;
          result.onReceiveValue(null);
        }
        return true;
      }
    });
    s.setCacheMode(WebSettings.LOAD_NO_CACHE);
    view.setWebViewClient(new WebViewClient() {
      @Override
      public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
        return true;
      }
      @Override
      public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest r) {
        String url = r.getUrl().toString();
        if (url.startsWith(SITE)) {
          String name = url.substring(SITE.length());
          String mime;
          switch (name) {
            case "index.html":
              mime = "text/html";
              break;
            case "app.js":
            case "qr-lib.js":
            case "session-link.js":
            case "link-ui.js":
              mime = "text/javascript";
              break;
            case "style.css":
            case "session-link.css":
            case "link-ui.css":
              mime = "text/css";
              break;
            default:
              return deny();
          }
          try {
            return new WebResourceResponse(mime, "UTF-8", getAssets().open(name));
          } catch (IOException e) {
            return deny();
          }
        }
        return deny();
      }
      private WebResourceResponse deny() {
        return new WebResourceResponse("text/plain", "UTF-8", 403, "Blocked",
            Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
      }
    });
    engine = new Engine(this);
    view.addJavascriptInterface(new Bridge(), "StudioHost");
    view.loadUrl(SITE + "index.html");
  }

  final class Bridge {
    @JavascriptInterface
    public void post(String raw) {
      if (raw == null || raw.length() > 350000)
        return;
      io.execute(() -> {
        try {
          JSONObject msg = new JSONObject(raw);
          switch (msg.getString("cmd")) {
            case "pair":
              JSONObject response;
              try {
                response = link.action(msg.getJSONObject("body"));
              } catch (Exception e) {
                link.close();
                response = Engine.obj("phase", "closed", "error", "Could not connect to this device.");
              }
              emit("pair", Engine.obj("seq", msg.getInt("seq"), "result", response));
              break;
            case "chooseProject":
              runOnUiThread(() -> {
                if (!engine.canSwitch()) return;
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE)
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION
                        | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                        | Intent.FLAG_GRANT_PREFIX_URI_PERMISSION
                        | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
                try {
                  startActivityForResult(pick, PROJECT);
                } catch (ActivityNotFoundException e) {
                  fail("No system folder picker available.");
                }
              });
              break;
            case "pick":
              runOnUiThread(() -> {
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                                  .addCategory(Intent.CATEGORY_OPENABLE)
                                  .setType("*/*");
                try {
                  startActivityForResult(pick, OPEN);
                } catch (ActivityNotFoundException e) {
                  fail("No file picker installed.");
                }
              });
              break;
            case "export":
              String data = msg.getString("text");
              String name =
                  msg.optString("filename", "snippet.txt").replaceAll("[^A-Za-z0-9._-]", "_");
              runOnUiThread(() -> {
                saveText = data;
                try {
                  startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                                             .addCategory(Intent.CATEGORY_OPENABLE)
                                             .setType("text/plain")
                                             .putExtra(Intent.EXTRA_TITLE, name),
                      SAVE);
                } catch (ActivityNotFoundException e) {
                  fail("No document provider installed.");
                }
              });
              break;
            case "key":
              runOnUiThread(Studio.this::keyDialog);
              break;
            case "logout":
              runOnUiThread(
                  ()
                      -> new AlertDialog.Builder(Studio.this)
                             .setTitle("Sign out of Codex?")
                             .setMessage("Your local chats will stay on this device.")
                             .setNegativeButton("Cancel", null)
                             .setPositiveButton("Sign out", (d, which) -> engine.signOut())
                             .show());
              break;
            default:
              engine.command(msg);
          }
        } catch (Exception e) {
          fail("Could not complete the request. Reopen Studio and try again.");
        }
      });
    }
  }

  void emit(String event, Object data) {
    try {
      String safe = JSONObject.quote(Engine.obj("event", event, "data", data).toString());
      runOnUiThread(() -> {
        if (!isDestroyed() && !isFinishing())
          view.evaluateJavascript("window.receive(JSON.parse(" + safe + "))", null);
      });
    } catch (Exception ignored) {
    }
  }
  void fail(String reason) {
    emit("error", reason);
  }

  private void protect(AlertDialog d) {
    d.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
    d.show();
  }
  private void keyDialog() {
    EditText key = new EditText(this);
    key.setHint("API key");
    key.setSingleLine(true);
    key.setInputType(android.text.InputType.TYPE_CLASS_TEXT
        | android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD);
    key.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
    AlertDialog d =
        new AlertDialog.Builder(this)
            .setTitle("Use an OpenAI API key")
            .setMessage(
                "API usage is billed separately. The CLI saves the key in this app’s private storage.")
            .setView(key)
            .setNegativeButton("Cancel", null)
            .setPositiveButton("Continue",
                (dialog, which) -> {
                  String k = key.getText().toString().trim();
                  key.setText("");
                  if (!k.isEmpty())
                    io.execute(() -> engine.keyLogin(k));
                })
            .create();
    protect(d);
  }
  void deviceLogin(String code, String url) {
    runOnUiThread(() -> {
      Uri u = Uri.parse(url);
      if (!"https".equals(u.getScheme()) || !"auth.openai.com".equals(u.getHost())
          || u.getUserInfo() != null) {
        fail("Unexpected sign-in address. Please retry.");
        return;
      }
      if (login != null)
        login.dismiss();
      login =
          new AlertDialog.Builder(this)
              .setTitle("Sign in with ChatGPT")
              .setMessage("Enter this code on auth.openai.com in your browser. Never share it.\n\n"
                  + code
                  + "\n\nReturn to Studio when you’re done. You may need to enable device code login in ChatGPT security settings.")
              .setNegativeButton("Cancel", (d, i) -> engine.cancelLogin())
              .setOnCancelListener(d -> engine.cancelLogin())
              .setPositiveButton("Open browser", null)
              .create();
      protect(login);
      login.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
        try {
          startActivity(new Intent(Intent.ACTION_VIEW, u));
        } catch (ActivityNotFoundException e) {
          fail("Install a browser to sign in.");
        }
      });
    });
  }
  void closeLogin() {
    runOnUiThread(() -> {
      if (login != null)
        login.dismiss();
      login = null;
    });
  }

  @Override
  public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
    super.onRequestPermissionsResult(code, permissions, results);
    if (code == CAMERA && camera != null) {
      PermissionRequest r = camera;
      camera = null;
      if (results.length == 1 && results[0] == android.content.pm.PackageManager.PERMISSION_GRANTED)
        r.grant(new String[] { PermissionRequest.RESOURCE_VIDEO_CAPTURE });
      else r.deny();
    }
  }
  @Override
  protected void onActivityResult(int request, int result, Intent intent) {
    super.onActivityResult(request, result, intent);
    if (request == IMAGE) {
      Uri image = result == RESULT_OK && intent != null ? intent.getData() : null;
      ValueCallback<Uri[]> cb = imagePicker;
      imagePicker = null;
      if (cb != null)
        cb.onReceiveValue(image != null && "content".equals(image.getScheme())
            ? new Uri[] {image} : null);
      return;
    }
    String content = saveText;
    saveText = null;
    if (result != RESULT_OK || intent == null || intent.getData() == null)
      return;
    Uri uri = intent.getData();
    if (!"content".equals(uri.getScheme())) {
      fail("Choose a local document.");
      return;
    }
    if (request == PROJECT) {
      engine.selectTree(uri, intent.getFlags());
      return;
    }
    io.execute(() -> {
      try {
        ContentResolver cr = getContentResolver();
        if (request == SAVE && content != null) {
          try (OutputStream stream = cr.openOutputStream(uri, "wt")) {
            stream.write(content.getBytes(StandardCharsets.UTF_8));
          }
          emit("note", "File saved");
          return;
        }
        if (request != OPEN)
          return;
        String name = "file.txt";
        try (Cursor c =
                 cr.query(uri, new String[] {OpenableColumns.DISPLAY_NAME}, null, null, null)) {
          if (c != null && c.moveToFirst() && !c.isNull(0))
            name = c.getString(0);
        }
        try (InputStream in = cr.openInputStream(uri)) {
          ByteArrayOutputStream text = new ByteArrayOutputStream();
          byte[] buf = new byte[4096];
          int n;
          while ((n = in.read(buf)) != -1) {
            if (text.size() + n > 120000)
              throw new IOException();
            text.write(buf, 0, n);
          }
          String data = StandardCharsets.UTF_8.newDecoder()
                            .decode(ByteBuffer.wrap(text.toByteArray()))
                            .toString();
          if (data.indexOf(0) >= 0)
            throw new IOException();
          emit("file", Engine.obj("name", name, "text", data));
        }
      } catch (Exception e) {
        fail(
            request == OPEN ? "Choose a UTF-8 text file under 120 KB." : "Couldn't save the file.");
      }
    });
  }
  @Override
  public void onBackPressed() {
    view.evaluateJavascript("window.backAction && window.backAction()", result -> {
      if (!"true".equals(result))
        moveTaskToBack(true);
    });
  }
  @Override
  protected void onDestroy() {
    link.close();
    if (camera != null) camera.deny();
    if (imagePicker != null) imagePicker.onReceiveValue(null);
    imagePicker = null;
    camera = null;
    engine.close();
    io.shutdownNow();
    closeLogin();
    view.removeJavascriptInterface("StudioHost");
    view.destroy();
    super.onDestroy();
  }
}
