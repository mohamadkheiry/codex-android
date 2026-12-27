# Share one Studio chat by QR

Use desktop Studio 0.5.0 and Android Studio 0.6.0 or later for Internet linking. Either app can host. Keep Studio open and the host awake. The host needs a working Codex sign-in or model provider. A guest needs no account setup.

1. Open a chat in Studio on the host. On desktop choose **Link devices**. On Android tap the QR icon in the header. Check the chat name.
2. Select **Local network** when both devices share a trusted private IPv4 network. Choose the Wi-Fi address if there are several adapters. For separate networks, select **Internet**. Both apps must be built for [the same relay](https://github.com/mohamadkheiry/codex/tree/main/studio/relay). Builds with no relay address support only local links.
3. Select **Log in on another device**. On the other device choose **Link another device** or the QR icon, then **Scan QR code**. If the device has no camera, use **Open QR image**. Use only a fresh code you created. Anyone who sees it can request a link. Never post it publicly.
4. Compare the six digits on both screens. Select **Codes match · Allow** on the host only if they match and you recognize the device. Close the dialog if anything is unexpected.
5. The guest receives excerpts of up to 12 recent messages, then new messages from this chat. The guest can propose text prompts. The host reviews each prompt and chooses **Send message** or **Decline**. The host account, model, project, permissions and billing apply. Review the chat for sensitive information before sharing. Text can include secrets and file contents.
6. Use **Disconnect device** on the host or close the linked chat on the guest. The link ends when you change chats or projects. Pair again if a device sleeps or the connection is lost.

Invitations expire in two minutes. A confirmed connection lasts up to 30 minutes. The relay limits each connection to 32 MiB combined. A local QR contains an address and port, while an Internet QR contains a random room ID. Both include a separate one-time invitation and temporary certificate fingerprint. The guest verifies the host TLS certificate before sending the invitation secret. The relay sees network addresses, routing IDs, timing and traffic volumes. The conversation travels inside TLS between the two devices.

This feature shares a single Studio chat. It does not transfer account credentials, import full history or allow direct guest access to files or a shell. Use normal sign-in for independent sessions. The official Codex client and the Studio web page cannot join these links.

If linking fails, check whether you chose the right mode. For Internet links check both devices can reach the same configured TCP port. For local links check network adapter, guest-network isolation, VPN and private firewall settings. Leave router port forwarding off.

## Publishing source safely

Use `python3 tools/check_public.py` from the Android repository root after staging changes, or add `--head` to check a commit. Run the synthetic tests with `python3 tools/test_check_public.py`. The checker reads Git objects locally and reports categories without printing matched values. It rejects common credential formats, private deployment settings, complete Studio invitations and unreviewed media. Review new images manually before updating the artwork list. These checks cover common mistakes and cannot recognize every secret.

Keep real hosts and signing material outside the checkout. Clear `STUDIO_RELAY_HOST` and `STUDIO_RELAY_PORT` when producing public packages. A private build for a specific relay **contains its network address**. Keep those binaries private. Use synthetic data for reports and remove QR codes, PINs, network addresses, chat text and logs before sharing anything. Never submit an actual invitation in a pull request, including in an earlier commit.
