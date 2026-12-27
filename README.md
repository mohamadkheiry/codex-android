<a name="english"></a>

# Codex Studio for Android

[English](#english) | [فارسی](#fa) | [العربية](#ar) | [Türkçe](#tr) | [Deutsch](#de) | [Français](#fr)

An independent Android client with the Codex CLI bundled in the APK. The app starts Codex in its own private storage. You can use the phone on its own.

[Android releases](https://github.com/mohamadkheiry/codex-android/releases) · [Desktop releases](https://github.com/mohamadkheiry/codex/releases) · [QR pairing guide](LINK-DEVICES.md)

**[Phone APK · ARM64](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.apk)** · [Same APK in a ZIP](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.zip) · [x64 APK · x86-64 devices and emulators only](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-x64.apk)

[Windows installer (x64)](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-0.3.1-Setup-x64.exe) · [Linux x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Linux-0.3.1-x64.zip) · [Local web](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Web-0.3.1.zip)

Release notes · [Android 0.7.0](https://github.com/mohamadkheiry/codex-android/releases/tag/v0.7.0) · [Studio 0.3.1](https://github.com/mohamadkheiry/codex/releases/tag/studio-v0.3.1)

## Install

1. Download the ARM64 APK (`Codex-Studio-0.7.0-arm64.apk`) on a compatible 64-bit Android phone. Android 9 or later and a current Android System WebView are required. If the APK download fails, extract the APK from the ZIP.
2. Install the APK and open **Codex Studio**. Android may ask for permission to install from your download source. Check the release and checksum before installing.
3. Choose **Continue with ChatGPT**. Enter the displayed code only on the official sign-in page and come back to Studio. Device code login must be available for your account. Alternatively, use an OpenAI API key with separate billing.

The app needs internet access and an eligible account for model responses. The APK includes the runtime. You can start without installing Termux, connecting a computer, using a terminal or configuring a server. This community project is independent of OpenAI.

## Change the language

Choose English, Persian, Arabic, Turkish, German or French on the sign-in screen or in the account menu. On desktop and web, open **Settings → Language**. The language links at the top of this README switch between sections of this file.

## [Link a chat to a second device](LINK-DEVICES.md)

**The public Android APK supports pairing on the same local network only. It has no private relay configured.** Internet mode requires both apps to be built with the [same relay](https://github.com/mohamadkheiry/codex/tree/main/studio/relay).

1. For separate networks, choose **Internet** on the host. For a direct connection, use the same private Wi-Fi and choose **Local network**. Keep Studio open and the host awake. The host needs a working Codex account or a configured model provider. A guest can join without signing in.
2. On the host, open a chat. Choose **Link devices** on desktop or tap the QR icon on Android. Check the chat and network adapter. Select **Log in on another device**.
3. On the guest, choose **Link another device** or the QR icon, then **Scan QR code** or **Open QR image**. Compare the six digits on both screens. Choose **Codes match · Allow** on the host only if you recognize the device and both codes match.
4. The guest sees excerpts from up to 12 recent messages, then new messages from that chat. Check for private text or file contents before sharing. The host approves or declines each suggested prompt. The host's model, project, permissions and billing apply.
5. Use **Disconnect device** on the host or close the guest chat. Changing chat or project ends the link. Pair again if the connection drops.

A local QR contains an address and port. An Internet QR uses a random room ID instead. Both contain a one-time invitation and a temporary certificate fingerprint. The guest checks the TLS certificate against that fingerprint. A code expires after two minutes and a confirmed link lasts up to 30 minutes. Never publish or forward a code. Login credentials stay on the host. Pairing gives the guest no direct file access.

Only the desktop and Android Studio apps support these links. The browser client and the official Codex apps cannot join. If local pairing fails, check Wi-Fi isolation, your network adapter, VPN and firewall. Avoid public networks and port forwarding.

The QR scanner runs locally. Camera access is optional and is requested when you start a scan. The image picker works without camera access. The prebuilt QR library and license notices are in `assets`. To regenerate the JavaScript, run `npm ci` and `npm run build` inside `qr`.

## Using Studio

- Send a message, interrupt a turn, reopen a recent conversation, or start a new one.
- Tap the model to change reasoning effort or toggle Fast where supported. Fast may consume more of your allowance.
- Attach one UTF-8 text file up to 120 KB using **+**. The next message sends its contents to the model. Save a returned code block using the Android document picker. Review generated code before using it.
- Conversations and CLI credentials are kept in app-private storage. Signing out leaves local conversations on the device. Clear app data in Android settings to remove them. Keep a copy of any exported work.
- Use **Open project** to select a folder with the Android document picker. Codex may read eligible project files and send their text to the model. Select only a trusted folder without secrets. The shield lets you change or disconnect it. Android can remember the grant across launches. Revoking the grant does not remove previously shared messages.
- Chats remain local to the selected folder. QR links share text from the current chat temporarily. Android may interrupt a turn or a link if the app is killed in the background.

## Edit a project and run commands

1. Choose **Open project**, select the project folder in the Android picker and tap **Use this folder**. Use only a trusted folder whose text you are comfortable sending to the model.
2. Try the [sample project](sample). Ask Codex to fix the addition bug in `calc.py` and run `python test_calc.py`. The unmodified example intentionally fails its assertion.
3. By default, review each edit and command before approving it. Choose **Apply edit** to update the original file, **Create file** for a new file or **Run command** to execute one command. **Decline** rejects the request. Tap a command row to see its output.
4. Use the shield button to switch projects or **Disconnect folder** to revoke access.

Android 0.7.0 (build 8) includes **Full access**. After choosing a folder, tap the shield to open **Project and permissions**. Switch from **Ask each time** (default) to **Full access** and confirm once in the Android dialog. Codex then creates and edits files directly in that folder and runs supported commands on temporary copies without asking again.

This setting stays in memory across local chats for that folder only. To turn it off, select **Ask each time**. It also resets when you select or disconnect a folder, restart the app, sign out, or start or join a QR chat. QR guests gain no extra access. No additional Android permissions are needed.

The CLI can list, read, create and edit project files using app-server tools. If its content changed during review, the app requests a fresh read. Each write is verified with a read back. Error recovery is best effort because Android document providers differ. Keep backups. Binary files, individual UTF-8 files above 256 KiB, common secret files and some generated directories are excluded. Exclusions cannot detect all secrets.

Each command runs once on a fresh temporary copy. The result is displayed in the chat and returned to Codex. Command output and project data should be treated as untrusted. Only file tools can change the original project. No raw shell, root access, Git client, package installation, native build toolchain or unrestricted device access is provided.

| Action | Examples |
|---|---|
| Android utilities | `ls -la`, `grep -n return calc.py`, `find . -type f -name '*.py' \| wc -l`, `diff -u a.txt b.txt` |
| MicroPython | `python test_calc.py` runs a compatible project script with local imports |
| JavaScript | `js test.js` runs a script with console output and relative CommonJS imports |

Available Android utilities are `pwd`, `ls`, `find`, `cat`, `grep`, `head`, `tail`, `wc`, `sort`, `uniq`, `diff`, `cmp`, `sha256sum` and `echo`. Flags are restricted. Up to four pipeline stages are supported. Tool snapshots are limited to 1,500 text files and 16 MiB. Scripts have a 2 MiB input budget, no command-line arguments and a 15-second execution window. Scripts run in a disposable offline worker with no Android bridge. MicroPython is a subset of Python and the JS worker does not provide Node.js APIs.

## How it works

The APK contains local HTML, CSS and JavaScript for the interface, an Android activity and a Java adapter for the Codex app-server protocol over standard input and output. The main WebView loads only packaged content. The CLI starts as an app-private child process. Android Storage Access Framework grants access to the selected tree. The app declares internet access and optional camera permission for pairing. Project tools are registered with the CLI for folder chats, and bound to the active thread and turn. Utilities run from Android Toybox with validated arguments. Script execution uses the bundled [MicroPython WebAssembly port](https://github.com/micropython/micropython/tree/v1.29.0/ports/webassembly) and the device WebView. The build downloads and verifies the pinned MicroPython package and bundles its license.

The Android binaries come from the [Termux Codex package](https://github.com/termux/termux-packages/tree/master/packages/codex) and [OpenSSL package](https://github.com/termux/termux-packages/tree/master/packages/openssl). See [native.lock.json](native.lock.json) for exact versions, archive paths and SHA-256 checksums. The build downloads and verifies these archives on the build machine, then bundles only the standalone executable and two libraries. If the rolling repository no longer carries a version, set `CODEX_DEB_DIR` to a directory of the pinned archives with colons in filenames replaced by underscores.

## Building from source

These steps are for contributors. Users only need the release APK.

Use JDK 17, Python 3.11 or newer, Android SDK Platform 35 and Build Tools 35.0.0. Set `ANDROID_HOME` to the SDK, put the JDK on PATH and provide your own PKCS12 signing keystore with alias `studio`. The build reads the keystore path from `STUDIO_KEYSTORE` and its password from `STUDIO_STORE_PASS`. Use a secure local prompt or secret manager. Keep your signing materials out of the repository.

```sh
python build.py --arch arm64
python build.py --arch x64
```

The signed and verified APKs are written to `build/arm64/` and `build/x64/`. Downloaded packages are cached under `build/`. Use a clean build directory for releases.

## Testing

The separate emulator test build uses the same CLI with a loopback-only model provider. It has a different application ID and cannot sign in to a real account. Run `python test/provider.py` in a separate terminal, then use an isolated emulator. The example assumes a single connected emulator.

```sh
python build.py --arch x64 --fixture
adb -e reverse tcp:48261 tcp:48261
adb -e install -r build/x64-fixture/Studio-Test.apk
adb -e shell am start -n dev.codexstudio.android.fixture/dev.codexstudio.android.Studio
```

Send two messages. Check the Persian response, code export and model slider. Force-stop the fixture, launch it again, select the saved chat and verify both turns are present. Send a third message in the same chat and confirm the provider reports the selected effort and service tier.

For folder testing use a fresh copy of the sample in an emulator. Open it through the system picker, send “Fix”, approve the addition edit, approve three commands, approve creating the note and decline the final replacement with 42. Check the real files and the provider output. Never use a real project with the fixture. Run `adb -e reverse --remove tcp:48261` and stop the local provider when finished. To test the UI and worker install `playwright-core`, set `CHROME_BIN` to Chromium and run `node test/ui.mjs` and `node test/scripts.mjs` after building the fixture. The document provider tests run with `python test/project_tree.py`.

## Contributing

Pull requests against `mohamadkheiry/codex-android:main` are welcome. Describe the change, tested devices and limitations. Keep sign-in codes, API keys, account information and private files out of screenshots and reports.

To translate this README, add a link at the top and a new `<details>` section with a unique anchor before it. Set `lang` and `dir` for the translation, keep the commands and links in sync, and include a link back to `#english`.

This project uses the [Apache License 2.0](LICENSE). See [NOTICE](NOTICE) for attribution.

---

<a name="fa"></a>

<details>
<summary><strong>فارسی · برای خواندن راهنما این بخش را باز کنید</strong></summary>

<div dir="rtl" lang="fa">

## کدکس استودیو برای اندروید

این برنامهٔ مستقل ابزار خط فرمان کدکس را در APK دارد و آن را در فضای خصوصی برنامه اجرا می‌کند. می‌توانید با خود گوشی کار کنید.

[نسخه‌های اندروید](https://github.com/mohamadkheiry/codex-android/releases) · [نسخه‌های دسکتاپ](https://github.com/mohamadkheiry/codex/releases) · [راهنمای اتصال با QR](LINK-DEVICES.md)

**[فایل APK گوشی‌های ARM64](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.apk)** · [همان فایل در قالب ZIP](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.zip) · [فایل APK نسخهٔ x64 فقط برای دستگاه‌ها و شبیه‌سازهای x86-64](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-x64.apk)

[نصب‌کنندهٔ ویندوز x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-0.3.1-Setup-x64.exe) · [لینوکس x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Linux-0.3.1-x64.zip) · [وب محلی](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Web-0.3.1.zip)

توضیحات انتشار · [Android 0.7.0](https://github.com/mohamadkheiry/codex-android/releases/tag/v0.7.0) · [Studio 0.3.1](https://github.com/mohamadkheiry/codex/releases/tag/studio-v0.3.1)

### نصب روی گوشی

۱. برای گوشی اندرویدی با پردازندهٔ ۶۴ بیتی ARM فایل `Codex-Studio-0.7.0-arm64.apk` را دریافت کنید. به اندروید ۹ یا جدیدتر و Android System WebView به‌روز نیاز دارید. اگر دانلود مستقیم انجام نشد، فایل APK را از حالت فشردهٔ ZIP خارج کنید.

۲. پیش از نصب، منبع انتشار و مجموع کنترلی فایل را بررسی کنید. اندروید ممکن است اجازهٔ نصب از آن منبع را بخواهد. پس از نصب، **Codex Studio** را باز کنید.

۳. **Continue with ChatGPT** را بزنید. کد ورود را فقط در صفحهٔ رسمی ورود OpenAI وارد کنید و به برنامه برگردید. ورود با کد دستگاه باید برای حسابتان فعال باشد. می‌توانید با کلید API هم وارد شوید که هزینهٔ جداگانه دارد.

برای دریافت پاسخ به اینترنت و حساب دارای دسترسی نیاز دارید. برنامه مستقل از OpenAI است. محیط اجرا در بستهٔ نصب قرار دارد و نیازی به نصب Termux، رایانه، ترمینال، دانلود محیط اجرا یا تنظیم سرور ندارید.

### تغییر زبان

در صفحهٔ ورود یا در منوی حساب، فارسی، انگلیسی، عربی، ترکی، آلمانی یا فرانسوی را انتخاب کنید. در دسکتاپ و وب این گزینه در **تنظیمات ← زبان** است. پیوندهای بالای همین صفحه، زبان راهنما را عوض می‌کنند.

### [اتصال یک گفت‌وگو به دستگاه دوم](LINK-DEVICES.md)

**نسخهٔ عمومی اندروید فقط از اتصال دو دستگاه در یک شبکهٔ محلی پشتیبانی می‌کند. نشانی سرور خصوصی در این نسخه تنظیم نشده است.** برای اتصال اینترنتی، هر دو برنامه باید با نشانی [یک سرور واسط](https://github.com/mohamadkheiry/codex/tree/main/studio/relay) ساخته شوند.

۱. برای اتصال از دو شبکهٔ متفاوت، روی میزبان «اینترنت» را انتخاب کنید. برای اتصال مستقیم، هر دو دستگاه را به یک وای‌فای خصوصی وصل کنید و «شبکهٔ محلی» را بزنید. برنامه را روی میزبان باز نگه دارید و اجازه ندهید دستگاه به خواب برود. میزبان باید حساب فعال کدکس یا سرویس مدل تنظیم‌شده داشته باشد. مهمان می‌تواند بدون ورود به حساب متصل شود.

۲. روی میزبان گفت‌وگو را باز کنید. در دسکتاپ **Link devices** و در اندروید نماد QR را بزنید. عنوان گفت‌وگو و نشانی شبکه را بررسی کنید و **Log in on another device** را انتخاب کنید.

۳. روی دستگاه مهمان **Link another device** یا نماد QR را بزنید. با **Scan QR code** کد را اسکن کنید یا از **Open QR image** برای انتخاب تصویر استفاده کنید. عدد شش‌رقمی دو صفحه را مقایسه کنید. فقط اگر دستگاه را می‌شناسید و دو عدد یکسان‌اند، روی میزبان **Codes match · Allow** را بزنید.

۴. مهمان گزیده‌ای از حداکثر ۱۲ پیام اخیر و سپس پیام‌های تازهٔ همان گفت‌وگو را می‌بیند. پیش از اشتراک‌گذاری، متن و محتوای فایل‌ها را از نظر محرمانگی بررسی کنید. میزبان هر پیام پیشنهادی را تأیید یا رد می‌کند. مدل، پروژه، مجوزها و هزینه‌ها به حساب میزبان مربوط می‌شوند.

۵. روی میزبان **Disconnect device** را بزنید یا گفت‌وگو را روی دستگاه مهمان ببندید. با تغییر گفت‌وگو یا پروژه اتصال پایان می‌یابد. اگر ارتباط قطع شد، دوباره متصل شوید.

در کد محلی، نشانی و درگاه و در کد اینترنتی، شناسهٔ تصادفی اتصال قرار دارد. هر دو کد شامل دعوت‌نامهٔ یک‌بارمصرف و اثر انگشت گواهی موقت هستند. دستگاه مهمان گواهی TLS را با این اثر انگشت بررسی می‌کند. کد دو دقیقه و اتصال تأییدشده حداکثر ۳۰ دقیقه اعتبار دارد. کد را منتشر نکنید و برای دیگران نفرستید. اطلاعات ورود روی میزبان می‌ماند و مهمان به فایل‌ها دسترسی مستقیم ندارد.

فقط برنامه‌های دسکتاپ و اندروید استودیو از این اتصال پشتیبانی می‌کنند. نسخهٔ مرورگر و برنامه‌های رسمی کدکس نمی‌توانند به آن وصل شوند. در صورت بروز مشکل در اتصال محلی، جداسازی دستگاه‌ها در وای‌فای، رابط شبکه، VPN و دیوار آتش را بررسی کنید. از شبکهٔ عمومی و باز کردن درگاه رو به اینترنت پرهیز کنید.

اسکن روی دستگاه انجام می‌شود. دسترسی به دوربین اختیاری است و هنگام آغاز اسکن درخواست می‌شود. انتخاب تصویر به دوربین نیاز ندارد. کتابخانهٔ آمادهٔ QR و مجوزها در `assets` هستند. برای بازسازی فایل جاوااسکریپت آن، در پوشهٔ `qr` به‌ترتیب `npm ci` و `npm run build` را اجرا کنید.

### گفت‌وگو و حریم خصوصی

- می‌توانید پیام بفرستید، پاسخ را متوقف کنید، گفت‌وگوی اخیر را باز کنید یا چت تازه‌ای بسازید.
- روی نام مدل بزنید تا سطح استدلال را تغییر دهید. اگر مدل پشتیبانی کند، حالت **Fast** هم در دسترس است و ممکن است سهمیهٔ بیشتری مصرف کند.
- با **+** یک فایل متنی UTF-8 حداکثر ۱۲۰ کیلوبایتی انتخاب کنید. همراه پیام بعدی، محتوای فایل به مدل فرستاده می‌شود. با **Save** و انتخابگر اسناد اندروید، قطعه‌کد پاسخ را ذخیره کنید و پیش از استفاده آن را بررسی کنید.
- اطلاعات ورود و گفت‌وگوها در فضای خصوصی برنامه نگهداری می‌شوند. خروج از حساب، چت‌های محلی را پاک نمی‌کند. برای حذف آن‌ها، داده‌های برنامه را از تنظیمات اندروید پاک کنید. از کارهای ذخیره‌شده نسخهٔ پشتیبان داشته باشید.
- دسترسی پوشه ممکن است پس از اجرای دوبارهٔ برنامه حفظ شود. قطع دسترسی، پیام‌های قبلاً ارسال‌شده را حذف نمی‌کند. چت‌های پوشه‌ها جدا هستند و فقط متن گفت‌وگوی فعلی موقتاً با QR به اشتراک گذاشته می‌شود. بسته شدن برنامه در پس‌زمینه می‌تواند ادامهٔ پاسخ یا اتصال را متوقف کند.

### ویرایش پروژه و اجرای فرمان

۱. در صفحهٔ چت **Open project** را بزنید. پوشهٔ پروژه را انتخاب کنید و با **Use this folder** دسترسی بدهید. از این لحظه کدکس می‌تواند فایل‌های پشتیبانی‌شده در آن پوشه را بخواند و برای مدل ارسال کند. پوشه‌ای را انتخاب کنید که فایل محرمانه نداشته باشد.

۲. درخواستتان را بنویسید. برای نمونه اگر [پوشهٔ نمونهٔ این مخزن](sample) را انتخاب کرده‌اید بنویسید «تابع جمع را در `calc.py` بررسی و اصلاح کن. سپس `python test_calc.py` را اجرا کن و نتیجه را بگو.»

۳. در حالت پیش‌فرض، هر تغییر و فرمان را جداگانه بررسی و تأیید می‌کنید. برای ویرایش فایل اصلی **Apply edit** را بزنید. برای ساخت فایل جدید **Create file** و برای اجرای هر فرمان **Run command** را بزنید. **Decline** درخواست را رد می‌کند. خروجی فرمان را با لمس سطر آن ببینید.

۴. از دکمهٔ سپر، پوشه را عوض کنید یا با **Disconnect folder** دسترسی را قطع کنید. گفت‌وگوهای هر پوشه جدا هستند. دکمهٔ **+** همچنان برای پیوست یک فایل و **Save** برای ذخیرهٔ دستی کد در دسترس است.

نسخهٔ 0.7.0 اندروید (شمارهٔ ساخت ۸) گزینهٔ **دسترسی کامل** را دارد. بعد از انتخاب پوشه، روی نماد سپر بزنید تا **پروژه و دسترسی‌ها** باز شود. حالت پیش‌فرض **هر بار بپرس** را به **دسترسی کامل** تغییر دهید و یک بار در پنجرهٔ اندروید تأیید کنید. از آن پس کدکس بدون تأیید دوباره، فایل‌ها را در پوشهٔ اصلی می‌سازد و ویرایش می‌کند و فرمان‌های پشتیبانی‌شده را روی نسخه‌های موقت اجرا می‌کند.

این تنظیم فقط در حافظهٔ برنامه می‌ماند و در همهٔ گفت‌وگوهای محلی همان پوشه فعال است. برای خاموش کردن آن **هر بار بپرس** را انتخاب کنید. با انتخاب پوشه یا قطع دسترسی به آن، اجرای دوبارهٔ برنامه، خروج از حساب یا شروع اتصال با QR در نقش میزبان یا مهمان، برنامه به حالت پیش‌فرض برمی‌گردد. مهمان دسترسی بیشتری نمی‌گیرد و به مجوز تازه‌ای از اندروید نیاز نیست.

آزمون نمونه عمداً قبل از اصلاح تابع جمع شکست می‌خورد. کدکس از ابزارهای سرور برنامه برای دیدن فهرست، خواندن، ایجاد و ویرایش فایل استفاده می‌کند. اگر محتوا در زمان بازبینی تغییر کند، برنامه خواندن دوباره را درخواست می‌کند. پس از نوشتن، محتوا دوباره خوانده و بررسی می‌شود. بازیابی در صورت خطا به سرویس اسناد اندروید بستگی دارد. نسخهٔ پشتیبان نگه دارید.

فایل‌های دودویی، متن‌های UTF-8 بزرگ‌تر از ۲۵۶ کیبی‌بایت، فایل‌های متداول اطلاعات محرمانه و بعضی پوشه‌های تولیدشده کنار گذاشته می‌شوند. این محدودیت‌ها همهٔ اطلاعات محرمانه را شناسایی نمی‌کنند.

هر فرمان یک بار روی نسخهٔ موقت تازه‌ای از فایل‌ها اجرا می‌شود. نتیجه در گفت‌وگو نمایش داده شده و برای کدکس ارسال می‌شود. داده‌های پروژه و خروجی فرمان را پیش از اعتماد به آن‌ها بررسی کنید. تغییرات اسکریپت به پوشهٔ اصلی برنمی‌گردد. فقط ابزارهای ویرایش فایل روی پروژهٔ اصلی می‌نویسند. اجرای آزادانهٔ شِل، دسترسی روت، کلاینت Git، نصب بسته، ابزار کامل ساخت برنامه‌های بومی یا دسترسی نامحدود به گوشی پشتیبانی نمی‌شود.

| ابزار | مثال |
| --- | --- |
| ابزارهای اندروید | `ls -la`، `grep -n return calc.py`، `find . -type f -name '*.py' \| wc -l`، `diff -u a.txt b.txt` |
| MicroPython | `python test_calc.py` با امکان استفاده از ماژول‌های محلی سازگار |
| جاوااسکریپت | `js test.js` با خروجی کنسول و وارد کردن فایل‌های نسبی CommonJS |

فرمان‌های پشتیبانی‌شدهٔ اندروید عبارت‌اند از `pwd`، `ls`، `find`، `cat`، `grep`، `head`، `tail`، `wc`، `sort`، `uniq`، `diff`، `cmp`، `sha256sum` و `echo`. گزینه‌های هر دستور محدودند و می‌توانید حداکثر چهار فرمان را با `|` به هم وصل کنید.

نسخهٔ موقت پروژه حداکثر ۱۵۰۰ فایل متنی و ۱۶ میبی‌بایت است. برای اسکریپت‌ها حداکثر ۲ میبی‌بایت ورودی و ۱۵ ثانیه زمان اجرا در نظر گرفته شده است. آرگومان خط فرمان پشتیبانی نمی‌شود. اسکریپت در محیط موقت آفلاین و بدون پل ارتباطی با اندروید اجرا می‌شود. MicroPython بخشی از قابلیت‌های پایتون را دارد و محیط جاوااسکریپت، APIهای Node.js را ارائه نمی‌کند.

### ساختار برنامه

بستهٔ نصب شامل رابط محلی HTML،‏ CSS و جاوااسکریپت، یک Activity اندروید و کد جاوا برای ارتباط با سرور کدکس از طریق ورودی و خروجی استاندارد است. WebView اصلی فقط محتوای داخل بسته را بارگیری می‌کند. ابزار خط فرمان در فرایند فرزند خصوصی برنامه اجرا می‌شود. اندروید از طریق Storage Access Framework دسترسی به پوشهٔ انتخابی را می‌دهد. برنامه مجوز اینترنت و دسترسی اختیاری به دوربین برای اتصال دستگاه‌ها را درخواست می‌کند.

ابزارهای پروژه برای چت‌های پوشه در کدکس ثبت می‌شوند و فقط در همان گفت‌وگو و نوبت فعال کار می‌کنند. ابزارهای Android Toybox با آرگومان‌های بررسی‌شده اجرا می‌شوند. اسکریپت‌ها با [نسخهٔ WebAssembly از MicroPython](https://github.com/micropython/micropython/tree/v1.29.0/ports/webassembly) و WebView دستگاه اجرا می‌شوند. هنگام ساخت، نسخهٔ مشخص MicroPython دانلود و بررسی می‌شود و مجوز آن در بسته قرار می‌گیرد.

فایل‌های اجرایی از بسته‌های [کدکس](https://github.com/termux/termux-packages/tree/master/packages/codex) و [OpenSSL](https://github.com/termux/termux-packages/tree/master/packages/openssl) پروژهٔ Termux می‌آیند. نسخه‌ها، مسیر آرشیوها و مجموع‌های کنترلی SHA-256 در [native.lock.json](native.lock.json) هستند. در رایانهٔ سازنده آرشیوها دانلود و بررسی می‌شوند و فقط فایل اجرایی و دو کتابخانه از آن‌ها به APK اضافه می‌شوند. اگر نسخه‌ای از مخزن حذف شده است، در نام آرشیوها به‌جای دونقطه از زیرخط استفاده کنید و `CODEX_DEB_DIR` را روی پوشهٔ آرشیوهای همان نسخه تنظیم کنید.

### ساخت از سورس

این مراحل برای توسعه‌دهندگان است. کاربران فقط به APK نیاز دارند. از JDK نسخهٔ ۱۷، پایتون ۳٫۱۱ یا جدیدتر، Android SDK Platform 35 و Build Tools نسخهٔ ۳۵٫۰٫۰ استفاده کنید. مسیر SDK را در `ANDROID_HOME` و JDK را در PATH قرار دهید.

یک مخزن کلید امضای PKCS12 با نام مستعار `studio` آماده کنید. مسیر آن با `STUDIO_KEYSTORE` و رمز آن با `STUDIO_STORE_PASS` خوانده می‌شود. از ورودی محلی امن یا مدیر رمز استفاده کنید و اطلاعات امضا را در مخزن قرار ندهید.

<div dir="ltr">

```sh
python build.py --arch arm64
python build.py --arch x64
```

</div>

برنامه‌های امضاشده و بررسی‌شده در `build/arm64/` و `build/x64/` قرار می‌گیرند. بسته‌های دانلودشده در `build/` نگهداری می‌شوند. برای انتشار، از پوشهٔ ساخت تمیز استفاده کنید.

### آزمون

نسخهٔ ویژهٔ شبیه‌ساز از همان ابزار خط فرمان و یک سرویس پاسخ آزمایشی روی رایانهٔ محلی استفاده می‌کند. شناسهٔ برنامه متفاوت است و امکان ورود به حساب واقعی ندارد. در یک ترمینال جداگانه `python test/provider.py` را اجرا کنید. در این مثال فقط یک شبیه‌ساز مجزا متصل است.

<div dir="ltr">

```sh
python build.py --arch x64 --fixture
adb -e reverse tcp:48261 tcp:48261
adb -e install -r build/x64-fixture/Studio-Test.apk
adb -e shell am start -n dev.codexstudio.android.fixture/dev.codexstudio.android.Studio
```

</div>

دو پیام بفرستید و پاسخ فارسی، ذخیرهٔ کد و نوار لغزندهٔ مدل را بررسی کنید. برنامهٔ آزمایشی را به‌طور کامل متوقف و دوباره اجرا کنید. چت ذخیره‌شده را باز و وجود هر دو پیام را بررسی کنید. بعد از پیام سوم در همان چت، سطح استدلال و نوع سرویس دریافتی را در سرویس آزمایشی کنترل کنید.

برای آزمون پوشه فقط از کپی تازهٔ پروژهٔ نمونه در شبیه‌ساز استفاده کنید. آن را با انتخابگر سیستم باز کنید و پیام `Fix` بفرستید. اصلاح جمع، سه فرمان و ایجاد یادداشت را تأیید کنید. پیشنهاد آخر برای جایگزینی با ۴۲ را رد کنید. فایل‌ها و خروجی سرویس آزمایشی را بررسی کنید. هرگز پروژهٔ واقعی را در این آزمون به کار نبرید. در پایان `adb -e reverse --remove tcp:48261` را اجرا و سرویس را متوقف کنید.

پس از ساخت نسخهٔ آزمایشی، برای آزمون رابط و محیط اجرای اسکریپت، `playwright-core` را نصب و مسیر Chromium را در `CHROME_BIN` بگذارید. `node test/ui.mjs` و `node test/scripts.mjs` را اجرا کنید. آزمون سرویس اسناد با `python test/project_tree.py` اجرا می‌شود.

### مشارکت و مجوز

می‌توانید برای `mohamadkheiry/codex-android:main` درخواست ادغام بفرستید. توضیح تغییر، دستگاه‌های آزمایش‌شده و محدودیت‌ها را بنویسید. کد ورود، کلید API، اطلاعات حساب و فایل‌های خصوصی را در تصویر یا گزارش قرار ندهید.

برای افزودن زبان به همین راهنما، پیوند آن را در بالای فایل بگذارید و یک بخش `<details>` با نشانهٔ پیوند یکتا پیش از آن بسازید. زبان و جهت متن را با `lang` و `dir` مشخص کنید. فرمان‌ها و پیوندها را همگام نگه دارید و پیوند بازگشت به `#english` را هم اضافه کنید.

پروژه با [مجوز Apache 2.0](LICENSE) منتشر می‌شود. مشخصات آثار و پدیدآورندگان در [NOTICE](NOTICE) آمده است.

[↑ بازگشت به متن انگلیسی](#english)

</div>

</details>

<a name="ar"></a>

<details>
<summary><strong>العربية · افتح الدليل بالعربية</strong></summary>

<div dir="rtl" lang="ar">

## كدكس ستوديو لأندرويد

تطبيق مستقل يتضمن Codex CLI داخل حزمة APK ويشغّله في مساحة التطبيق الخاصة. يمكنك العمل من هاتفك وحده.

[إصدارات أندرويد](https://github.com/mohamadkheiry/codex-android/releases) · [إصدارات سطح المكتب والويب](https://github.com/mohamadkheiry/codex/releases) · [دليل الربط برمز QR](LINK-DEVICES.md)

**[ملف APK لهواتف ARM64](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.apk)** · [الملف نفسه بصيغة ZIP](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.zip) · [ملف APK لإصدار x64 لأجهزة x86-64 ومحاكياتها فقط](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-x64.apk)

[مثبّت ويندوز x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-0.3.1-Setup-x64.exe) · [لينكس x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Linux-0.3.1-x64.zip) · [الويب المحلي](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Web-0.3.1.zip)

ملاحظات الإصدار · [Android 0.7.0](https://github.com/mohamadkheiry/codex-android/releases/tag/v0.7.0) · [Studio 0.3.1](https://github.com/mohamadkheiry/codex/releases/tag/studio-v0.3.1)

### التثبيت

١. نزّل `Codex-Studio-0.7.0-arm64.apk` لهاتف بمعالج ARM ‏64 بت. تحتاج إلى أندرويد 9 أو أحدث وإصدار حديث من Android System WebView. إذا تعذّر تنزيل ملف APK مباشرة، فاستخرجه من ملف ZIP.

٢. تحقق من مصدر الإصدار والمجموع الاختباري للملف قبل التثبيت. قد يطلب أندرويد السماح بالتثبيت من مصدر التنزيل. ثبّت الحزمة وافتح **Codex Studio**.

٣. اختر **Continue with ChatGPT**. أدخل الرمز الظاهر في صفحة تسجيل الدخول الرسمية فقط ثم عُد إلى Studio. يجب أن يدعم حسابك تسجيل الدخول برمز الجهاز. يمكنك استخدام مفتاح OpenAI API بتكلفة منفصلة.

يتطلب الحصول على إجابات اتصالًا بالإنترنت وحسابًا مؤهلًا. يشمل التطبيق بيئة التشغيل. لا تحتاج لتثبيت Termux أو ربط حاسوب أو استعمال الطرفية أو ضبط خادم. هذا المشروع مستقل عن OpenAI.

### تغيير اللغة

اختر **الإعدادات ← اللغة** في نسخة سطح المكتب أو الويب. على أندرويد، اختر اللغة قبل تسجيل الدخول أو من قائمة الحساب. اللغات المتاحة هي العربية والفارسية والإنجليزية والتركية والألمانية والفرنسية. لتغيير لغة هذا الدليل استخدم الروابط في أعلاه.

### [ربط محادثة بجهاز آخر](LINK-DEVICES.md)

**يدعم إصدار أندرويد العام الاقتران على الشبكة المحلية نفسها فقط. لم يُضبط فيه أي خادم وسيط خاص.** يتطلب الربط عبر الإنترنت بناء التطبيقين بعنوان [الخادم الوسيط نفسه](https://github.com/mohamadkheiry/codex/tree/main/studio/relay).

١. عند استخدام شبكتين مختلفتين اختر «الإنترنت» على الجهاز المضيف. للربط المباشر اختر «الشبكة المحلية» واتصل بالشبكة الخاصة نفسها. أبقِ Studio مفتوحًا ولا تدع الجهاز المضيف يدخل وضع السكون. يحتاج المضيف إلى تسجيل دخول صالح في كدكس أو مزوّد نموذج مُعدّ مسبقًا. يستطيع الضيف الانضمام من دون حساب.

٢. افتح المحادثة على المضيف. اختر **Link devices** على سطح المكتب أو اضغط رمز QR على أندرويد. تحقّق من اسم المحادثة ومحوّل الشبكة ثم اختر **Log in on another device**.

٣. على جهاز الضيف، اختر **Link another device** أو رمز QR ثم **Scan QR code** أو **Open QR image**. قارن الأرقام الستة على الشاشتين. لا تضغط **Codes match · Allow** على المضيف إلا إذا كنت تعرف الجهاز وتطابق الرقمان.

٤. يرى الضيف مقتطفات من آخر ١٢ رسالة على الأكثر ثم الرسائل الجديدة في المحادثة. راجع النصوص ومحتوى الملفات قبل المشاركة. للمضيف قبول كل رسالة يقترحها الضيف أو رفضها. يُستخدم نموذج المضيف ومشروعه وصلاحياته، وتُحتسب التكلفة على حسابه.

٥. اختر **Disconnect device** على المضيف أو أغلق المحادثة على جهاز الضيف. ينتهي الاتصال عند تغيير المحادثة أو المشروع. أعد الربط عند انقطاع الاتصال.

يحمل الرمز المحلي عنوانًا ومنفذًا ويحمل رمز الإنترنت معرّفًا عشوائيًا. يحتوي كلاهما على دعوة لمرة واحدة وبصمة شهادة مؤقتة. يتحقّق جهاز الضيف من شهادة TLS بمطابقتها مع البصمة. تنتهي الدعوة بعد دقيقتين ويستمر الاتصال المؤكَّد ٣٠ دقيقة كحد أقصى. لا تنشر الرمز ولا ترسله إلى أحد. تبقى بيانات الدخول على المضيف ولا يحصل الضيف على وصول مباشر إلى الملفات.

يتوفر الربط بين تطبيقي Studio لسطح المكتب وأندرويد فقط. لا تدعمه نسخة الويب ولا تطبيقات كدكس الرسمية. عند تعذّر الربط المحلي، افحص عزل الأجهزة على شبكة Wi-Fi والمحوّل المختار وVPN وجدار الحماية. تجنب الشبكات العامة وإعادة توجيه المنافذ.

يعمل قارئ QR محليًا. إذن الكاميرا اختياري ويُطلب عند بدء المسح. يعمل منتقي الصور من دونه. توجد المكتبة الجاهزة وإشعارات ترخيصها في `assets`. لإعادة بناء شيفرة JavaScript نفّذ `npm ci` ثم `npm run build` في مجلد `qr`.

### المحادثات والخصوصية

- أرسل رسالة أو أوقف الرد أو افتح محادثة حديثة أو ابدأ محادثة جديدة. اضغط اسم النموذج لتغيير مستوى الاستدلال أو تشغيل **Fast** عند توفره. قد يزيد الوضع السريع استهلاك الحصة.
- أرفق باستخدام زر **+** ملفًا نصيًا واحدًا بترميز UTF-8 وحجم لا يتجاوز ١٢٠ كيلوبايت. يُرسل محتواه إلى النموذج مع الرسالة التالية. اختر **Save** لحفظ شيفرة الإجابة عبر منتقي مستندات أندرويد. راجعها قبل الاستخدام.
- تُحفظ المحادثات وبيانات اعتماد CLI في مساحة التطبيق الخاصة. لا يمحو تسجيل الخروج محادثات الجهاز. لحذفها امسح بيانات التطبيق من إعدادات أندرويد. احتفظ بنسخة من عملك المُصدّر.
- قد يتذكر أندرويد إذن المجلد بعد إعادة التشغيل. إلغاء الإذن لا يحذف الرسائل المرسلة سابقًا. لكل مجلد سجل مستقل. يشارك QR نص المحادثة الحالية مؤقتًا. قد تتوقف الإجابة أو ينقطع الربط إذا أغلق النظام التطبيق في الخلفية.

### تعديل مشروع وتشغيل الأوامر

١. اختر **Open project** وحدّد مجلد المشروع في منتقي أندرويد واضغط **Use this folder**. يستطيع كدكس قراءة الملفات المسموح بها وإرسال محتواها إلى النموذج. اختر مجلدًا موثوقًا خاليًا من المعلومات السرية.

٢. جرّب [المشروع النموذجي](sample). اطلب من كدكس إصلاح خطأ الجمع في `calc.py` ثم تشغيل `python test_calc.py`. يفشل الاختبار عمدًا قبل الإصلاح.

٣. في الوضع الافتراضي، راجع كل تعديل وأمر قبل الموافقة عليه. اختر **Apply edit** لتحديث الملف الأصلي أو **Create file** لإنشاء ملف أو **Run command** لتنفيذ أمر واحد. اختر **Decline** للرفض. اضغط سطر الأمر لعرض المخرجات.

٤. استخدم رمز الدرع لتغيير المجلد أو **Disconnect folder** لإلغاء الإذن.

يتضمن إصدار أندرويد 0.7.0 (البناء ٨) خيار **وصول كامل**. بعد اختيار المجلد، اضغط على رمز الدرع لفتح **المشروع والأذونات**. غيّر الخيار الافتراضي **اسأل في كل مرة** إلى **وصول كامل** وأكّد مرة واحدة في نافذة أندرويد. بعدها ينشئ كدكس الملفات ويعدّلها في المجلد الأصلي ويشغّل الأوامر المدعومة على نسخ مؤقتة دون طلب موافقة أخرى.

يبقى هذا الإعداد في الذاكرة فقط ويشمل كل المحادثات المحلية للمجلد المحدد وحده. لإيقافه، اختر **اسأل في كل مرة**. يعود التطبيق إلى الوضع الافتراضي عند اختيار مجلد أو فصله، أو إعادة تشغيل التطبيق، أو تسجيل الخروج، أو بدء محادثة عبر QR أو الانضمام إليها. لا يحصل الضيف على صلاحيات إضافية ولا يحتاج التطبيق إلى أذونات أندرويد جديدة.

تعرض أدوات خادم التطبيق الملفات وتقرأها وتنشئها وتعدّلها عبر CLI. إذا تغيّر الملف أثناء المراجعة يطلب التطبيق قراءته من جديد. بعد الكتابة يتحقق التطبيق من المحتوى بإعادة القراءة. الاسترداد عند الخطأ يعتمد على مزوّد المستندات، فاحتفظ بنسخ احتياطية. تُستبعد الملفات الثنائية وملفات UTF-8 الأكبر من ٢٥٦ كيبيبايت والملفات السرية الشائعة وبعض المجلدات المنشأة تلقائيًا. لا تكشف هذه القواعد كل الأسرار.

يعمل كل أمر مرة واحدة على نسخة مؤقتة جديدة. تظهر النتيجة في المحادثة وتُعاد إلى كدكس. تعامل بحذر مع المخرجات وبيانات المشروع. لا تعود تغييرات البرامج النصية إلى المشروع الأصلي. لا تكتب فيه سوى أدوات الملفات. لا تتوفر صلاحيات الجذر أو صدفة أوامر عامة أو أداة Git أو تثبيت حزم أو سلسلة بناء للتطبيقات الأصلية أو وصول غير مقيّد للجهاز.

| الأداة | أمثلة |
| --- | --- |
| أدوات أندرويد | `ls -la`, `grep -n return calc.py`, `find . -type f -name '*.py' \| wc -l`, `diff -u a.txt b.txt` |
| MicroPython | `python test_calc.py` لتشغيل برنامج متوافق يستورد وحدات محلية |
| JavaScript | `js test.js` لتشغيل شيفرة بمخرجات طرفية واستيراد CommonJS نسبي |

**أوامر أندرويد المتاحة**

`pwd`, `ls`, `find`, `cat`, `grep`, `head`, `tail`, `wc`, `sort`, `uniq`, `diff`, `cmp`, `sha256sum`, `echo`

الخيارات محدودة ويمكن وصل أربع مراحل على الأكثر. حد النسخة المؤقتة ١٥٠٠ ملف نصي و١٦ ميبيبايت. تقبل البرامج النصية حتى ٢ ميبيبايت من المدخلات دون وسائط سطر أوامر ولمدة ١٥ ثانية. تعمل في بيئة مؤقتة معزولة عن الشبكة بلا جسر إلى أندرويد. يدعم MicroPython جزءًا من Python ولا توفّر بيئة JavaScript واجهات Node.js.

### آلية العمل

يضم APK واجهة محلية مبنية بـ HTML وCSS وJavaScript، ونشاط أندرويد ومحوّل Java لبروتوكول خادم كدكس عبر الإدخال والإخراج القياسيين. لا يحمّل WebView الرئيسي إلا ملفات الحزمة. تعمل CLI كعملية فرعية خاصة بالتطبيق. يتيح Storage Access Framework الوصول إلى المجلد المختار. يطلب التطبيق إذن الإنترنت وإذن الكاميرا الاختياري للربط.

يسجّل التطبيق أدوات المشروع في CLI لمحادثات المجلد ويربطها بالمحادثة والطلب النشطين. تعمل أدوات Android Toybox بعد التحقق من الوسائط. تستخدم البرامج [نسخة MicroPython المخصصة لـ WebAssembly](https://github.com/micropython/micropython/tree/v1.29.0/ports/webassembly) وWebView الجهاز. عند البناء تُنزّل الحزمة المحددة وتُفحص ويُضمّن ترخيصها.

تأتي الملفات الأصلية من حزمتي Termux [لكدكس](https://github.com/termux/termux-packages/tree/master/packages/codex) و[OpenSSL](https://github.com/termux/termux-packages/tree/master/packages/openssl). يحتوي [native.lock.json](native.lock.json) على الإصدارات ومسارات الأرشيف وقيم SHA-256. ينزّل جهاز البناء هذه الملفات ويفحصها ويأخذ منها الملف التنفيذي ومكتبتين فقط. إذا حُذفت نسخة من المستودع، عيّن `CODEX_DEB_DIR` إلى مجلد الأرشيفات المطابقة مع استبدال النقطتين الرأسيتين بشرطة سفلية في أسماء الملفات.

### البناء من المصدر

يحتاج المستخدم إلى APK فقط. للمساهمة استخدم JDK 17 وPython 3.11 أو أحدث وAndroid SDK Platform 35 وBuild Tools 35.0.0. حدّد مسار SDK في `ANDROID_HOME` وأضف JDK إلى PATH. وفّر مخزن توقيع PKCS12 خاصًا بك باسم مستعار `studio`. يقرأ البناء مساره من `STUDIO_KEYSTORE` وكلمة مروره من `STUDIO_STORE_PASS`. استخدم إدخالًا محليًا آمنًا أو مدير أسرار وأبقِ مواد التوقيع خارج المستودع.

<div dir="ltr">

```sh
python build.py --arch arm64
python build.py --arch x64
```

</div>

توجد ملفات APK الموقّعة والمفحوصة في `build/arm64/` و`build/x64/`. تُحفظ التنزيلات مؤقتًا في `build/`. استخدم مجلد بناء نظيفًا للإصدار.

### الاختبار

نسخة المحاكي لها معرّف تطبيق منفصل وتستخدم CLI نفسها مع مزوّد تجريبي محلي فقط. لا تسمح بتسجيل الدخول إلى حساب حقيقي. شغّل `python test/provider.py` في طرفية مستقلة مع محاكي اختبار معزول واحد متصل.

<div dir="ltr">

```sh
python build.py --arch x64 --fixture
adb -e reverse tcp:48261 tcp:48261
adb -e install -r build/x64-fixture/Studio-Test.apk
adb -e shell am start -n dev.codexstudio.android.fixture/dev.codexstudio.android.Studio
```

</div>

أرسل رسالتين وتحقق من الرد الفارسي وتصدير الشيفرة وشريط النموذج. أوقف التطبيق التجريبي قسريًا وأعد فتحه. اختر المحادثة المحفوظة وتحقق من وجود الرسالتين. أرسل رسالة ثالثة وتحقق من مستوى الاستدلال وفئة الخدمة في سجل المزوّد.

لا تستخدم مشروعًا حقيقيًا. افتح نسخة جديدة من المثال عبر منتقي النظام وأرسل `Fix`. وافق على إصلاح الجمع وثلاثة أوامر وإنشاء الملاحظة وارفض الاستبدال الأخير بالقيمة ٤٢. افحص الملفات الفعلية ومخرجات المزوّد. عند الانتهاء نفّذ `adb -e reverse --remove tcp:48261` وأوقف المزوّد المحلي.

لاختبار الواجهة وبيئة التنفيذ بعد بناء النسخة التجريبية، ثبّت `playwright-core` وعيّن `CHROME_BIN` إلى Chromium وشغّل `node test/ui.mjs` و`node test/scripts.mjs`. اختبر مزوّد المستندات عبر `python test/project_tree.py`.

### المساهمة والترجمة

نرحّب بطلبات الدمج في `mohamadkheiry/codex-android:main`. اشرح التغيير والأجهزة المختبرة والقيود. لا تُظهر رموز الدخول أو مفاتيح API أو معلومات الحساب أو الملفات الخاصة في اللقطات والتقارير.

لإضافة لغة إلى هذا الملف، ضع رابطًا في الأعلى ثم أضف قسمًا جديدًا بعنصر `<details>` تسبقه علامة انتقال فريدة. عيّن `lang` و`dir` بما يلائم اللغة، وراجِع الأوامر والروابط عند كل تحديث وأضف رابط عودة إلى `#english`.

يخضع المشروع [لترخيص Apache 2.0](LICENSE). راجع [NOTICE](NOTICE) لنسب الأعمال إلى أصحابها.

[↑ العودة إلى النسخة الإنجليزية](#english)

</div>

</details>

<a name="tr"></a>

<details>
<summary><strong>Türkçe · Türkçe kılavuzu aç</strong></summary>

<div dir="ltr" lang="tr">

## Android için Codex Studio

Bu bağımsız Android uygulaması Codex CLI’ı APK içinde sunar ve kendi özel alanında çalıştırır. Yalnızca telefonunuzla çalışabilirsiniz.

[Android sürümleri](https://github.com/mohamadkheiry/codex-android/releases) · [Masaüstü ve web sürümleri](https://github.com/mohamadkheiry/codex/releases) · [QR ile bağlantı kılavuzu](LINK-DEVICES.md)

**[Telefon için APK · ARM64](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.apk)** · [Aynı APK’nın ZIP dosyası](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.zip) · [x64 APK · Yalnızca x86-64 cihazlar ve emülatörler](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-x64.apk)

[Windows yükleyicisi (x64)](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-0.3.1-Setup-x64.exe) · [Linux x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Linux-0.3.1-x64.zip) · [Yerel web](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Web-0.3.1.zip)

Sürüm notları · [Android 0.7.0](https://github.com/mohamadkheiry/codex-android/releases/tag/v0.7.0) · [Studio 0.3.1](https://github.com/mohamadkheiry/codex/releases/tag/studio-v0.3.1)

### Kurulum

1. 64 bit ARM işlemcili telefon için `Codex-Studio-0.7.0-arm64.apk` dosyasını indirin. Android 9 veya üzeri ve güncel Android System WebView gerekir. APK indirilemezse ZIP dosyasındaki APK’yı çıkarın.
2. Kurulumdan önce sürümü ve dosyanın sağlama toplamını kontrol edin. Android, indirme kaynağından uygulama yüklemek için izin isteyebilir. APK’yı yükleyip **Codex Studio** uygulamasını açın.
3. **Continue with ChatGPT** seçeneğine dokunun. Kodu yalnızca resmî oturum açma sayfasına girip Studio’ya geri dönün. Hesabınız cihaz koduyla oturum açmayı desteklemelidir. Ayrıca ayrı ücretlendirilen bir OpenAI API anahtarı kullanabilirsiniz.

Model yanıtları için internet bağlantısı ve erişime uygun bir hesap gerekir. Çalışma ortamı APK’ya dâhildir. Termux kurmanız, bilgisayara bağlanmanız, terminal kullanmanız veya sunucu ayarlamanız gerekmez. Bu topluluk projesi OpenAI’dan bağımsızdır.

### Dil seçimi

Masaüstünde veya web’de **Ayarlar → Dil** yolunu izleyin. Android’de oturum açmadan önce veya hesap menüsünden dil seçebilirsiniz. İngilizce, Farsça, Arapça, Türkçe, Almanca ve Fransızca desteklenir. Bu kılavuzun dilini sayfanın başındaki bağlantılarla değiştirebilirsiniz.

### [Bir sohbeti başka bir cihaza bağlama](LINK-DEVICES.md)

**Herkese açık Android sürümü yalnızca aynı yerel ağda eşleştirmeyi destekler. Bu sürümde özel bir aktarma sunucusu tanımlı değildir.** İnternet için iki uygulama [aynı aktarma sunucusuyla](https://github.com/mohamadkheiry/codex/tree/main/studio/relay) derlenmelidir.

1. Farklı ağlarda ana cihazda **İnternet** seçeneğini kullanın. Doğrudan bağlantı için aynı özel Wi-Fi ağına bağlanıp **Yerel ağ** seçeneğini seçin. Ana cihazı uyanık, Studio’yu açık tutun. Ana cihazda Codex oturumu açık veya model sağlayıcısı yapılandırılmış olmalıdır. Konuk oturum açmadan katılabilir.
2. Ana cihazda bir sohbet açın. Masaüstünde **Link devices** seçeneğine, Android’de QR simgesine dokunun. Sohbeti ve ağ bağdaştırıcısını kontrol edin. **Log in on another device** seçeneğini seçin.
3. Konuk cihazda **Link another device** seçeneğine veya QR simgesine, ardından **Scan QR code** ya da **Open QR image** seçeneğine dokunun. İki ekrandaki altı basamağı karşılaştırın. Yalnızca tanıdığınız bir cihazsa ve kodlar aynıysa ana cihazda **Codes match · Allow** düğmesine basın.
4. Konuk son 12 iletiden kısa alıntılar ve ardından bu sohbetin yeni iletilerini görür. Paylaşmadan önce özel metinleri ve dosya içeriklerini kontrol edin. Ana cihazdaki kullanıcı her öneriyi ayrı ayrı onaylar veya reddeder. Ana cihazın modeli, projesi ve izinleri kullanılır. Ücretler ana hesaba yansır.
5. Ana cihazda **Disconnect device** seçeneğini kullanın veya konuk cihazdaki sohbeti kapatın. Sohbeti ya da projeyi değiştirmek bağlantıyı sonlandırır. Bağlantı kesilirse yeniden eşleştirin.

Yerel QR kodunda adres ve bağlantı noktası, İnternet kodunda rastgele bir oda kimliği bulunur. İkisi de tek kullanımlık davet ve geçici sertifikanın parmak izini içerir. Konuk bu parmak iziyle TLS sertifikasını doğrular. Davet iki dakika, onaylanan bağlantı en fazla 30 dakika geçerlidir. Kodu yayımlamayın veya başkasına iletmeyin. Oturum bilgileri ana cihazda kalır. Konuk dosyalara doğrudan erişemez.

Yalnızca Studio’nun masaüstü ve Android uygulamaları eşleştirilebilir. Tarayıcı sürümü ve resmî Codex uygulamaları bu bağlantıya katılamaz. Sorun çıkarsa Wi-Fi istemci yalıtımını, ağ bağdaştırıcısını, VPN ve güvenlik duvarını kontrol edin. Genel ağlardan ve bağlantı noktası yönlendirmeden kaçının.

QR kodu cihazda taranır. Kamera izni isteğe bağlıdır ve tarama sırasında istenir. Resim seçiciyi kamera izni olmadan kullanabilirsiniz. Hazır QR kitaplığı ve lisans bildirimleri `assets` dizinindedir. JavaScript dosyasını yeniden oluşturmak için `qr` dizininde `npm ci` ve `npm run build` çalıştırın.

### Sohbetler ve gizlilik

- İleti gönderin, yanıtı durdurun, son sohbetlerden birini açın veya yeni bir sohbet başlatın. Akıl yürütme düzeyini değiştirmek ya da destekleniyorsa **Fast** moduna geçmek için modele dokunun. Hızlı mod daha fazla kota kullanabilir.
- **+** ile en fazla 120 KB boyutunda tek bir UTF-8 metin dosyası ekleyin. İçeriği sonraki iletiyle birlikte modele gönderilir. Yanıttaki kodu **Save** ve Android belge seçicisiyle kaydedin. Kullanmadan önce kodu inceleyin.
- Sohbetler ve CLI kimlik bilgileri uygulamanın özel alanında tutulur. Oturumu kapatınca yerel sohbetler kalır. Silmek için Android ayarlarından uygulama verilerini temizleyin. Dışa aktardığınız çalışmaların bir kopyasını saklayın.
- Android klasör iznini sonraki açılışlarda hatırlayabilir. İzni geri almak önceden paylaşılan iletileri silmez. Her klasörün sohbetleri ayrıdır. QR bağlantısı geçici olarak yalnızca geçerli sohbetin metnini paylaşır. Android uygulamayı arka planda kapatırsa yanıt veya bağlantı kesilebilir.

### Proje düzenleme ve komut çalıştırma

1. **Open project** seçeneğine dokunun. Android belge seçicisinde proje klasörünü seçip **Use this folder** ile izin verin. Codex desteklenen dosyaları okuyup içeriklerini modele gönderebilir. Gizli bilgi içermeyen güvenilir bir klasör seçin.
2. [Örnek projeyi](sample) deneyin. Codex’ten `calc.py` dosyasındaki toplama hatasını düzeltmesini ve `python test_calc.py` çalıştırmasını isteyin. Örnek test, düzeltmeden önce bilerek başarısız olur.
3. Varsayılan modda her değişikliği ve komutu ayrı ayrı inceleyip onaylayın. Asıl dosyayı güncellemek için **Apply edit**, dosya oluşturmak için **Create file**, bir komutu çalıştırmak için **Run command** seçin. **Decline** isteği reddeder. Çıktıyı görmek için komut satırına dokunun.
4. Kalkan düğmesiyle klasör değiştirin veya **Disconnect folder** ile erişimi kaldırın.

Android 0.7.0 (derleme 8) sürümünde **Tam erişim** seçeneği vardır. Klasörü seçtikten sonra kalkan simgesine dokunarak **Proje ve izinler** menüsünü açın. Varsayılan **Her seferinde sor** seçeneğini **Tam erişim** olarak değiştirin ve Android iletişim kutusunda bir kez onaylayın. Codex artık tekrar sormadan asıl klasörde dosya oluşturup düzenler ve desteklenen komutları geçici kopyalar üzerinde çalıştırır.

Bu ayar yalnızca bellekte tutulur ve sadece seçili klasörün yerel sohbetleri için geçerlidir. Kapatmak için **Her seferinde sor** seçeneğini seçin. Klasör seçtiğinizde, klasör bağlantısını kestiğinizde, uygulamayı yeniden başlattığınızda, oturumu kapattığınızda veya QR ile bir sohbet başlattığınızda ya da sohbete katıldığınızda ayar sıfırlanır. Konuklara ek erişim verilmez. Yeni Android izinleri gerekmez.

CLI uygulama sunucusunun araçlarıyla dosyaları listeler, okur, oluşturur ve düzenler. Belge inceleme sırasında değişirse uygulama yeniden okunmasını ister. Her yazma sonrasında dosya yeniden okunarak doğrulanır. Hatalardan kurtarma Android belge sağlayıcısına bağlıdır. Yedek alın. İkili dosyalar, 256 KiB üzeri UTF-8 dosyaları, yaygın gizli bilgi dosyaları ve otomatik oluşturulan bazı dizinler dışarıda bırakılır. Bu kurallar tüm gizli bilgileri bulamaz.

Her komut yeni bir geçici kopyada bir kez çalışır. Sonuç sohbette gösterilir ve Codex’e iletilir. Proje verilerini ve komut çıktılarını doğrulamadan kullanmayın. Betiklerin yaptığı değişiklikler geri aktarılmaz. Yalnızca dosya araçları gerçek projeye yazar. Serbest kabuk erişimi, root yetkisi, Git istemcisi, paket kurulumu, yerel derleme araç zinciri veya sınırsız cihaz erişimi yoktur.

| Araç | Örnekler |
| --- | --- |
| Android araçları | `ls -la`, `grep -n return calc.py`, `find . -type f -name '*.py' \| wc -l`, `diff -u a.txt b.txt` |
| MicroPython | `python test_calc.py` yerel modülleri içe aktaran uyumlu bir betik çalıştırır |
| JavaScript | `js test.js` konsol çıktısı ve göreli CommonJS içe aktarmalarıyla çalışır |

**Desteklenen Android komutları**

`pwd`, `ls`, `find`, `cat`, `grep`, `head`, `tail`, `wc`, `sort`, `uniq`, `diff`, `cmp`, `sha256sum`, `echo`

Seçenekler sınırlıdır. En fazla dört komutu boru hattında birleştirebilirsiniz. Geçici kopyanın sınırı 1.500 metin dosyası ve 16 MiB’dir. Betikler 2 MiB girdiyle, komut satırı bağımsız değişkenleri olmadan en fazla 15 saniye çalışır. Geçici çevrimdışı çalışma ortamında Android köprüsü yoktur. MicroPython, Python’ın bir alt kümesidir. JavaScript ortamı Node.js API’lerini sunmaz.

### Uygulamanın yapısı

APK yerel HTML, CSS ve JavaScript arayüzü, bir Android Activity ve Codex uygulama sunucusu protokolünü standart giriş ve çıkış üzerinden kullanan Java bağdaştırıcısı içerir. Ana WebView yalnızca paketteki içeriği yükler. CLI uygulamaya özel bir alt süreçte çalışır. Android Storage Access Framework seçili klasöre erişim sağlar. Uygulama internet ve eşleştirme için isteğe bağlı kamera izni bildirir.

Proje araçları klasör sohbetleri için CLI’a kaydedilir ve etkin sohbet ile isteğe bağlanır. Android Toybox araçları doğrulanmış bağımsız değişkenlerle çalışır. Betiklerde [MicroPython WebAssembly sürümü](https://github.com/micropython/micropython/tree/v1.29.0/ports/webassembly) ve cihazın WebView bileşeni kullanılır. Derleme belirtilen MicroPython paketini indirip doğrular ve lisansını ekler.

Android ikilileri Termux’un [Codex](https://github.com/termux/termux-packages/tree/master/packages/codex) ve [OpenSSL](https://github.com/termux/termux-packages/tree/master/packages/openssl) paketlerinden gelir. Sürümler, arşiv yolları ve SHA-256 değerleri [native.lock.json](native.lock.json) dosyasındadır. Derleme makinesi arşivleri indirip doğrular ve içlerinden yalnızca çalıştırılabilir dosyayı ve iki kitaplığı alır. Değişken depodan bir sürüm kaldırıldıysa `CODEX_DEB_DIR` ile belirtilen arşivleri içeren klasörü gösterin. Dosya adlarında iki nokta yerine alt çizgi kullanın.

### Kaynaktan derleme

Kullanıcılara yalnızca APK gerekir. Geliştirme için JDK 17, Python 3.11 veya üzeri, Android SDK Platform 35 ve Build Tools 35.0.0 kullanın. SDK yolunu `ANDROID_HOME` olarak ayarlayın ve JDK’yı PATH’e ekleyin. `studio` takma adıyla kendi PKCS12 imzalama anahtar deponuzu oluşturun. Derleme, yolu `STUDIO_KEYSTORE` ve parolayı `STUDIO_STORE_PASS` değişkeninden okur. Güvenli bir yerel giriş veya gizli bilgi yöneticisi kullanın. İmzalama verilerini depoya eklemeyin.

```sh
python build.py --arch arm64
python build.py --arch x64
```

İmzalanan ve doğrulanan APK’lar `build/arm64/` ve `build/x64/` dizinlerine yazılır. İndirilen paketler `build/` altında önbelleğe alınır. Sürüm için temiz bir derleme dizini kullanın.

### Testler

Ayrı emülatör sürümü aynı CLI’ı ve yalnızca yerel geri döngü adresinde çalışan bir test sağlayıcısını kullanır. Uygulama kimliği farklıdır ve gerçek hesapla oturum açılamaz. Ayrı bir terminalde `python test/provider.py` çalıştırın. Örnek tek bir yalıtılmış emülatörün bağlı olduğunu varsayar.

```sh
python build.py --arch x64 --fixture
adb -e reverse tcp:48261 tcp:48261
adb -e install -r build/x64-fixture/Studio-Test.apk
adb -e shell am start -n dev.codexstudio.android.fixture/dev.codexstudio.android.Studio
```

İki ileti gönderin. Farsça yanıtı, kodu dışa aktarmayı ve model kaydırıcısını kontrol edin. Test uygulamasını zorla durdurup yeniden açın. Kayıtlı sohbeti seçip iki iletinin de yerinde olduğunu doğrulayın. Aynı sohbette üçüncü iletiyi gönderin ve sağlayıcıda seçilen akıl yürütme düzeyi ile hizmet katmanını kontrol edin.

Gerçek proje kullanmayın. Örneğin yeni bir kopyasını sistem seçicisiyle açıp `Fix` gönderin. Toplama düzeltmesini, üç komutu ve not oluşturmayı onaylayın. Değeri 42 ile değiştiren son öneriyi reddedin. Gerçek dosyaları ve sağlayıcının çıktısını kontrol edin. Sonunda `adb -e reverse --remove tcp:48261` çalıştırıp yerel sağlayıcıyı durdurun.

Test sürümünü oluşturduktan sonra arayüz ve betik ortamı için `playwright-core` kurun. `CHROME_BIN` değişkenini Chromium yoluna ayarlayın. `node test/ui.mjs` ve `node test/scripts.mjs` çalıştırın. Belge sağlayıcısı testleri için `python test/project_tree.py` kullanın.

### Katkıda bulunma ve çeviri

Birleştirme isteklerini `mohamadkheiry/codex-android:main` dalına gönderin. Değişikliği, denediğiniz cihazları ve sınırlamaları açıklayın. Ekran görüntüleri ile raporlara oturum kodları, API anahtarları, hesap bilgileri veya özel dosyalar eklemeyin.

Bu README dosyasına yeni bir dil eklemek için sayfanın başına bir bağlantı ve çeviri için ayrı bir `<details>` bölümü ekleyin. Bölümün hemen önüne benzersiz bir bağlantı hedefi yerleştirin. `lang` ve `dir` değerlerini dile göre ayarlayın, komut ve bağlantıları güncel tutun ve `#english` hedefine bir dönüş bağlantısı ekleyin.

Proje [Apache 2.0 lisansını](LICENSE) kullanır. Eser sahipleri için [NOTICE](NOTICE) dosyasına bakın.

[↑ İngilizce metne dön](#english)

</div>

</details>

<a name="de"></a>

<details>
<summary><strong>Deutsch · Deutsche Anleitung öffnen</strong></summary>

<div dir="ltr" lang="de">

## Codex Studio für Android

Diese unabhängige Android-App bringt das Codex CLI in der APK mit und startet es im privaten App-Speicher. Du kannst direkt auf dem Smartphone arbeiten.

[Android-Versionen](https://github.com/mohamadkheiry/codex-android/releases) · [Desktop- und Webversionen](https://github.com/mohamadkheiry/codex/releases) · [Anleitung zur QR-Verbindung](LINK-DEVICES.md)

**[APK für Smartphones · ARM64](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.apk)** · [Dieselbe APK als ZIP](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.zip) · [x64-APK · Nur für x86-64-Geräte und -Emulatoren](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-x64.apk)

[Windows-Installer (x64)](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-0.3.1-Setup-x64.exe) · [Linux x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Linux-0.3.1-x64.zip) · [Lokale Webversion](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Web-0.3.1.zip)

Versionshinweise · [Android 0.7.0](https://github.com/mohamadkheiry/codex-android/releases/tag/v0.7.0) · [Studio 0.3.1](https://github.com/mohamadkheiry/codex/releases/tag/studio-v0.3.1)

### Installation

1. Lade für ein 64-Bit-Smartphone mit ARM-Prozessor die Datei `Codex-Studio-0.7.0-arm64.apk` herunter. Du brauchst Android ab Version 9 und eine aktuelle Android System WebView. Falls der direkte Download fehlschlägt, entpacke die APK aus der ZIP-Datei.
2. Prüfe vor der Installation die Herkunft der Version und die Prüfsumme. Android fragt eventuell nach der Berechtigung für Installationen aus dieser Quelle. Installiere die APK und öffne **Codex Studio**.
3. Wähle **Continue with ChatGPT**. Gib den angezeigten Code nur auf der offiziellen Anmeldeseite ein und kehre zu Studio zurück. Dein Konto muss die Anmeldung per Gerätecode unterstützen. Alternativ kannst du einen OpenAI-API-Schlüssel mit separater Abrechnung verwenden.

Für Modellantworten brauchst du Internetzugang und ein berechtigtes Konto. Die Laufzeitumgebung ist enthalten. Du brauchst weder Termux noch einen Computer, ein Terminal oder eine Serverkonfiguration. Dieses Community-Projekt ist unabhängig von OpenAI.

### Sprache ändern

Öffne auf dem Desktop oder im Browser **Einstellungen → Sprache**. Unter Android kannst du die Sprache vor der Anmeldung oder im Kontomenü ändern. Zur Auswahl stehen Englisch, Persisch, Arabisch, Türkisch, Deutsch und Französisch. Die Sprache dieser Anleitung wählst du über die Links oben auf der Seite.

### [Einen Chat mit einem zweiten Gerät verbinden](LINK-DEVICES.md)

**Die öffentliche Android-Version unterstützt die Kopplung nur im selben lokalen Netzwerk. Ein privates Relay ist nicht voreingestellt.** Für Internet müssen beide Apps mit [demselben Relay](https://github.com/mohamadkheiry/codex/tree/main/studio/relay) gebaut sein.

1. Wähle für verschiedene Netze auf dem Host **Internet**. Für eine direkte Verbindung nutze dasselbe private WLAN und **Lokales Netzwerk**. Lass Studio geöffnet und verhindere, dass das Hostgerät in den Ruhezustand wechselt. Der Host benötigt eine funktionierende Codex-Anmeldung oder einen eingerichteten Modellanbieter. Der Gast braucht kein Konto.
2. Öffne auf dem Host einen Chat. Wähle auf dem Desktop **Link devices** oder tippe unter Android auf das QR-Symbol. Prüfe den Chatnamen und den Netzwerkadapter und wähle **Log in on another device**.
3. Wähle auf dem Gastgerät **Link another device** oder das QR-Symbol und dann **Scan QR code** oder **Open QR image**. Vergleiche die sechs Ziffern auf beiden Geräten. Bestätige auf dem Host mit **Codes match · Allow** nur dann, wenn du das Gerät kennst und die Codes übereinstimmen.
4. Der Gast sieht Ausschnitte aus bis zu zwölf der letzten Nachrichten und anschließend neue Nachrichten dieses Chats. Prüfe vorher, ob darin private Texte oder Dateiinhalte vorkommen. Der Host bestätigt oder verwirft jede vorgeschlagene Anfrage. Modell, Projekt, Rechte und Abrechnung richten sich nach dem Host.
5. Wähle auf dem Host **Disconnect device** oder schließe den Chat auf dem Gastgerät. Ein Wechsel des Chats oder Projekts beendet die Verbindung. Kopple die Geräte nach einem Verbindungsabbruch erneut.

Der lokale QR-Code enthält Adresse und Port, der Internet-Code eine zufällige Raumkennung. Beide enthalten eine einmalige Einladung und den Fingerabdruck eines temporären Zertifikats. Der Gast prüft das TLS-Zertifikat anhand dieses Fingerabdrucks. Die Einladung gilt zwei Minuten, die bestätigte Verbindung höchstens 30 Minuten. Veröffentliche den Code nicht und leite ihn nicht weiter. Anmeldedaten bleiben auf dem Host. Der Gast erhält keinen direkten Dateizugriff.

Nur die Desktop- und Android-Apps von Studio können sich so verbinden. Die Webversion und die offiziellen Codex-Apps unterstützen diese Funktion nicht. Prüfe bei Problemen die WLAN-Client-Isolation, den Netzwerkadapter, das VPN und die Firewall. Verwende keine öffentlichen Netze oder Portweiterleitungen.

Der QR-Scanner arbeitet lokal. Die Kameraberechtigung ist optional und wird beim Start des Scans angefragt. Die Bildauswahl funktioniert ohne Kamerazugriff. Die fertige QR-Bibliothek und Lizenzhinweise liegen unter `assets`. Zum erneuten Erzeugen des JavaScript-Codes führe in `qr` die Befehle `npm ci` und `npm run build` aus.

### Chats und Datenschutz

- Sende eine Nachricht, stoppe die Antwort, öffne einen früheren Chat oder beginne einen neuen. Tippe auf das Modell, um die Denktiefe einzustellen oder bei unterstützten Modellen **Fast** zu aktivieren. Der schnelle Modus kann mehr Kontingent verbrauchen.
- Hänge mit **+** eine UTF-8-Textdatei mit höchstens 120 KB an. Ihr Inhalt geht mit der nächsten Nachricht an das Modell. Mit **Save** speicherst du einen Codeblock über die Android-Dokumentauswahl. Prüfe erzeugten Code vor der Verwendung.
- Chats und CLI-Anmeldedaten liegen im privaten App-Speicher. Beim Abmelden bleiben lokale Chats auf dem Gerät. Zum Löschen kannst du die App-Daten in den Android-Einstellungen entfernen. Sichere exportierte Arbeiten vorher.
- Android kann die Ordnerfreigabe über Neustarts hinweg speichern. Ein Widerruf entfernt keine bereits geteilten Nachrichten. Chats sind nach Ordner getrennt. Eine QR-Verbindung teilt vorübergehend Texte des aktuellen Chats. Beendet Android die App im Hintergrund, kann das die Antwort oder Verbindung unterbrechen.

### Projekt bearbeiten und Befehle ausführen

1. Wähle **Open project**, öffne den Projektordner in der Android-Auswahl und bestätige mit **Use this folder**. Codex darf unterstützte Dateien lesen und ihren Text an das Modell senden. Wähle nur vertrauenswürdige Ordner ohne vertrauliche Daten.
2. Teste das [Beispielprojekt](sample). Bitte Codex, den Additionsfehler in `calc.py` zu beheben und `python test_calc.py` auszuführen. Ohne Korrektur schlägt der Test absichtlich fehl.
3. Standardmäßig prüfst du jede Änderung und jeden Befehl einzeln. **Apply edit** aktualisiert das Original, **Create file** legt eine Datei an und **Run command** erlaubt einen Befehl. **Decline** lehnt die Anfrage ab. Tippe auf die Befehlszeile, um die Ausgabe anzusehen.
4. Über das Schildsymbol kannst du den Ordner wechseln oder mit **Disconnect folder** den Zugriff widerrufen.

Die Android-App 0.7.0 (Build 8) bietet **Vollzugriff**. Wähle einen Ordner aus und tippe auf das Schildsymbol, um **Projekt und Berechtigungen** zu öffnen. Wechsle von **Jedes Mal fragen** (Standard) zu **Vollzugriff** und bestätige einmal im Android-Dialog. Codex erstellt und bearbeitet dann Dateien direkt im Originalordner und führt unterstützte Befehle auf temporären Kopien aus, ohne erneut nachzufragen.

Die Einstellung bleibt nur im Arbeitsspeicher und gilt für alle lokalen Chats des gewählten Ordners. Mit **Jedes Mal fragen** schaltest du sie aus. Sie wird auch zurückgesetzt, wenn du einen Ordner auswählst oder trennst, die App neu startest, dich abmeldest oder einen QR-Chat startest oder ihm beitrittst. QR-Gäste erhalten keine zusätzlichen Rechte. Die App braucht keine neuen Android-Berechtigungen.

Mit den Werkzeugen des App-Servers kann das CLI Dateien auflisten, lesen, erstellen und ändern. Hat sich der Inhalt während der Prüfung geändert, fordert die App ein erneutes Einlesen an. Nach dem Schreiben liest sie die Datei zur Kontrolle zurück. Die Wiederherstellung im Fehlerfall hängt vom Dokumentanbieter ab. Lege Sicherungen an. Binärdateien, UTF-8-Dateien über 256 KiB, bekannte Dateien mit Zugangsdaten und einige automatisch erstellte Verzeichnisse sind ausgeschlossen. Diese Regeln können nicht alle Geheimnisse erkennen.

Jeder Befehl läuft einmal auf einer neuen temporären Kopie. Die Ausgabe erscheint im Chat und geht an Codex zurück. Behandle Ausgaben und Projektdaten mit Vorsicht. Skriptänderungen werden nicht zurückgeschrieben. Nur die Dateiwerkzeuge ändern das Originalprojekt. Es gibt keine freie Shell, keinen Root-Zugriff, keinen Git-Client, keine Paketinstallation, keine native Build-Umgebung und keinen unbeschränkten Gerätezugriff.

| Werkzeug | Beispiele |
| --- | --- |
| Android-Befehle | `ls -la`, `grep -n return calc.py`, `find . -type f -name '*.py' \| wc -l`, `diff -u a.txt b.txt` |
| MicroPython | `python test_calc.py` führt ein kompatibles Skript mit lokalen Importen aus |
| JavaScript | `js test.js` führt ein Skript mit Konsolenausgabe und relativen CommonJS-Importen aus |

**Verfügbare Android-Befehle**

`pwd`, `ls`, `find`, `cat`, `grep`, `head`, `tail`, `wc`, `sort`, `uniq`, `diff`, `cmp`, `sha256sum`, `echo`

Die Optionen sind eingeschränkt. Bis zu vier Befehle lassen sich in einer Pipeline verbinden. Die Projektkopie umfasst maximal 1.500 Textdateien und 16 MiB. Skripte haben bis zu 2 MiB Eingabedaten, keine Befehlszeilenargumente und 15 Sekunden Laufzeit. Sie laufen in einem temporären Offline-Worker ohne Android-Brücke. MicroPython unterstützt einen Teil von Python. Die JavaScript-Umgebung stellt keine Node.js-APIs bereit.

### Aufbau

Die APK enthält eine lokale Oberfläche aus HTML, CSS und JavaScript, eine Android-Activity und einen Java-Adapter für das Codex-App-Server-Protokoll über die Standardein- und -ausgabe. Die Haupt-WebView lädt nur Inhalte aus dem Paket. Das CLI läuft als privater Kindprozess der App. Das Android Storage Access Framework gewährt Zugriff auf den ausgewählten Ordner. Die App deklariert Internetzugriff und die optionale Kameraberechtigung für die Kopplung.

Die App registriert Projektwerkzeuge für Ordner-Chats beim CLI und bindet sie an den aktiven Chat und die aktuelle Anfrage. Android Toybox führt die Dienstprogramme mit geprüften Argumenten aus. Skripte verwenden die [WebAssembly-Portierung von MicroPython](https://github.com/micropython/micropython/tree/v1.29.0/ports/webassembly) und die WebView des Geräts. Der Build lädt die festgelegte MicroPython-Version herunter, prüft sie und legt die Lizenz bei.

Die Android-Binärdateien stammen aus den Termux-Paketen für [Codex](https://github.com/termux/termux-packages/tree/master/packages/codex) und [OpenSSL](https://github.com/termux/termux-packages/tree/master/packages/openssl). Versionen, Archivpfade und SHA-256-Prüfsummen stehen in [native.lock.json](native.lock.json). Der Build lädt die Archive auf dem Build-Rechner herunter, prüft sie und übernimmt daraus nur die ausführbare Datei und zwei Bibliotheken. Falls eine Version im laufend aktualisierten Repository fehlt, setze `CODEX_DEB_DIR` auf das Verzeichnis der passenden Archive. Ersetze in den Dateinamen Doppelpunkte durch Unterstriche.

### Aus dem Quellcode bauen

Für die Nutzung genügt die APK. Zum Bauen brauchst du JDK 17, Python ab 3.11, Android SDK Platform 35 und Build Tools 35.0.0. Setze `ANDROID_HOME` auf das SDK und nimm das JDK in PATH auf. Stelle einen eigenen PKCS12-Schlüsselspeicher mit dem Alias `studio` bereit. Das Skript liest den Pfad aus `STUDIO_KEYSTORE` und das Passwort aus `STUDIO_STORE_PASS`. Verwende eine sichere lokale Eingabe oder eine Geheimnisverwaltung. Halte die Signaturdaten aus dem Repository heraus.

```sh
python build.py --arch arm64
python build.py --arch x64
```

Die signierten und überprüften APKs liegen in `build/arm64/` und `build/x64/`. Heruntergeladene Pakete werden unter `build/` zwischengespeichert. Beginne für eine Veröffentlichung mit einem sauberen Build-Verzeichnis.

### Tests

Die separate Emulatorversion nutzt dasselbe CLI mit einem Testdienst, der nur über die Loopback-Adresse erreichbar ist. Sie hat eine eigene App-ID und erlaubt keine Anmeldung mit einem echten Konto. Starte `python test/provider.py` in einem zweiten Terminal. Das Beispiel setzt genau einen angeschlossenen isolierten Emulator voraus.

```sh
python build.py --arch x64 --fixture
adb -e reverse tcp:48261 tcp:48261
adb -e install -r build/x64-fixture/Studio-Test.apk
adb -e shell am start -n dev.codexstudio.android.fixture/dev.codexstudio.android.Studio
```

Sende zwei Nachrichten. Prüfe die persische Antwort, den Codeexport und den Modellregler. Erzwinge das Beenden der Test-App und starte sie neu. Öffne den gespeicherten Chat und prüfe, ob beide Nachrichten vorhanden sind. Sende eine dritte Nachricht im selben Chat und kontrolliere beim Testdienst Denktiefe und Dienststufe.

Verwende kein echtes Projekt. Öffne eine frische Kopie des Beispiels über die Systemauswahl und sende `Fix`. Bestätige die Korrektur der Addition, drei Befehle und das Anlegen der Notiz. Lehne den letzten Vorschlag ab, der den Wert durch 42 ersetzen würde. Prüfe die tatsächlichen Dateien und die Ausgabe des Testdienstes. Führe zum Schluss `adb -e reverse --remove tcp:48261` aus und beende den Dienst.

Für Oberflächen- und Worker-Tests installiere nach dem Test-Build `playwright-core` und setze `CHROME_BIN` auf die Chromium-Datei. Starte `node test/ui.mjs` und `node test/scripts.mjs`. Die Tests für den Dokumentanbieter laufen mit `python test/project_tree.py`.

### Mitwirken und übersetzen

Pull Requests für `mohamadkheiry/codex-android:main` sind willkommen. Beschreibe die Änderung, die getesteten Geräte und bekannte Einschränkungen. Halte Anmeldecodes, API-Schlüssel, Kontodaten und private Dateien aus Bildschirmfotos und Berichten heraus.

Für eine weitere Sprache in dieser README ergänze oben einen Link und weiter unten einen `<details>`-Abschnitt mit einem eindeutigen Sprungziel direkt davor. Setze `lang` und `dir` passend zur Sprache, halte Befehle und Links aktuell und füge einen Rückverweis auf `#english` ein.

Das Projekt steht unter der [Apache-Lizenz 2.0](LICENSE). Angaben zu den Urhebern findest du in [NOTICE](NOTICE).

[↑ Zurück zur englischen Fassung](#english)

</div>

</details>

<a name="fr"></a>

<details>
<summary><strong>Français · Ouvrir le guide en français</strong></summary>

<div dir="ltr" lang="fr">

## Codex Studio pour Android

Cette application indépendante intègre Codex CLI dans l’APK et l’exécute dans son espace de stockage privé. Vous pouvez travailler avec votre téléphone seul.

[Versions Android](https://github.com/mohamadkheiry/codex-android/releases) · [Versions pour ordinateur et Web](https://github.com/mohamadkheiry/codex/releases) · [Guide d’association par QR code](LINK-DEVICES.md)

**[APK pour téléphone · ARM64](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.apk)** · [Même APK au format ZIP](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.zip) · [APK x64 · Appareils et émulateurs x86-64 uniquement](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-x64.apk)

[Programme d’installation Windows (x64)](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-0.3.1-Setup-x64.exe) · [Linux x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Linux-0.3.1-x64.zip) · [Web local](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Web-0.3.1.zip)

Notes de version · [Android 0.7.0](https://github.com/mohamadkheiry/codex-android/releases/tag/v0.7.0) · [Studio 0.3.1](https://github.com/mohamadkheiry/codex/releases/tag/studio-v0.3.1)

### Installation

1. Pour un téléphone ARM 64 bits, téléchargez `Codex-Studio-0.7.0-arm64.apk`. Android 9 ou ultérieur et une version récente d’Android System WebView sont nécessaires. Si le téléchargement direct échoue, extrayez l’APK du fichier ZIP.
2. Vérifiez la provenance de la version et la somme de contrôle avant l’installation. Android peut vous demander d’autoriser l’installation depuis la source du téléchargement. Installez l’APK et ouvrez **Codex Studio**.
3. Choisissez **Continue with ChatGPT**. Saisissez le code affiché uniquement sur la page officielle de connexion, puis revenez dans Studio. La connexion par code d’appareil doit être accessible à votre compte. Vous pouvez aussi utiliser une clé API OpenAI, facturée séparément.

Les réponses du modèle nécessitent une connexion Internet et un compte éligible. L’APK contient l’environnement d’exécution. Aucune installation de Termux, connexion à un ordinateur, commande dans un terminal ni configuration de serveur n’est nécessaire. Ce projet communautaire est indépendant d’OpenAI.

### Changer de langue

Sur ordinateur ou dans le navigateur, ouvrez **Paramètres → Langue**. Sur Android, choisissez la langue avant de vous connecter ou dans le menu du compte. Les langues disponibles sont l’anglais, le persan, l’arabe, le turc, l’allemand et le français. Les liens en haut de ce fichier permettent de changer la langue du guide.

### [Associer une conversation à un second appareil](LINK-DEVICES.md)

**La version publique pour Android permet uniquement l’appairage sur le même réseau local. Aucun relais privé n’est configuré.** Pour Internet, les deux applications doivent être compilées avec [le même relais](https://github.com/mohamadkheiry/codex/tree/main/studio/relay).

1. Sur des réseaux différents, sélectionnez **Internet** sur l’hôte. Pour une liaison directe, choisissez **Réseau local** et connectez les appareils au même Wi-Fi privé. Gardez Studio ouvert et l’appareil hôte en éveil. L’hôte doit disposer d’une session Codex valide ou d’un fournisseur de modèle configuré. L’invité peut participer sans compte.
2. Ouvrez la conversation sur l’hôte. Choisissez **Link devices** sur ordinateur ou l’icône QR sur Android. Vérifiez le nom de la conversation et l’interface réseau, puis choisissez **Log in on another device**.
3. Sur l’appareil invité, sélectionnez **Link another device** ou l’icône QR, puis **Scan QR code** ou **Open QR image**. Comparez les six chiffres des deux écrans. Ne validez **Codes match · Allow** sur l’hôte que si vous reconnaissez l’appareil et que les codes correspondent.
4. L’invité voit des extraits des douze derniers messages au maximum, puis les nouveaux messages de cette conversation. Vérifiez les textes et le contenu des fichiers avant le partage. L’hôte accepte ou refuse chaque demande proposée. Le modèle, le projet, les autorisations et la facturation de l’hôte s’appliquent.
5. Sur l’hôte, choisissez **Disconnect device**, ou fermez la conversation sur l’appareil invité. Changer de conversation ou de projet coupe la liaison. Recommencez l’association en cas de déconnexion.

Le QR code local indique une adresse et un port. Le code Internet utilise un identifiant aléatoire. Tous deux contiennent une invitation unique et l’empreinte d’un certificat temporaire. L’invité vérifie le certificat TLS à l’aide de cette empreinte. L’invitation expire au bout de deux minutes et la liaison confirmée dure jusqu’à 30 minutes. Ne publiez ni ne transférez le code. Les identifiants restent sur l’hôte et l’invité n’accède pas directement aux fichiers.

Seules les applications Studio pour ordinateur et Android prennent en charge cette liaison. La version Web et les applications officielles de Codex ne peuvent pas la rejoindre. En cas d’échec, vérifiez l’isolation des clients Wi-Fi, l’interface réseau, le VPN et le pare-feu. Évitez les réseaux publics et la redirection de ports.

Le lecteur de QR code fonctionne localement. L’autorisation d’utiliser la caméra est facultative et demandée au lancement du scan. Le sélecteur d’images fonctionne sans cette autorisation. La bibliothèque QR précompilée et ses licences se trouvent dans `assets`. Pour régénérer le JavaScript, lancez `npm ci` puis `npm run build` dans `qr`.

### Conversations et confidentialité

- Envoyez un message, interrompez la réponse, rouvrez une conversation récente ou commencez-en une autre. Touchez le modèle pour modifier le niveau de raisonnement ou activer **Fast** si le modèle le propose. Le mode rapide peut consommer davantage de quota.
- Avec **+**, joignez un fichier texte UTF-8 de 120 Ko au maximum. Son contenu accompagne le message suivant envoyé au modèle. Utilisez **Save** et le sélecteur de documents Android pour enregistrer un bloc de code. Vérifiez le code avant de l’utiliser.
- Les conversations et les identifiants de la CLI sont conservés dans le stockage privé de l’application. La déconnexion ne supprime pas les conversations locales. Pour les effacer, supprimez les données de l’application dans les paramètres Android. Conservez une copie des travaux exportés.
- Android peut mémoriser l’accès au dossier après un redémarrage. Retirer cette autorisation n’efface pas les messages déjà partagés. Chaque dossier possède son propre historique. Une association par QR code partage temporairement le texte de la conversation active. Si Android ferme l’application en arrière-plan, la réponse ou la liaison peut s’interrompre.

### Modifier un projet et exécuter des commandes

1. Choisissez **Open project**, sélectionnez le dossier du projet dans le sélecteur Android et validez **Use this folder**. Codex peut lire les fichiers pris en charge et en transmettre le texte au modèle. Sélectionnez un dossier de confiance sans données sensibles.
2. Essayez le [projet d’exemple](sample). Demandez à Codex de corriger l’addition dans `calc.py` et d’exécuter `python test_calc.py`. Le test échoue volontairement avant la correction.
3. Par défaut, examinez chaque modification et chaque commande avant de les approuver. **Apply edit** modifie le fichier d’origine, **Create file** crée un fichier et **Run command** autorise une commande. **Decline** refuse la demande. Touchez la ligne d’une commande pour voir son résultat.
4. Utilisez le bouclier pour changer de dossier ou choisissez **Disconnect folder** pour retirer l’accès.

L’option **Accès complet** est disponible dans la version Android 0.7.0 (build 8). Après avoir choisi le dossier, touchez le bouclier pour ouvrir **Projet et autorisations**. Passez de **Toujours demander** (par défaut) à **Accès complet** et confirmez une fois dans la boîte de dialogue Android. Codex crée et modifie alors les fichiers directement dans le dossier d’origine et exécute les commandes prises en charge sur des copies temporaires sans redemander votre accord.

Ce réglage reste en mémoire uniquement pour les conversations locales du dossier sélectionné. Pour le désactiver, choisissez **Toujours demander**. Il se réinitialise si vous sélectionnez ou détachez un dossier, relancez l’application, vous déconnectez ou lancez une connexion par QR en tant qu’hôte ou invité. Les invités n’obtiennent aucun accès supplémentaire. Aucune nouvelle autorisation Android n’est requise.

La CLI utilise les outils du serveur d’application pour lister, lire, créer et modifier les fichiers. Si le contenu a changé pendant l’examen, l’application demande une nouvelle lecture. Après chaque écriture, elle relit le fichier pour vérification. La récupération en cas d’erreur dépend du fournisseur de documents Android. Gardez des sauvegardes. Les fichiers binaires, les fichiers UTF-8 de plus de 256 Kio, les fichiers courants contenant des secrets et certains dossiers générés sont exclus. Ces filtres ne détectent pas tous les secrets.

Chaque commande s’exécute une seule fois sur une nouvelle copie temporaire. Le résultat apparaît dans la conversation et revient à Codex. Traitez les données du projet et les sorties des commandes avec prudence. Les modifications des scripts ne sont pas répercutées sur le projet d’origine. Seuls les outils de gestion des fichiers peuvent y écrire. L’application ne propose ni accès root, ni accès libre au shell ou à l’appareil, ni client Git, gestionnaire de paquets ou chaîne de compilation native.

| Outil | Exemples |
| --- | --- |
| Utilitaires Android | `ls -la`, `grep -n return calc.py`, `find . -type f -name '*.py' \| wc -l`, `diff -u a.txt b.txt` |
| MicroPython | `python test_calc.py` exécute un script compatible avec les imports locaux |
| JavaScript | `js test.js` exécute un script avec sortie console et imports CommonJS relatifs |

**Commandes Android disponibles**

`pwd`, `ls`, `find`, `cat`, `grep`, `head`, `tail`, `wc`, `sort`, `uniq`, `diff`, `cmp`, `sha256sum`, `echo`

Les options sont limitées. Vous pouvez enchaîner jusqu’à quatre commandes dans un pipeline. La copie du projet est limitée à 1 500 fichiers texte et 16 Mio. Les scripts acceptent 2 Mio d’entrée, sans arguments de ligne de commande, et disposent de 15 secondes. Ils s’exécutent dans un environnement temporaire hors ligne sans passerelle vers Android. MicroPython prend en charge une partie de Python. L’environnement JavaScript ne fournit pas les API de Node.js.

### Fonctionnement

L’APK inclut une interface locale en HTML, CSS et JavaScript, une activité Android et un adaptateur Java communiquant avec le serveur Codex par l’entrée et la sortie standard. La WebView principale charge uniquement le contenu du paquet. La CLI s’exécute comme processus enfant privé de l’application. Le Storage Access Framework d’Android accorde l’accès au dossier choisi. L’application déclare l’accès à Internet et l’autorisation facultative d’utiliser la caméra pour l’association.

Les outils du projet sont enregistrés auprès de la CLI pour les conversations du dossier et liés à la conversation et à la demande en cours. Les utilitaires Android Toybox reçoivent des arguments vérifiés. Les scripts utilisent le [portage WebAssembly de MicroPython](https://github.com/micropython/micropython/tree/v1.29.0/ports/webassembly) et la WebView de l’appareil. La compilation télécharge et vérifie la version fixée du paquet MicroPython et inclut sa licence.

Les binaires Android proviennent des paquets Termux de [Codex](https://github.com/termux/termux-packages/tree/master/packages/codex) et d’[OpenSSL](https://github.com/termux/termux-packages/tree/master/packages/openssl). Le fichier [native.lock.json](native.lock.json) précise les versions, les chemins des archives et les sommes SHA-256. La machine de compilation télécharge et vérifie ces archives et n’en extrait pour l’APK que l’exécutable et deux bibliothèques. Si une version disparaît du dépôt, indiquez dans `CODEX_DEB_DIR` le dossier contenant les archives correspondantes. Remplacez les deux-points par des traits de soulignement dans les noms de fichier.

### Compiler depuis les sources

Pour utiliser l’application, l’APK suffit. Pour la compiler, utilisez le JDK 17, Python 3.11 ou ultérieur, Android SDK Platform 35 et Build Tools 35.0.0. Définissez `ANDROID_HOME` avec le chemin du SDK et ajoutez le JDK au PATH. Fournissez votre propre magasin de clés PKCS12 avec l’alias `studio`. La compilation lit son chemin dans `STUDIO_KEYSTORE` et son mot de passe dans `STUDIO_STORE_PASS`. Utilisez une saisie locale sécurisée ou un gestionnaire de secrets. Gardez vos éléments de signature hors du dépôt.

```sh
python build.py --arch arm64
python build.py --arch x64
```

Les APK signés et vérifiés sont écrits dans `build/arm64/` et `build/x64/`. Les paquets téléchargés sont mis en cache sous `build/`. Partez d’un répertoire de compilation propre pour publier une version.

### Tests

La version de test pour émulateur utilise la même CLI avec un fournisseur accessible uniquement par l’interface de bouclage. Son identifiant d’application est distinct et elle ne peut pas se connecter à un compte réel. Lancez `python test/provider.py` dans un terminal séparé. Cet exemple suppose qu’un seul émulateur isolé est connecté.

```sh
python build.py --arch x64 --fixture
adb -e reverse tcp:48261 tcp:48261
adb -e install -r build/x64-fixture/Studio-Test.apk
adb -e shell am start -n dev.codexstudio.android.fixture/dev.codexstudio.android.Studio
```

Envoyez deux messages. Vérifiez la réponse en persan, l’export du code et le curseur du modèle. Forcez l’arrêt de l’application de test puis relancez-la. Rouvrez la conversation et vérifiez que les deux échanges sont présents. Envoyez un troisième message et contrôlez le niveau de raisonnement et le niveau de service reçus par le fournisseur.

N’utilisez jamais de vrai projet pour ce test. Ouvrez une nouvelle copie de l’exemple avec le sélecteur système et envoyez `Fix`. Approuvez la correction de l’addition, trois commandes et la création de la note. Refusez le dernier remplacement par 42. Vérifiez les fichiers réels et la sortie du fournisseur. À la fin, lancez `adb -e reverse --remove tcp:48261` et arrêtez le fournisseur local.

Pour tester l’interface et l’environnement des scripts après création de la version de test, installez `playwright-core` et définissez `CHROME_BIN` avec le chemin de Chromium. Lancez `node test/ui.mjs` et `node test/scripts.mjs`. Pour les tests du fournisseur de documents, utilisez `python test/project_tree.py`.

### Contribuer et traduire

Les demandes de fusion vers `mohamadkheiry/codex-android:main` sont les bienvenues. Décrivez le changement, les appareils testés et les limites. Masquez les codes de connexion, clés API, données du compte et fichiers privés dans les captures et rapports.

Pour ajouter une langue à ce README, insérez un lien en haut du fichier et une nouvelle section `<details>` précédée d’une ancre unique. Adaptez `lang` et `dir` à la langue, tenez les commandes et les liens à jour et ajoutez un lien de retour vers `#english`.

Le projet utilise la [licence Apache 2.0](LICENSE). Les crédits figurent dans [NOTICE](NOTICE).

[↑ Retour à la version anglaise](#english)

</div>

</details>
