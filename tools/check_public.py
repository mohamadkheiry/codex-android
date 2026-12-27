"""Check Studio sources before publication. Run from a Git working tree (Python 3.10+)."""

import re
import subprocess
import sys
from pathlib import Path, PurePosixPath
from urllib.parse import unquote_to_bytes

# Git blob IDs of reviewed artwork. Inspect new visuals for text and QR codes
# before approving them. Never put private values or their hashes here.
ARTWORK = {
    "8f1a930871c95b064818b2fd4c25f0765bd06fd4",  # Studio mark
    "728bef5a6bda5b7d9cc618e4647951d43554cb05",  # Studio artwork
    "8df0c66c89f6c81d094a8f3aa59e54932394f00c",  # Geist Latin Extended
    "b5f2e4a498feb93162183389fd03a6deb29446cd",  # Geist Latin
    "d70308a0345a02be71f3b90d0d27fc84052d1d29",  # Vazirmatn
    "c0e313252cd5ce3553bc61db3b259e9c42549531",  # Application icon
    "a43c7c23bab29e181ff7591380717cdf21c54493",  # Windows icon
    "0f882bf4ce1382b01262751b4d47bb37bd55b2b5",  # Sample workspace
}
BLOCKED = re.compile(
    r"(?i)(?:^|/)(?:\.env(?!\.example$)(?:\..*)?|auth\.json|known_hosts|"
    r"id_(?:rsa|ed25519)|local\.properties|StudioBuild\.java|"
    r"out|build|screenshots|shots|test-results|playwright-report)(?:/|$)"
    r"|\.(?:apk|aab|exe|asar|dex|zip|log|har|trace|key|pem|jks|keystore|p12|dpapi|local)$"
)
MEDIA = {".png", ".jpeg", ".jpg", ".gif", ".webp", ".svg", ".ico", ".woff2", ".pdf"}
PRIVATE = re.compile(
    rb"(?i)cs[12]\|(?:[a-f0-9]{32}\||[0-9.]+\|[0-9]+\|)"
    rb"|(?:\x22(?:nonce|qr|room|pin)\x22\s*:\s*\x22)(?:[0-9a-f]{32}|[0-9]{6})\x22"
    rb"|-----BEGIN (?:OPENSSH |RSA |EC |ENCRYPTED )?PRIVATE KEY-----"
    rb"|(?:sk-|github_pat_|gh[pousr]_)[a-z0-9_-]{24,}"
    rb"|\bbearer\s+[a-z0-9._-]{20,}"
    rb"|(?:ssh://|root@)[a-z0-9]"
    rb"|(?:pin|nonce|room|password|access_token|STUDIO_STORE_PASS)\s*=\s*(?:\d{6}\b|[0-9a-f]{32}\b)"
    rb"|(?:password|access_token|STUDIO_STORE_PASS)\s*=\s*['\x22]?[a-z0-9_+-]{8,}(?:\s|$)"
    rb"|data:image/[^,]{1,60};base64,[a-z0-9+/]{128}"
    rb"|(?:STUDIO_RELAY_HOST|RELAY_HOST|STUDIO_STORE_PASS|password|access_token)"
    rb"""["']?\s*[:=]\s*["'][^"'$\s]{4,}["']"""
)
IP = re.compile(rb"(?<![0-9.])(?:[0-9]{1,3}\.){3}[0-9]{1,3}(?![0-9.])")
TEST_IPS = {b"10.1.2.3", b"169.254.1.1", b"172.32.0.2", b"192.168.01.01", b"8.8.8.8"}


def sensitive(data, path=""):
    value = unquote_to_bytes(data.replace(b"\x00", b""))
    value = re.sub(rb"\\(?:u007[cC]|x7[cC])", b"|", value)
    for host in re.findall(rb"(?i)\bSTUDIO_RELAY_HOST\s*=\s*([a-z0-9._-]+)", value):
        if host not in {b"127.0.0.1", b"203.0.113.10"}:
            return True
    if PRIVATE.search(value):
        return True
    for ip in IP.findall(value):
        if ip in (b"127.0.0.1", b"0.0.0.0", b"203.0.113.10"):
            continue
        if ip in TEST_IPS and path in {
            "studio/test/pair.test.mjs", "studio/tools/check_public.py", "tools/check_public.py"
        }:
            continue
        return True
    return False


def git(*args):
    return subprocess.check_output(
        ["git", *args], stderr=subprocess.DEVNULL, stdin=subprocess.DEVNULL
    )


def revisions():
    if sys.argv[1:] == ["--pre-push"]:
        for line in sys.stdin.buffer:
            local, tip, remote, old = line.split()
            if sensitive(local) or sensitive(remote):
                raise ValueError("ref")
            if not tip.strip(b"0"):
                continue
            head = tip.decode()
            if sensitive(git("cat-file", "-p", head)):
                raise ValueError("tag")
            exclude = ["^" + old.decode()] if old.strip(b"0") else ["--not", "--remotes"]
            commits = git("rev-list", head, *exclude).decode().splitlines()
            yield from commits or [head + "^{commit}"]
    elif sys.argv[1:] == ["--head"]:
        yield "HEAD"
    elif not sys.argv[1:]:
        yield None  # The index, including force-added files.
    else:
        raise ValueError("arguments")


def check_blobs(blobs):
    if not blobs:
        return
    request = "".join(oid + "\n" for _, oid in blobs).encode("ascii")
    sizes = subprocess.check_output(
        ["git", "cat-file", "--batch-check=%(objectsize)"], input=request, stderr=subprocess.DEVNULL
    ).splitlines()
    if len(sizes) != len(blobs) or sum(map(int, sizes)) > 32_000_000:
        raise ValueError("unexpected source size")
    contents = subprocess.check_output(
        ["git", "cat-file", "--batch"], input=request, stderr=subprocess.DEVNULL
    )
    pos = 0
    for (path, oid), length in zip(blobs, sizes):
        end = contents.index(b"\n", pos)
        if contents[pos:end].split() != [oid.encode(), b"blob", length]:
            raise ValueError("unexpected object")
        pos = end + 1
        data = contents[pos:pos + int(length)]
        if b"\x00" in data or sensitive(data, path):
            raise ValueError("private content")
        pos += int(length) + 1


def check():
    root = Path(git("rev-parse", "--show-toplevel").decode().strip())
    fork = (root / "codex-rs").is_dir()
    checked = set()
    for rev in revisions():
        if rev and sensitive(git("show", "-s", "--format=%B", rev)):
            raise ValueError("commit")
        # Skip untouched upstream files, but check new paths even outside studio/.
        changed = set()
        if fork:
            diff = (["diff-tree", "-m", "--root", "--no-commit-id", "-r", rev]
                    if rev else ["diff", "--cached"])
            changed = set(git("-C", str(root), *diff, "--name-only", "-z").split(b"\0"))
        args = ["ls-tree", "-rz", rev] if rev else ["ls-files", "-sz"]
        entries = git("-C", str(root), *args)
        blobs = []
        for record in entries.split(b"\0")[:-1]:
            info, raw = record.split(b"\t", 1)
            if fork and raw != b"README.md" and not raw.startswith(b"studio/") and raw not in changed:
                continue
            path = raw.decode("utf8")
            if rev:
                mode, kind, oid = info.decode().split()
            else:
                mode, oid, kind = info.decode().split()
            if (path, oid) in checked:
                continue
            if kind not in {"blob", "0"} or mode not in {"100644", "100755"}:
                raise ValueError("unsupported entry")
            if sensitive(raw) or BLOCKED.search(path):
                raise ValueError("private path")
            if oid not in ARTWORK:
                if PurePosixPath(path).suffix.lower() in MEDIA:
                    raise ValueError("unreviewed artwork")
                blobs.append((path, oid))
            checked.add((path, oid))
        check_blobs(blobs)
    print("Studio publication check passed.", len(checked), "file versions checked.")


if __name__ == "__main__":
    try:
        check()
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        # Even a path or a Git diagnostic may contain a private value.
        reason = str(error) if type(error) is ValueError else "Git or file error"
        print("Studio publication blocked:", reason, file=sys.stderr)
        sys.exit(1)
