"""Build a signed APK with Android SDK command line tools and the pinned Codex CLI."""

from pathlib import Path
from ipaddress import IPv4Address
import argparse, os, shutil, subprocess, hashlib, tarfile, zipfile, sys, json, base64
from urllib.request import urlopen
from xml.etree import ElementTree

root = Path(__file__).resolve().parent
os.chdir(root)
args = argparse.ArgumentParser()
args.add_argument("--arch", choices=["arm64", "x64", "universal"], default="arm64")
args.add_argument(
    "--fixture",
    action="store_true",
    help="Isolated emulator test build with a loopback-only fake provider",
)
opt = args.parse_args()


def relay_endpoint():
    host = os.environ.get("STUDIO_RELAY_HOST", "")
    port = os.environ.get("STUDIO_RELAY_PORT", "8443")
    if host:
        try:
            address = IPv4Address(host)
        except ValueError:
            sys.exit("STUDIO_RELAY_HOST must be an IPv4 address.")
        if address.is_unspecified or address.is_multicast or address.is_reserved:
            sys.exit("STUDIO_RELAY_HOST must be a unicast IPv4 address.")
    if not (port.isascii() and port.isdigit() and len(port) <= 5 and 1 <= int(port) <= 65535):
        sys.exit("STUDIO_RELAY_PORT must be a TCP port from 1 to 65535.")
    return host, int(port)


relay_host, relay_port = relay_endpoint()
windows = os.name == "nt"
sdk = Path(os.environ["ANDROID_HOME"])
bt = sdk / "build-tools" / "35.0.0"
platform = sdk / "platforms" / "android-35" / "android.jar"
stage = root / "build" / (opt.arch + ("-fixture" if opt.fixture else ""))
stage.mkdir(parents=True, exist_ok=True)
keys = Path(os.environ["STUDIO_KEYSTORE"]).resolve()
if not keys.is_file() or not os.environ.get("STUDIO_STORE_PASS"):
    sys.exit("Set STUDIO_KEYSTORE and STUDIO_STORE_PASS first.")
packages = {"arm64": ("arm64-v8a", "aarch64"), "x64": ("x86_64", "x86_64")}
lock = json.loads(Path("native.lock.json").read_text(encoding="utf-8"))


def run(*argv, secret=False, **kwargs):
    env = os.environ.copy()
    if not secret:
        env.pop("STUDIO_STORE_PASS", None)
    subprocess.run([str(x) for x in argv], check=True, env=env, **kwargs)


def tool(name):
    return bt / (
        name + ((".bat" if name in ("d8", "apksigner") else ".exe") if windows else "")
    )


def extract(package, wanted):
    cache = Path(
        os.environ.get("CODEX_DEB_DIR", root / "build" / "downloads")
    ).resolve()
    cache.mkdir(parents=True, exist_ok=True)
    name = Path(package["Filename"]).name.replace(":", "_")
    path = cache / name
    if not path.exists():
        with (
            urlopen(
                "https://packages.termux.dev/apt/termux-main/" + package["Filename"],
                timeout=120,
            ) as src,
            path.with_suffix(".tmp").open("wb") as out,
        ):
            shutil.copyfileobj(src, out)
        path.with_suffix(".tmp").replace(path)
    with path.open("rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != package["SHA256"]:
            sys.exit("Unexpected native package checksum: " + name)
    target = root / "build" / "native" / package["SHA256"]
    target.mkdir(parents=True, exist_ok=True)
    if not all((target / k).is_file() for k in wanted.values()):
        with path.open("rb") as f:
            if f.read(8) != b"!<arch>\n":
                raise ValueError(name)
            while True:
                header = f.read(60)
                if header.startswith(b"data.tar"):
                    break
                size = int(header[48:58].decode().strip())
                f.seek(size + size % 2, 1)
            with tarfile.open(fileobj=f, mode="r|*", bufsize=262144) as tar:
                for entry in tar:
                    key = entry.name.split("files/usr/")[-1]
                    if not entry.isfile() or key not in wanted:
                        continue
                    dest = target / wanted[key]
                    with dest.with_suffix(".tmp").open("wb") as stream:
                        shutil.copyfileobj(tar.extractfile(entry), stream, 2**20)
                    dest.with_suffix(".tmp").replace(dest)
                    if all((target / k).is_file() for k in wanted.values()):
                        break
    return [target / k for k in wanted.values()]


def native(arch):
    abi, cpu = packages[arch]
    libs = extract(lock[cpu]["codex"], {"bin/codex": "libcodex.so"})
    libs += extract(
        lock[cpu]["openssl"],
        {"lib/libssl.so.4": "libssl4.so", "lib/libcrypto.so.4": "libcrypto4.so"},
    )
    for lib in libs:
        yield lib, "lib/" + abi + "/" + lib.name


def script_runtime():
    # Pin the official MIT-licensed WebAssembly distribution. No download on the phone.
    archive = root / "build" / "downloads" / "micropython.tgz"
    archive.parent.mkdir(parents=True, exist_ok=True)
    if not archive.exists():
        url = ("https://registry.npmjs.org/@micropython/micropython-webassembly-pyscript/"
               "-/micropython-webassembly-pyscript-1.29.0-6.tgz")
        with urlopen(url, timeout=120) as src:
            data = src.read()
    else:
        data = archive.read_bytes()
    if hashlib.sha256(data).hexdigest() != "416fd43c3ff9c60c871e520cda90e725ad866339b5f59668ef79388330454444":
        sys.exit("Unexpected MicroPython checksum")
    if not archive.exists():
        archive.write_bytes(data)
    with tarfile.open(archive, "r:gz") as tgz:
        module = tgz.extractfile("package/micropython.mjs").read()
        wasm = tgz.extractfile("package/micropython.wasm").read()
    # A classic worker can run from a blob on an opaque data page in Android WebView.
    module = (module.replace(b"export default _createMicroPythonModule;", b"")
              .replace(b"export async function", b"async function")
              .replace(b"import.meta.url", b"self.location.href"))
    worker = (root / "runtime" / "worker.js").read_bytes()
    worker = module + b"\n" + worker.replace(b"__MP_WASM__", base64.b64encode(wasm))
    html = (root / "runtime" / "runner.html").read_bytes()
    result = html.replace(b"__WORKER__", base64.b64encode(worker))
    (stage / "runner.html").write_bytes(result)
    return result


runtime = script_runtime()
manifest = (root / "AndroidManifest.xml").read_text(encoding="utf-8")
if opt.fixture:
    manifest = manifest.replace(
        'package="dev.codexstudio.android"', 'package="dev.codexstudio.android.fixture"'
    ).replace('android:label="Codex Studio"', 'android:label="Studio Test"')
(stage / "AndroidManifest.xml").write_text(manifest, encoding="utf-8")
arches = list(packages) if opt.arch == "universal" else [opt.arch]
cli_versions = {lock[packages[arch][1]]["codex"]["Version"] for arch in arches}
if len(cli_versions) != 1:
    sys.exit("A universal APK requires the same Codex CLI version on all architectures.")
version_name = ElementTree.fromstring(manifest).attrib[
    "{http://schemas.android.com/apk/res/android}versionName"
]
build_info = stage / "StudioBuild.java"
build_info.write_text(
    "package dev.codexstudio.android;\n"
    "final class StudioBuild {\n"
    f"  static final String VERSION = {json.dumps(version_name)};\n"
    f"  static final String CLI_VERSION = {json.dumps(cli_versions.pop())};\n"
    f"  static final String RELAY_HOST = {json.dumps(relay_host)};\n"
    f"  static final int RELAY_PORT = {relay_port};\n"
    "}\n",
    encoding="utf-8",
)
run(tool("aapt2"), "compile", "--dir", "res", "-o", stage / "res.zip")
run(
    tool("aapt2"),
    "link",
    "-I",
    platform,
    "--manifest",
    stage / "AndroidManifest.xml",
    "-A",
    "assets",
    "-o",
    stage / "unsigned.apk",
    stage / "res.zip",
)
classes = stage / "classes"
if classes.exists():
    shutil.rmtree(classes)
classes.mkdir()
run(
    "javac",
    "-encoding",
    "UTF-8",
    "--release",
    "11",
    "-classpath",
    platform,
    "-d",
    classes,
    build_info,
    *sorted(Path("src").rglob("*.java")),
)
run(
    tool("d8"),
    "--lib",
    platform,
    "--min-api",
    "28",
    "--output",
    stage,
    *classes.rglob("*.class"),
)
with zipfile.ZipFile(
    stage / "unsigned.apk", "a", compression=zipfile.ZIP_DEFLATED, compresslevel=1
) as apk:
    apk.write(stage / "classes.dex", "classes.dex")
    apk.writestr("assets/runner.html", runtime)
    for doc in ("LICENSE", "NOTICE", "MICROPYTHON-LICENSE.txt"):
        apk.write(doc, "assets/" + doc)
    for arch in arches:
        for entry in native(arch):
            apk.write(*entry)
run(tool("zipalign"), "-f", "-P", "16", "4", stage / "unsigned.apk", stage / "aligned.apk")
apk = stage / (
    "Studio-Test.apk" if opt.fixture else "Codex-Android-" + opt.arch + ".apk"
)
run(
    tool("apksigner"),
    "sign",
    "--ks",
    keys,
    "--ks-key-alias",
    "studio",
    "--ks-pass",
    "env:STUDIO_STORE_PASS",
    "--key-pass",
    "env:STUDIO_STORE_PASS",
    "--v1-signing-enabled", "true",
    "--v2-signing-enabled", "true",
    "--v3-signing-enabled", "true",
    "--v4-signing-enabled", "false",
    "--out",
    apk,
    stage / "aligned.apk",
    secret=True,
)
# Checking only minSdk 28+ can leave the v1/v2 signatures untested. Verify each
# scheme separately without changing the app's Android 9 minimum.
run(tool("zipalign"), "-c", "-P", "16", "4", apk)
for api, scheme in ((23, "v1"), (24, "v2"), (28, "v3")):
    env = os.environ.copy()
    env.pop("STUDIO_STORE_PASS", None)
    result = subprocess.run(
        [str(tool("apksigner")), "verify", "--verbose", "--min-sdk-version", str(api),
         "--max-sdk-version", str(api), str(apk)],
        check=True, stdout=subprocess.PIPE, text=True, env=env,
    )
    if not any(line.startswith("Verified using " + scheme + " scheme") and line.endswith(": true")
               for line in result.stdout.splitlines()):
        sys.exit("Missing expected APK signature " + scheme)
    print("Verified APK signature", scheme)
run(tool("apksigner"), "verify", "--print-certs", apk)
print(apk, apk.stat().st_size)
