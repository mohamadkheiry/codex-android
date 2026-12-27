package dev.codexstudio.android;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import org.json.*;

/** Run in isolated test builds with no relay and with STUDIO_RELAY_HOST=127.0.0.1 and a free port.
 * The relay below never terminates TLS or logs invitations, pins or payloads. */
public final class PairLinkRelayTest {
  private static final String RELAY_ERROR =
      "Couldn’t link the devices. Check your Internet connection and try again.";

  private static void check(boolean ok) {
    if (!ok) throw new AssertionError();
  }

  private static JSONObject request(String action) throws JSONException {
    return new JSONObject().put("action", action);
  }

  private static JSONObject status(PairLink peer) throws JSONException {
    return peer.action(request("status"));
  }

  private static JSONObject await(PairLink peer, String phase) throws Exception {
    long deadline = System.nanoTime() + 10000000000L;
    do {
      JSONObject state = status(peer);
      if (phase.equals(state.getString("phase"))) return state;
      if ("closed".equals(state.getString("phase"))) break;
      Thread.sleep(15);
    } while (System.nanoTime() < deadline);
    throw new AssertionError("Did not reach " + phase);
  }

  private static void transfer(PairLink from, PairLink to, String text) throws Exception {
    from.action(request("send").put("text", text));
    for (int i = 0; i < 250; i++) {
      JSONArray messages = status(to).getJSONArray("incoming");
      if (messages.length() != 0) {
        check(messages.length() == 1 && text.equals(messages.getString(0)));
        return;
      }
      Thread.sleep(20);
    }
    throw new AssertionError("Message not received");
  }

  private static void approve(PairLink host, PairLink guest, String transport) throws Exception {
    JSONObject h = await(host, "confirm"), g = await(guest, "waiting");
    check(transport.equals(h.getString("transport")) && transport.equals(g.getString("transport")));
    check(!h.has("qr") && !g.has("qr"));
    String pin = h.getString("pin");
    check(pin.matches("[0-9]{6}") && pin.equals(g.getString("pin")));
    host.action(request("allow").put("pin", pin));
    check(!await(host, "linked").has("pin") && !await(guest, "linked").has("pin"));
    transfer(host, guest, "hello\nسلام");
    transfer(guest, host, "reply");
    host.action(request("close"));
    await(guest, "closed");
  }

  private static String header(Socket socket, char role) throws Exception {
    socket.setSoTimeout(5000);
    byte[] bytes = new byte[39];
    new DataInputStream(socket.getInputStream()).readFully(bytes);
    String line = new String(bytes, StandardCharsets.US_ASCII);
    check(line.matches("CS2 " + role + " [a-f0-9]{32}\n"));
    return line.substring(6, 38);
  }

  private static void forward(Socket from, Socket to) {
    Thread t = new Thread(() -> {
      try {
        byte[] data = new byte[8192];
        InputStream input = from.getInputStream();
        OutputStream output = to.getOutputStream();
        for (int n; (n = input.read(data)) != -1;)
          output.write(data, 0, n);
      } catch (IOException ignored) {
      } finally {
        try { to.close(); } catch (IOException ignored) {}
      }
    });
    t.setDaemon(true);
    t.start();
  }

  private static void bridge(ServerSocket relay, boolean mismatch) throws Exception {
    try (PairLink host = new PairLink(true); PairLink guest = new PairLink(true)) {
      check(status(host).getBoolean("internet"));
      host.action(request("host").put("internet", true));
      try (Socket first = relay.accept()) {
        String room = header(first, 'H');
        JSONObject beforeAck = await(host, "connecting");
        check(!beforeAck.has("qr"));
        first.getOutputStream().write('R');
        String code = await(host, "showing").getString("qr");
        String[] parts = code.split("\\|", -1);
        check(parts.length == 4 && "cs2".equals(parts[0]) && room.equals(parts[1]));
        check(parts[2].matches("[a-f0-9]{64}") && parts[3].matches("[a-f0-9]{32}"));
        check(!room.equals(parts[3]));
        if (mismatch)
          code = code.replace(parts[2], (parts[2].startsWith("0") ? "1" : "0") + parts[2].substring(1));
        guest.action(request("join").put("qr", code));
        try (Socket second = relay.accept()) {
          check(room.equals(header(second, 'G')));
          second.getOutputStream().write('P');
          forward(first, second);
          forward(second, first);
          if (mismatch) {
            await(guest, "closed");
            await(host, "closed");
          } else {
            approve(host, guest, "internet");
          }
        }
      }
    }
  }

  public static void main(String[] args) throws Exception {
    if (StudioBuild.RELAY_HOST.isEmpty()) {
      try (PairLink peer = new PairLink(true)) {
        check(!status(peer).getBoolean("internet"));
        String room = "0123456789abcdef0123456789abcdef";
        String code = "cs2|" + room + "|" + room + room + "|" + room;
        for (JSONObject action : new JSONObject[] {request("host").put("internet", true),
            request("join").put("qr", code)}) {
          JSONObject state = peer.action(action);
          check("closed".equals(state.getString("phase")) && !state.has("qr"));
          check(RELAY_ERROR.equals(state.getString("error")));
        }
      }
      System.out.println("Missing relay capability and explicit Internet failure checks passed.");
      return;
    }
    check("127.0.0.1".equals(StudioBuild.RELAY_HOST));
    try (ServerSocket relay = new ServerSocket(StudioBuild.RELAY_PORT, 2,
        InetAddress.getByName("127.0.0.1"))) {
      relay.setSoTimeout(5000);
      bridge(relay, false);
      bridge(relay, true);
      try (PairLink peer = new PairLink(true)) {
        for (String code : new String[] {"cs2|example.org|1234", "cs2|127.0.0.1|8888", "cs2|\n"}) {
          JSONObject bad = peer.action(request("join").put("qr", code));
          check("closed".equals(bad.getString("phase")) && !bad.has("qr"));
        }
        for (boolean cancel : new boolean[] {true, false}) {
          peer.action(request("host").put("internet", true));
          try (Socket socket = relay.accept()) {
            header(socket, 'H');
            if (cancel)
              peer.action(request("close"));
            else
              socket.getOutputStream().write('P');
            JSONObject state = await(peer, "closed");
            check(!state.has("qr") && !state.has("pin"));
            check(cancel ? !state.has("error") : RELAY_ERROR.equals(state.getString("error")));
            check(socket.getInputStream().read() == -1);
          }
        }
      }
    }
    try (PairLink host = new PairLink(true); PairLink guest = new PairLink(true)) {
      host.action(request("host").put("address", "127.0.0.1"));
      String code = await(host, "showing").getString("qr");
      check(code.startsWith("cs1|127.0.0.1|"));
      guest.action(request("join").put("qr", code));
      approve(host, guest, "lan");
    }
    System.out.println("Internet pairing, pinning, malformed QR, cancel, ACK and LAN checks passed.");
  }
}
