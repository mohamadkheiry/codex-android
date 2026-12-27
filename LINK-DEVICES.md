## Link one chat by QR

Use Codex Studio for Windows 0.2.0 and Codex Studio for Android 0.3.0 or later. Either app can host. Both devices must be on the same trusted private IPv4 network and able to connect to each other. Keep Studio open and the host awake. The host needs its own working Codex sign-in or model provider. A guest needs no account setup.

1. Open a chat in Studio on the host. On Windows, select **Link devices**. On Android, tap the QR icon in the header. Check the chat name and choose the Wi-Fi address if there are multiple adapters. Select **Log in on another device**.
2. On the other device choose **Link another device** or the QR icon, then **Scan QR code**. If the device has no camera, use **Open QR image**. Scan only fresh codes you created yourself. Never publish or forward an invitation.
3. Compare the six digits on both screens. Select **Codes match · Allow** on the host only if they match and you recognize the device. Close the dialog if anything is unexpected.
4. The guest receives excerpts of up to 12 recent chat messages, then the host's new chat messages. The guest can propose text prompts. The host reviews each prompt and chooses **Send message** or **Decline**. The host account, model, project, permissions and billing apply. Review the chat for sensitive information before sharing. Text can include secrets and file contents.
5. Use **Disconnect device** on the host or close the linked chat on the guest. The link ends when you change chats or projects. Pair again if a device sleeps or the connection is lost.

Invitations expire in two minutes. A confirmed connection lasts up to 30 minutes. The QR contains an address, port, one-time invitation and temporary certificate fingerprint. A TLS connection uses that fingerprint to identify the host. No login credential is needed in the QR. Chat sharing does not migrate an account, give the guest direct file access or import the entire history. Use the normal sign-in option for independent sessions.

The QR protocol is specific to these Studio apps. The official Codex client and the Studio web page do not join these links. If a link fails, check the selected network adapter, guest-network isolation, VPN and private-network firewall settings. Avoid public networks and port forwarding.
