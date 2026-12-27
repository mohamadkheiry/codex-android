# Codex Studio for Android

An independent Android client with the Codex CLI bundled in the APK. The app starts Codex in its own private storage. You can use the phone on its own.

[Android releases](https://github.com/mohamadkheiry/codex-android/releases) · [Desktop releases](https://github.com/mohamadkheiry/codex/releases) · [QR pairing guide](LINK-DEVICES.md)

<div dir="rtl" lang="fa">

## نصب روی گوشی

فایل **Codex-Android-arm64.apk** را روی گوشی ۶۴ بیتی اندرویدی نصب کنید. برنامه را باز کنید و **Continue with ChatGPT** را بزنید. اگر کد ورود نمایش داده شد، آن را فقط در صفحهٔ رسمی ورود OpenAI وارد کنید و به برنامه برگردید. برای استفاده، اینترنت و حساب دارای دسترسی لازم است. به نصب Termux، رایانه، ترمینال یا تنظیم سرور نیاز ندارید.

### اتصال از طریق QR

در نسخهٔ ۰٫۳٫۰ اندروید و ۰٫۲٫۰ ویندوز، هر دو دستگاه را به یک شبکهٔ خصوصی وصل کنید. در برنامهٔ Studio روی دستگاه میزبان گفت‌وگو را باز کنید و از نماد QR یا **Link devices** گزینهٔ **Log in on another device** را بزنید. روی گوشی حتی پیش از ورود می‌توانید **Link another device** و سپس **Scan QR code** را انتخاب کنید. اگر دوربین ندارید از **Open QR image** استفاده کنید.

اگر عدد شش‌رقمی روی دو دستگاه یکی است، روی میزبان **Codes match · Allow** را بزنید. دستگاه دوم گزیده‌ای از ۱۲ پیام اخیر و پیام‌های جدید همان چت را می‌بیند. هر درخواست را روی میزبان تأیید کنید. میزبان باید روشن بماند. QR تا دو دقیقه و اتصال تا ۳۰ دقیقه اعتبار دارد. اطلاعات ورود حساب روی میزبان باقی می‌ماند.

### کار با پروژه

۱. در صفحهٔ چت **Open project** را بزنید. پوشهٔ پروژه را انتخاب کنید و با **Use this folder** دسترسی بدهید. از این لحظه کدکس می‌تواند فایل‌های پشتیبانی‌شده در آن پوشه را بخواند و برای مدل ارسال کند. پوشه‌ای را انتخاب کنید که فایل محرمانه نداشته باشد.

۲. درخواستتان را بنویسید. برای نمونه اگر پوشهٔ نمونهٔ این مخزن را انتخاب کرده‌اید بنویسید «تابع جمع را در calc.py بررسی و اصلاح کن. سپس python test_calc.py را اجرا کن و نتیجه را بگو.»

۳. تغییر را ببینید و **Apply edit** را بزنید تا کدکس فایل اصلی را ویرایش کند. برای ساخت فایل جدید **Create file** و برای اجرای هر فرمان **Run command** را بزنید. **Decline** درخواست را رد می‌کند. خروجی فرمان را با لمس سطر آن ببینید.

۴. از دکمهٔ سپر، پوشه را عوض کنید یا با **Disconnect folder** دسترسی را قطع کنید. گفت‌وگوهای هر پوشه جدا هستند. دکمهٔ **+** همچنان برای پیوست یک فایل و **Save** برای ذخیرهٔ دستی کد در دسترس است.

فرمان‌ها روی کپی موقت فایل‌های پروژه اجرا می‌شوند. تغییرات اسکریپت‌ها به پوشهٔ اصلی برنمی‌گردد. ابزارهای متنی اندروید، MicroPython و جاوااسکریپت ساده در دسترس هستند. اجرای آزادانهٔ شِل، محیط کامل Node.js و نصب بسته‌ها پشتیبانی نمی‌شود. در صورت استفاده از کلید API هزینهٔ آن جدا محاسبه می‌شود.

</div>

## Install

1. Download the ARM64 APK on a compatible 64-bit Android phone. Android 9 or later and a current Android System WebView are required. The x64 build is intended for x86-64 devices and emulators.
2. Install the APK and open **Codex Studio**. Android may ask for permission to install from your download source. Check the release and checksum before installing.
3. Choose **Continue with ChatGPT**. Enter the displayed code only on the official sign-in page and come back to Studio. Device code login must be available for your account. Alternatively, use an OpenAI API key with separate billing.

The app needs internet access and an eligible account for model responses. There is no separate Termux installation, desktop connection, terminal command, server address or runtime download. This community project is independent of OpenAI.

## [Link a chat to a second device](LINK-DEVICES.md)

The QR scanner works locally. Camera access is optional and is requested when you start a scan. The image picker works without camera access. The prebuilt QR library and license notices are in `assets`. To regenerate the JavaScript, run `npm ci` and `npm run build` inside `qr`.

## Using Studio

- Send a message, interrupt a turn, reopen a recent conversation, or start a new one.
- Tap the model to change reasoning effort or toggle Fast where supported. Fast may consume more of your allowance.
- Attach one UTF-8 text file up to 120 KB using **+**. The next message sends its contents to the model. Save a returned code block using the Android document picker. Review generated code before using it.
- Conversations and CLI credentials are kept in app-private storage. Signing out leaves local conversations on the device. Clear app data in Android settings to remove them. Keep a copy of any exported work.
- Use **Open project** to select a folder with the Android document picker. Codex may read eligible project files and send their text to the model. Select only a trusted folder without secrets. The shield lets you change or disconnect it. Android can remember the grant across launches. Revoking the grant does not remove previously shared messages.
- Chats remain local to the selected folder. QR links share text from the current chat temporarily. Android may interrupt a turn or a link if the app is killed in the background.

## Project actions in 0.2.0

The CLI can list, read, create and edit project files using app-server tools. Review the diff before approving each write. An accepted edit updates the selected document directly. If its content changed during review, the app requests a fresh read. Each write is verified with a read back. Error recovery is best effort because Android document providers differ. Keep backups. Binary files, individual UTF-8 files above 256 KiB, common secret files and some generated directories are excluded. Exclusions cannot detect all secrets.

Commands require approval and run once on a fresh copy. The result is displayed in the chat and returned to Codex. Command output and project data should be treated as untrusted. Only approved file tools write back to the real project. No raw shell, Git client, package installation, native build toolchain or unrestricted device access is provided.

| Action | Examples |
|---|---|
| Android utilities | `ls -la`, `grep -n return calc.py`, `find . -type f -name '*.py' \| wc -l`, `diff -u a.txt b.txt` |
| MicroPython | `python test_calc.py` runs a compatible project script with local imports |
| JavaScript | `js test.js` runs a script with console output and relative CommonJS imports |

Use the [sample project](sample) to try an edit. Ask Codex to fix the addition bug in `calc.py` and run `python test_calc.py`. The unmodified example intentionally fails its assertion.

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

This project uses the [Apache License 2.0](LICENSE). See [NOTICE](NOTICE) for attribution.
