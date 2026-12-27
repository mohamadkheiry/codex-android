package dev.codexstudio.android;

import android.app.*;
import android.content.*;
import android.content.res.Configuration;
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
  private FrameLayout screen;
  private Engine engine;
  private PairLink link;
  private PermissionRequest camera;
  private ValueCallback<Uri[]> imagePicker;
  private static final int CAMERA = 61, IMAGE = 62;
  private final ExecutorService io = Executors.newSingleThreadExecutor();
  private String saveText;
  private AlertDialog login;
  // Updated on the same bridge queue as sign-in and logout requests.
  private volatile String language = "en";
  private static final String SITE = "https://studio.invalid/";
  private static final int OPEN = 31, SAVE = 32, PROJECT = 33;

  private int surfaceColor() {
    return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
        == Configuration.UI_MODE_NIGHT_YES ? Color.rgb(16, 19, 24) : Color.WHITE;
  }

  @Override
  public void onConfigurationChanged(Configuration config) {
    super.onConfigurationChanged(config);
    int color = surfaceColor();
    screen.setBackgroundColor(color);
    if (view != null) view.setBackgroundColor(color);
    Window window = getWindow();
    window.setNavigationBarColor(color);
    window.setStatusBarColor(color);
    View decor = window.getDecorView();
    int flags = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
    int current = decor.getSystemUiVisibility();
    decor.setSystemUiVisibility(color == Color.WHITE ? current | flags : current & ~flags);
  }

  @Override
  public void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
    screen = new FrameLayout(this);
    screen.setBackgroundColor(surfaceColor());
    ImageView launchMark = new ImageView(this);
    launchMark.setImageDrawable(getApplicationInfo().loadIcon(getPackageManager()));
    int size = Math.round(72 * getResources().getDisplayMetrics().density);
    screen.addView(launchMark, new FrameLayout.LayoutParams(size, size, Gravity.CENTER));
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
    // Let Android draw the native launch view before the first WebView startup.
    screen.getViewTreeObserver().addOnPreDrawListener(new ViewTreeObserver.OnPreDrawListener() {
      @Override public boolean onPreDraw() {
        screen.getViewTreeObserver().removeOnPreDrawListener(this);
        screen.post(() -> {
          if (!isDestroyed() && !isFinishing()) loadStudio(launchMark);
        });
        return true;
      }
    });
  }

  private void loadStudio(ImageView launchMark) {
    view = new WebView(this);
    view.setBackgroundColor(surfaceColor());
    screen.addView(view, 0, new FrameLayout.LayoutParams(-1, -1));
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
      @Override public void onPageCommitVisible(WebView w, String url) {
        screen.removeView(launchMark);
      }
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
            case "i18n.js":
            case "strings.js":
            case "qr-lib.js":
            case "session-link.js":
            case "link-ui.js":
              mime = "text/javascript";
              break;
            case "studio-art.svg":
            case "studio-mark.svg":
              mime = "image/svg+xml";
              break;
            case "geist-latin.woff2":
            case "geist-latin-ext.woff2":
            case "vazirmatn-arabic.woff2":
              mime = "font/woff2";
              break;
            case "identity.css":
            case "style.css":
            case "session-link.css":
            case "link-ui.css":
              mime = "text/css";
              break;
            default:
              return deny();
          }
          try {
            return new WebResourceResponse(mime, mime.startsWith("text/") ? "UTF-8" : null, getAssets().open(name));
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
            case "language":
              language = msg.optString("lang", "en");
              break;
            case "pair":
              JSONObject response;
              try {
                JSONObject body = msg.getJSONObject("body");
                String action = body.optString("action");
                if ("host".equals(action) || "join".equals(action))
                  engine.pairingStarted();
                response = link.action(body);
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
              runOnUiThread(() -> showDialog(new AlertDialog.Builder(Studio.this)
                  .setTitle(label("Sign out of Codex?", "از کدکس خارج می‌شوید؟", "هل تريد تسجيل الخروج من Codex؟", "Codex’ten çıkış yapılsın mı?", "Bei Codex abmelden?", "Se déconnecter de Codex ?"))
                  .setMessage(label("Your local chats will stay on this device.",
                    "گفت‌وگوهای محلی شما روی این دستگاه باقی می‌مانند.",
                    "ستبقى محادثاتك المحلية على هذا الجهاز.",
                    "Yerel sohbetlerin bu cihazda kalır.",
                    "Deine lokalen Chats bleiben auf diesem Gerät.",
                    "Vos discussions locales resteront sur cet appareil."))
                  .setNegativeButton(label("Cancel", "لغو", "إلغاء", "İptal", "Abbrechen", "Annuler"), null)
                  .setPositiveButton(label("Sign out", "خروج از حساب", "تسجيل الخروج", "Çıkış yap", "Abmelden", "Se déconnecter"), (d, which) -> engine.signOut())
                  .create(), false));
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
        if (view != null && !isDestroyed() && !isFinishing())
          view.evaluateJavascript("window.receive(JSON.parse(" + safe + "))", null);
      });
    } catch (Exception ignored) {
    }
  }
  void fail(String reason) {
    emit("error", reason);
  }

  private String label(String en, String fa, String ar, String tr, String de, String fr) {
    switch (language) {
      case "fa": return fa;
      case "ar": return ar;
      case "tr": return tr;
      case "de": return de;
      case "fr": return fr;
      default: return en;
    }
  }
  private void showDialog(AlertDialog d, boolean sensitive) {
    Window window = d.getWindow();
    if (sensitive) window.addFlags(WindowManager.LayoutParams.FLAG_SECURE);
    View decor = window.getDecorView();
    boolean rtl = "fa".equals(language) || "ar".equals(language);
    decor.setLayoutDirection(rtl ? View.LAYOUT_DIRECTION_RTL : View.LAYOUT_DIRECTION_LTR);
    decor.setTextDirection(rtl ? View.TEXT_DIRECTION_RTL : View.TEXT_DIRECTION_LTR);
    d.show();
  }
  boolean isPairing() {
    return link.isActive();
  }

  void confirmProjectAccess(String name, java.util.function.Consumer<Boolean> answer) {
    runOnUiThread(() -> {
      if (isFinishing() || isDestroyed() || !engine.canSwitch() || isPairing()) {
        answer.accept(false);
        return;
      }
      String folder = name.replaceAll("[\\p{Cc}\\p{Cf}\\p{Zl}\\p{Zp}]", " ");
      String warning = label(
          "Codex can create and edit files in this folder and run supported commands on a copy without asking again. Only enable this for a trusted project. Turn it off with the shield.",
          "کدکس می‌تواند بدون تأیید دوباره در این پوشه فایل بسازد و ویرایش کند و دستورهای پشتیبانی‌شده را روی یک کپی اجرا کند. فقط برای پروژهٔ مطمئن فعال کنید. از منوی سپر می‌توانید آن را خاموش کنید.",
          "يمكن لكودكس إنشاء الملفات وتعديلها في هذا المجلد وتشغيل الأوامر المدعومة على نسخة دون طلب تأكيد آخر. فعّل هذا الخيار لمشروع موثوق فقط. يمكنك إيقافه من قائمة الدرع.",
          "Codex tekrar sormadan bu klasörde dosya oluşturabilir, düzenleyebilir ve desteklenen komutları bir kopyada çalıştırabilir. Yalnızca güvendiğiniz projeler için açın. Kalkan menüsünden kapatabilirsiniz.",
          "Codex kann in diesem Ordner ohne Rückfrage Dateien erstellen und ändern und unterstützte Befehle in einer Kopie ausführen. Nur für vertrauenswürdige Projekte aktivieren. Über das Schild kannst du den Zugriff widerrufen.",
          "Codex pourra créer et modifier les fichiers de ce dossier et exécuter les commandes prises en charge sur une copie sans redemander votre accord. Réservez ce mode aux projets de confiance. Désactivez-le via le bouclier.");
      AlertDialog dialog = new AlertDialog.Builder(this)
          .setTitle(label("Allow full access?", "دسترسی کامل فعال شود؟", "السماح بالوصول الكامل؟",
              "Tam erişime izin verilsin mi?", "Vollzugriff erlauben?", "Autoriser l’accès complet ?"))
          .setMessage("\u2068" + folder + "\u2069\n\n" + warning)
          .setNegativeButton(label("Cancel", "لغو", "إلغاء", "İptal", "Abbrechen", "Annuler"),
              (d, which) -> answer.accept(false))
          .setPositiveButton(label("Enable", "فعال‌سازی", "تفعيل", "Etkinleştir", "Aktivieren", "Activer"),
              (d, which) -> answer.accept(true))
          .setOnCancelListener(d -> answer.accept(false))
          .create();
      showDialog(dialog, true);
    });
  }

  private void keyDialog() {
    EditText key = new EditText(this);
    key.setHint(label("API key", "کلید API", "مفتاح API", "API anahtarı", "API-Schlüssel", "Clé API"));
    key.setTextDirection(View.TEXT_DIRECTION_LTR);
    key.setSingleLine(true);
    key.setInputType(android.text.InputType.TYPE_CLASS_TEXT
        | android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD);
    key.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
    AlertDialog d =
        new AlertDialog.Builder(this)
            .setTitle(label("Use an OpenAI API key",
                    "استفاده از کلید API شرکت OpenAI",
                    "استخدام مفتاح OpenAI API",
                    "OpenAI API anahtarı kullan",
                    "OpenAI-API-Schlüssel verwenden",
                    "Utiliser une clé API OpenAI"))
            .setMessage(label("API usage is billed separately. The CLI saves the key in this app’s private storage.",
                    "هزینهٔ استفاده از API جداگانه محاسبه می‌شود. کلید در فضای خصوصی برنامه ذخیره می‌شود.",
                    "تُحتسب رسوم استخدام API بشكل منفصل. يُحفظ المفتاح في مساحة التخزين الخاصة بالتطبيق.",
                    "API kullanımı ayrıca ücretlendirilir. Anahtar bu uygulamanın özel depolama alanına kaydedilir.",
                    "Die API-Nutzung wird separat abgerechnet. Der Schlüssel wird im privaten Speicher dieser App abgelegt.",
                    "L’utilisation de l’API est facturée séparément. La clé est enregistrée dans le stockage privé de l’application."))
            .setView(key)
            .setNegativeButton(label("Cancel", "لغو", "إلغاء", "İptal", "Abbrechen", "Annuler"), null)
            .setPositiveButton(label("Continue", "ادامه", "متابعة", "Devam et", "Weiter", "Continuer"),
                (dialog, which) -> {
                  String k = key.getText().toString().trim();
                  key.setText("");
                  if (!k.isEmpty())
                    io.execute(() -> engine.keyLogin(k));
                })
            .create();
    showDialog(d, true);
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
              .setTitle(label("Sign in with ChatGPT", "ورود با ChatGPT", "تسجيل الدخول باستخدام ChatGPT", "ChatGPT ile giriş yap", "Mit ChatGPT anmelden", "Se connecter avec ChatGPT"))
              .setMessage(label("Enter this code on auth.openai.com in your browser. Never share it.",
                    "این کد را فقط در صفحهٔ auth.openai.com مرورگر وارد کنید و آن را به کسی ندهید.",
                    "أدخل هذا الرمز في صفحة auth.openai.com في متصفحك. لا تشاركه مع أي شخص.",
                    "Bu kodu tarayıcında auth.openai.com adresine gir. Kodu kimseyle paylaşma.",
                    "Gib diesen Code im Browser auf auth.openai.com ein. Teile ihn mit niemandem.",
                    "Saisissez ce code sur auth.openai.com dans votre navigateur. Ne le partagez avec personne.")
                  + "\n\n\u2066" + code + "\u2069\n\n"
                  + label("Return to Studio when you’re done. You may need to enable device code login in ChatGPT security settings.",
                    "پس از ورود به برنامه برگردید. ممکن است لازم باشد ورود با کد دستگاه را در تنظیمات امنیتی ChatGPT فعال کنید.",
                    "عند الانتهاء، عُد إلى Studio. قد تحتاج إلى تفعيل تسجيل الدخول برمز الجهاز في إعدادات الأمان في ChatGPT.",
                    "İşlem tamamlandığında Studio’ya dön. ChatGPT güvenlik ayarlarından cihaz koduyla girişi etkinleştirmen gerekebilir.",
                    "Kehre anschließend zu Studio zurück. Möglicherweise musst du die Anmeldung per Gerätecode in den ChatGPT-Sicherheitseinstellungen aktivieren.",
                    "Revenez ensuite dans Studio. Vous devrez peut-être activer la connexion par code d’appareil dans les paramètres de sécurité de ChatGPT."))
              .setNegativeButton(label("Cancel", "لغو", "إلغاء", "İptal", "Abbrechen", "Annuler"), (d, i) -> engine.cancelLogin())
              .setOnCancelListener(d -> engine.cancelLogin())
              .setPositiveButton(label("Open browser", "باز کردن مرورگر", "فتح المتصفح", "Tarayıcıyı aç", "Browser öffnen", "Ouvrir le navigateur"), null)
              .create();
      showDialog(login, true);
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
    if (view == null) {
      finish();
      return;
    }
    view.evaluateJavascript("window.backAction && window.backAction()", result -> {
      if (!"true".equals(result))
        moveTaskToBack(true);
    });
  }
  @Override
  protected void onDestroy() {
    if (link != null) link.close();
    if (camera != null) camera.deny();
    if (imagePicker != null) imagePicker.onReceiveValue(null);
    imagePicker = null;
    camera = null;
    if (engine != null) engine.close();
    io.shutdownNow();
    closeLogin();
    if (view != null) {
      view.removeJavascriptInterface("StudioHost");
      screen.removeView(view);
      view.destroy();
    }
    super.onDestroy();
  }
}
