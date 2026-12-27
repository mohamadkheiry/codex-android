"""Synthetic fixtures only. No device, service or credentials required."""

import unittest
from urllib.parse import quote

from check_public import BLOCKED, MEDIA, sensitive


class PublicSourceTests(unittest.TestCase):
    def test_invitations_and_fields(self):
        for prefix in (["cs1", "127.0.0.1", "4000"], ["cs2", "a" * 32]):
            text = "|".join([*prefix, "b" * 64, "c" * 32])
            for value in (text, quote(text), text.replace("|", r"\u007c")):
                self.assertTrue(sensitive(value.encode()))
        for key, value in (("nonce", "a" * 32), ("pin", "1" * 6)):
            self.assertTrue(sensitive(f'{{"{key}":"{value}"}}'.encode()))

    def test_deployment_settings(self):
        address = b".".join([b"192", b"0", b"2", b"42"])
        self.assertTrue(sensitive(address))
        self.assertTrue(sensitive(b"STUDIO_RELAY_HOST=" + b"relay.example.invalid"))
        self.assertTrue(sensitive(b"password=" + b"x" * 10))
        self.assertTrue(sensitive(b"-----BEGIN " + b"PRIVATE KEY-----"))
        self.assertTrue(sensitive(b"Bearer " + b"x" * 24))
        self.assertTrue(sensitive(b"data:image/png;base64," + b"A" * 128))

    def test_safe_examples(self):
        for value in (b"127.0.0.1", b"STUDIO_RELAY_HOST=203.0.113.10", b"cs2|room|sha256|invitation"):
            self.assertFalse(sensitive(value))

    def test_artifact_names(self):
        for name in (".env", "app/.env.private", "out/foo.js", "build/StudioBuild.java",
                     "keys/app.p12", "package.apk", "screenshots/session.html", "known_hosts"):
            self.assertIsNotNone(BLOCKED.search(name))
        self.assertIn(".png", MEDIA)


if __name__ == "__main__":
    unittest.main()
