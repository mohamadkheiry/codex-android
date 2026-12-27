# Codex Studio for Android

An independent Android client with the Codex CLI bundled in the APK. The app starts Codex in its own private storage. You can use the phone on its own.

**[Download the Android phone APK](https://github.com/mohamadkheiry/codex-android/releases/download/v0.1.0/Codex-Android-arm64.apk)** · [All builds and checksums](https://github.com/mohamadkheiry/codex-android/releases/tag/v0.1.0) · [Desktop and web](https://github.com/mohamadkheiry/codex/releases/tag/studio-v0.1.2)

<div dir="rtl" lang="fa">

## نصب روی گوشی

فایل **Codex-Android-arm64.apk** را روی گوشی ۶۴ بیتی اندرویدی نصب کنید. برنامه را باز کنید و **Continue with ChatGPT** را بزنید. اگر کد ورود نمایش داده شد، آن را فقط در صفحهٔ رسمی ورود OpenAI وارد کنید و به برنامه برگردید. برای استفاده، اینترنت و حساب دارای دسترسی لازم است. به نصب Termux، رایانه، ترمینال یا تنظیم سرور نیاز ندارید.

با دکمهٔ **+** یک فایل متنی یا سورس انتخاب کنید. همراه پیام بعدی، متن آن برای مدل فرستاده می‌شود. در پاسخ، **Save** را بزنید و مقصد ذخیرهٔ کد را انتخاب کنید. در این نسخه امکان اجرای دستورهای شِل یا ویرایش خودکار کل پوشه وجود ندارد. اگر از کلید API استفاده کنید، هزینهٔ API جداگانه محاسبه می‌شود.

</div>

## Install

1. Download the ARM64 APK on a compatible 64-bit Android phone. Android 9 or later and a current Android System WebView are required. The x64 build is intended for x86-64 devices and emulators.
2. Install the APK and open **Codex Studio**. Android may ask for permission to install from your download source. Check the release and checksum before installing.
3. Choose **Continue with ChatGPT**. Enter the displayed code only on the official sign-in page and come back to Studio. Device code login must be available for your account. Alternatively, use an OpenAI API key with separate billing.

The app needs internet access and an eligible account for model responses. There is no separate Termux installation, desktop connection, terminal command, server address or runtime download. This community project is independent of OpenAI.

## Using Studio

- Send a message, interrupt a turn, reopen a recent conversation, or start a new one.
- Tap the model to change reasoning effort or toggle Fast where supported. Fast may consume more of your allowance.
- Attach one UTF-8 text file up to 120 KB using **+**. The next message sends its contents to the model. Save a returned code block using the Android document picker. Review generated code before using it.
- Conversations and CLI credentials are kept in app-private storage. Signing out leaves local conversations on the device. Clear app data in Android settings to remove them. Keep a copy of any exported work.
- This edition focuses on chat and file-by-file coding. It has no shell, automatic folder access or desktop session sync. Android may interrupt a turn if the app is killed in the background.

## How it works

The APK contains local HTML, CSS and JavaScript for the interface, an Android activity and a Java adapter for the Codex app-server protocol over standard input and output. The WebView loads only packaged content. The CLI starts as an app-private child process. The Android document picker handles imports and exports. The app requests only the internet permission.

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

Send two messages. Check the Persian response, code export and model slider. Force-stop the fixture, launch it again, select the saved chat and verify both turns are present. Send a third message in the same chat and confirm the provider reports the selected effort and service tier. After testing, run `adb -e reverse --remove tcp:48261` and stop the local provider. For the browser-level UI tests, install `playwright-core`, set `CHROME_BIN` to a local Chromium executable and run `node test/ui.mjs`.

## Contributing

Pull requests against `mohamadkheiry/codex-android:main` are welcome. Describe the change, tested devices and limitations. Keep sign-in codes, API keys, account information and private files out of screenshots and reports.

This project uses the [Apache License 2.0](LICENSE). See [NOTICE](NOTICE) for attribution.
