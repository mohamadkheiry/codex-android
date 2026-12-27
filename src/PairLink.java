package dev.codexstudio.android;

import android.os.SystemClock;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.JsonReader;
import android.util.JsonToken;
import java.io.*;
import java.math.BigInteger;
import java.net.*;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.security.cert.CertificateException;
import java.security.cert.X509Certificate;
import java.util.*;
import javax.net.ssl.*;
import javax.security.auth.x500.X500Principal;
import org.json.*;

/** One short-lived, explicitly approved TLS connection. Payloads remain opaque here. */
final class PairLink implements Closeable {
  private static final int FRAME = 512 * 1024, TEXT = 160 * 1024, QUEUE = 1024 * 1024;
  private static final int INVITE = 120000, LINK = 1800000, TIMEOUT = 15000;
  private static final boolean INTERNET = !StudioBuild.RELAY_HOST.isEmpty();
  private static final String RELAY_ERROR =
      "Couldn’t link the devices. Check your Internet connection and try again.";
  private static final String PREFIX = "codex_studio_pair_";
  private static final Set<String> liveKeys = new HashSet<>();
  private static final SecureRandom random = new SecureRandom();

  private final boolean fixture;
  private boolean destroyed;
  private Peer current;
  private String phase = "idle", role = "host", error = "";
  private volatile List<String> addresses = Collections.emptyList();
  private long refreshAt;

  PairLink() {
    this(false);
  }

  PairLink(boolean fixture) {
    this.fixture = fixture;
    // Remove only orphaned pairing aliases left by process death.
    background("pair-cleanup", () -> releaseKey(null));
  }

  private static Thread background(String name, Runnable work) {
    Thread t = new Thread(work, name);
    t.setDaemon(true);
    t.start();
    return t;
  }

  private static JSONObject obj(String key, String value, String... rest) {
    try {
      JSONObject o = new JSONObject().put(key, value);
      for (int i = 0; i < rest.length; i += 2)
        o.put(rest[i], rest[i + 1]);
      return o;
    } catch (JSONException e) {
      throw new IllegalStateException();
    }
  }

  private static String string(JSONObject o, String key) throws IOException {
    Object value = o.opt(key);
    if (!(value instanceof String))
      throw new IOException();
    return (String) value;
  }

  private static long now() {
    return SystemClock.elapsedRealtime();
  }

  synchronized boolean isActive() {
    return current != null;
  }

  // Called on Studio's serial I/O executor. Never hold the state lock during key
  // generation, socket handshakes or network reads/writes.
  JSONObject action(JSONObject request) {
    String op = request.optString("action", "");
    if (op.equals("status") || op.equals("host") || op.equals("join")) {
      if (!op.equals("status") || now() >= refreshAt) {
        addresses = localAddresses();
        refreshAt = now() + 4000;
      }
    }
    Peer start = null;
    synchronized (this) {
      if (destroyed)
        return state(false);
      if (current != null)
        expire(current);
      try {
        switch (op) {
          case "status":
            return state(true);
          case "close":
            finish(current, "");
            break;
          case "host":
          case "join":
            finish(current, "");
            role = op.equals("host") ? "host" : "guest";
            phase = "connecting";
            boolean host = op.equals("host");
            boolean internet = host ? Boolean.TRUE.equals(request.opt("internet"))
                : string(request, "qr").startsWith("cs2|");
            current = start = new Peer(host, internet);
            break;
          case "allow":
            if (current == null || !current.host || !phase.equals("confirm")
                || !current.pin.equals(string(request, "pin")))
              throw new IOException();
            current.enqueue(obj("type", "allow"));
            current.linked();
            break;
          case "send":
            if (current == null || !phase.equals("linked"))
              throw new IOException();
            String text = string(request, "text");
            textSize(text);
            current.enqueue(obj("type", "data", "text", text));
            break;
          default:
            throw new IOException();
        }
      } catch (Exception e) {
        finish(current, "Pairing request rejected. Reconnect and try again.");
      }
    }
    if (start != null) {
      try {
        if (start.internet && !INTERNET)
          finish(start, RELAY_ERROR);
        else if (start.host)
          start.listen(request);
        else
          start.join(string(request, "qr"));
      } catch (Exception e) {
        finish(start, start.internet ? RELAY_ERROR : start.host
            ? "Cannot host here. Select a local Wi-Fi address and retry."
            : "Invalid pairing code. Scan a new code from another device on your network.");
      }
    }
    synchronized (this) {
      return state(false);
    }
  }

  private JSONObject state(boolean drain) {
    JSONObject result = obj("phase", phase, "role", role);
    try {
      result.put("internet", INTERNET);
      result.put("addresses", new JSONArray(addresses));
      JSONArray incoming = new JSONArray();
      result.put("incoming", incoming);
      if (!error.isEmpty())
        result.put("error", error);
      if (current != null) {
        result.put("transport", current.internet ? "internet" : "lan");
        result.put("seconds", Math.max(0, (current.until - now() + 999) / 1000));
        if (phase.equals("showing"))
          result.put("qr", current.qr);
        if (phase.equals("confirm") || phase.equals("waiting"))
          result.put("pin", current.pin);
        if (drain) {
          while (!current.in.isEmpty())
            incoming.put(current.in.remove());
          current.inBytes = 0;
        }
      }
      return result;
    } catch (JSONException e) {
      throw new IllegalStateException();
    }
  }

  @Override
  public synchronized void close() {
    destroyed = true;
    finish(current, "");
  }

  private static void drop(Closeable c) {
    try {
      if (c != null)
        c.close();
    } catch (Exception ignored) {
    }
  }

  private synchronized void finish(Peer p, String reason) {
    if (p != current)
      return;
    current = null;
    phase = "closed";
    error = reason;
    if (p != null) {
      p.qr = p.pin = p.nonce = "";
      p.in.clear();
      p.out.clear();
      // Close the underlying TCP socket first, even if TLS is blocked writing.
      drop(p.listener);
      drop(p.tcp);
      notifyAll();
    }
  }

  private void expire(Peer p) {
    long time = now();
    if (p.internet && phase.equals("connecting") && (time >= p.until || (p.ioUntil != 0 && time >= p.ioUntil)))
      finish(p, RELAY_ERROR);
    else if (time >= p.until)
      finish(p, "Pairing expired. Scan a new code to reconnect.");
    else if (p.ioUntil != 0 && time >= p.ioUntil)
      finish(p, "The other device did not respond.");
  }

  private final class Peer {
    final boolean host, internet;
    final Queue<byte[]> out = new ArrayDeque<>();
    final Queue<String> in = new ArrayDeque<>();
    int inBytes, outBytes;
    String nonce = "", qr = "", pin = "";
    long until = now() + TIMEOUT, ioUntil;
    ServerSocket listener;
    Socket tcp;

    Peer(boolean host, boolean internet) {
      this.host = host;
      this.internet = internet;
    }

    void linked() {
      phase = "linked";
      pin = "";
      until = now() + LINK;
    }

    void showing() {
      phase = "showing";
      until = now() + INVITE;
      ioUntil = 0;
    }

    void listen(JSONObject b) throws Exception {
      String endpoint;
      ServerSocket server = null;
      String alias = PREFIX + token();
      boolean started = false;
      try {
        String room = internet ? token() : null;
        if (internet) {
          endpoint = "cs2|" + room;
        } else {
          String ip = b.has("address") ? string(b, "address") : "";
          if (ip.isEmpty() && !addresses.isEmpty())
            ip = addresses.get(0);
          if (!addresses.contains(ip))
            throw new IOException();
          server = new ServerSocket();
          server.bind(new InetSocketAddress(address(ip), 0), 1);
          if (server.getLocalPort() < 1024)
            throw new IOException();
          endpoint = "cs1|" + ip + "|" + server.getLocalPort();
        }
        X509KeyManager manager = createKey(alias);
        String fingerprint = hex(digest(manager.getCertificateChain(alias)[0]));
        SSLContext context = SSLContext.getInstance("TLS");
        context.init(new KeyManager[] {manager}, null, random);
        synchronized (PairLink.this) {
          if (current != this)
            return;
          listener = server;
          nonce = token();
          qr = endpoint + "|" + fingerprint + "|" + nonce;
          if (!internet)
            showing();
          run(context, null, alias, room);
          started = true;
        }
      } finally {
        if (!started) {
          drop(server);
          releaseKey(alias);
        }
      }
    }

    void join(String qrText) throws Exception {
      if (qrText.length() > (internet ? 134 : 128))
        throw new IOException();
      String[] p = qrText.split("\\|", -1);
      InetSocketAddress target = null;
      String room = null;
      if (internet) {
        if (p.length != 4 || !"cs2".equals(p[0]) || !p[1].matches("[a-f0-9]{32}"))
          throw new IOException();
        room = p[1];
      } else {
        if (p.length != 5 || !"cs1".equals(p[0]) || !p[2].matches("[1-9][0-9]{3,4}"))
          throw new IOException();
        int port = Integer.parseInt(p[2]);
        InetAddress ip = address(p[1]);
        if (port < 1024 || port > 65535 || !remote(ip))
          throw new IOException();
        target = new InetSocketAddress(ip, port);
      }
      String fingerprint = p[p.length - 2], secret = p[p.length - 1];
      if (!fingerprint.matches("[a-f0-9]{64}") || !secret.matches("[a-f0-9]{32}"))
        throw new IOException();
      SSLContext context = SSLContext.getInstance("TLS");
      context.init(null, new TrustManager[] {new Pin(fingerprint)}, random);
      synchronized (PairLink.this) {
        if (current != this)
          return;
        nonce = secret;
        run(context, target, null, room);
      }
    }

    void run(SSLContext context, InetSocketAddress target, String alias, String room) {
      background("pair-watch", () -> {
        synchronized (PairLink.this) {
          try {
            while (current == this) {
              PairLink.this.wait(1000);
              expire(this);
            }
          } catch (InterruptedException stopped) {
            finish(this, "");
          }
        }
      });
      background("pair-receive", () -> {
        SSLSocket tls = null;
        try {
          Socket socket = host && !internet ? listener.accept() : new Socket(Proxy.NO_PROXY);
          synchronized (PairLink.this) {
            if (current != this) {
              drop(socket);
              return;
            }
            tcp = socket;
            drop(listener);
            ioUntil = now() + TIMEOUT;
          }
          if (internet) {
            socket.connect(new InetSocketAddress(StudioBuild.RELAY_HOST, StudioBuild.RELAY_PORT), 8000);
          } else if (host) {
            if (!remote(socket.getInetAddress()))
              throw new IOException();
          } else {
            socket.connect(target, 8000);
          }
          socket.setSoTimeout(TIMEOUT);
          socket.setTcpNoDelay(true);
          if (internet) {
            // Only the room identifier goes to the relay. Read exactly one
            // byte so a coalesced TLS ClientHello stays on the socket.
            OutputStream raw = socket.getOutputStream();
            raw.write(((host ? "CS2 H " : "CS2 G ") + room + "\n").getBytes(StandardCharsets.US_ASCII));
            raw.flush();
            if (socket.getInputStream().read() != (host ? 'R' : 'P'))
              throw new IOException();
            if (host) {
              synchronized (PairLink.this) {
                expire(this);
                if (current != this)
                  return;
                showing();
              }
              // No second acknowledgement. Wait for the guest's TLS handshake.
              socket.setSoTimeout(INVITE);
            }
          }
          tls = (SSLSocket) context.getSocketFactory().createSocket(
              socket, socket.getInetAddress().getHostAddress(), socket.getPort(), true);
          tls.setUseClientMode(!host);
          List<String> protocols = new ArrayList<>();
          for (String protocol : tls.getSupportedProtocols())
            if ("TLSv1.2".equals(protocol) || "TLSv1.3".equals(protocol))
              protocols.add(protocol);
          tls.setEnabledProtocols(protocols.toArray(new String[0]));
          tls.startHandshake();
          tls.setSoTimeout(TIMEOUT);
          // The guest's Pin trust manager must have authenticated the DER leaf
          // before we send the invitation or any other application bytes.
          OutputStream output = tls.getOutputStream();
          BufferedInputStream input = new BufferedInputStream(tls.getInputStream());
          if (!host) {
            synchronized (PairLink.this) {
              if (current != this)
                return;
              pin = String.format(Locale.ROOT, "%06d", random.nextInt(1000000));
              enqueue(obj("type", "hello", "nonce", nonce, "pin", pin));
              nonce = "";
            }
          }
          background("pair-send", () -> pump(output));
          JSONObject hello = read(input);
          synchronized (PairLink.this) {
            expire(this);
            if (current != this)
              return;
            if (host) {
              if (hello.length() != 3 || !"hello".equals(hello.opt("type"))
                  || !equal(nonce, string(hello, "nonce"))
                  || !string(hello, "pin").matches("[0-9]{6}"))
                throw new IOException();
              pin = string(hello, "pin");
              qr = nonce = "";
              enqueue(obj("type", "pending"));
              phase = "confirm";
            } else {
              if (hello.length() != 1 || !"pending".equals(hello.opt("type")))
                throw new IOException();
              phase = "waiting";
            }
            ioUntil = 0;
            until = now() + INVITE;
          }
          tls.setSoTimeout(0);
          while (true) {
            JSONObject message = read(input);
            synchronized (PairLink.this) {
              expire(this);
              if (current != this)
                return;
              if (!host && phase.equals("waiting") && "allow".equals(message.opt("type"))
                  && message.length() == 1) {
                linked();
                continue;
              }
              if (!phase.equals("linked") || !"data".equals(message.opt("type"))
                  || message.length() != 2)
                throw new IOException();
              String text = string(message, "text");
              inBytes += textSize(text);
              if (inBytes > QUEUE || in.size() >= 32)
                throw new IOException();
              in.add(text);
            }
          }
        } catch (Exception e) {
          finish(this, internet ? RELAY_ERROR : "Connection closed. Check both devices and pair again.");
        } finally {
          drop(tls);
          if (alias != null)
            releaseKey(alias);
        }
      });
    }

    void enqueue(JSONObject frame) throws IOException {
      byte[] data = frame.toString().getBytes(StandardCharsets.UTF_8);
      if (data.length > FRAME || data.length + outBytes > QUEUE || out.size() >= 32)
        throw new IOException();
      out.add(data);
      outBytes += data.length;
      PairLink.this.notifyAll();
    }

    void pump(OutputStream output) {
      try {
        while (true) {
          byte[] bytes;
          synchronized (PairLink.this) {
            while (current == this && out.isEmpty())
              PairLink.this.wait();
            expire(this);
            if (current != this)
              return;
            bytes = out.remove();
            outBytes -= bytes.length;
            ioUntil = now() + TIMEOUT;
          }
          output.write(bytes);
          output.write('\n');
          output.flush();
          synchronized (PairLink.this) {
            ioUntil = 0;
          }
        }
      } catch (Exception e) {
        finish(this, "Cannot send to the other device. Pair again.");
      }
    }
  }

  private static int textSize(String text) throws IOException {
    if (text.length() > TEXT || !StandardCharsets.UTF_8.newEncoder().canEncode(text))
      throw new IOException();
    int size = text.getBytes(StandardCharsets.UTF_8).length;
    if (size > TEXT)
      throw new IOException();
    return size;
  }

  private static JSONObject read(BufferedInputStream input) throws Exception {
    ByteArrayOutputStream data = new ByteArrayOutputStream();
    for (int c; (c = input.read()) != '\n';) {
      if (c < 0 || data.size() >= FRAME)
        throw new IOException();
      data.write(c);
    }
    String json = StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(data.toByteArray())).toString();
    JSONObject result = new JSONObject();
    // Reject nested JSON, repeated keys and trailing data. The data text itself
    // is never parsed or dispatched as a local action.
    try (JsonReader r = new JsonReader(new StringReader(json))) {
      r.beginObject();
      while (r.hasNext()) {
        String name = r.nextName();
        if (result.length() >= 3 || name.length() > 5 || result.has(name)
            || r.peek() != JsonToken.STRING)
          throw new IOException();
        result.put(name, r.nextString());
      }
      r.endObject();
      if (r.peek() != JsonToken.END_DOCUMENT)
        throw new IOException();
    }
    return result;
  }

  private InetAddress address(String ip) throws IOException {
    if (ip.length() > 15)
      throw new IOException();
    String[] cells = ip.split("\\.", -1);
    if (cells.length != 4)
      throw new IOException();
    byte[] bytes = new byte[4];
    for (int i = 0; i < 4; i++) {
      if (!cells[i].matches("0|[1-9][0-9]{0,2}") || Integer.parseInt(cells[i]) > 255)
        throw new IOException();
      bytes[i] = (byte) Integer.parseInt(cells[i]);
    }
    InetAddress result = InetAddress.getByAddress(bytes);
    if (!result.isSiteLocalAddress() && !(fixture && ip.equals("127.0.0.1")))
      throw new IOException();
    return result;
  }

  private boolean remote(InetAddress addr) throws SocketException {
    if (fixture && "127.0.0.1".equals(addr.getHostAddress()))
      return true;
    return addr instanceof Inet4Address && addr.isSiteLocalAddress()
        && !addresses.contains(addr.getHostAddress()) && NetworkInterface.getByInetAddress(addr) == null;
  }

  private List<String> localAddresses() {
    List<String> result = new ArrayList<>();
    try {
      Enumeration<NetworkInterface> all = NetworkInterface.getNetworkInterfaces();
      while (all != null && all.hasMoreElements()) {
        NetworkInterface nic = all.nextElement();
        if (!nic.isUp() || nic.isLoopback())
          continue;
        boolean preferred = nic.getName().matches("(wlan|wifi|eth|ap).*");
        for (InetAddress ip : Collections.list(nic.getInetAddresses())) {
          if (ip instanceof Inet4Address && ip.isSiteLocalAddress() && !result.contains(ip.getHostAddress()))
            result.add(preferred ? 0 : result.size(), ip.getHostAddress());
        }
      }
    } catch (SocketException | RuntimeException ignored) {
    }
    if (fixture)
      result.add("127.0.0.1");
    return result;
  }

  private static String token() {
    byte[] bytes = new byte[16];
    random.nextBytes(bytes);
    return hex(bytes);
  }

  private static String hex(byte[] bytes) {
    StringBuilder s = new StringBuilder(bytes.length * 2);
    for (byte b : bytes)
      s.append(Character.forDigit((b & 255) >>> 4, 16)).append(Character.forDigit(b & 15, 16));
    return s.toString();
  }

  private static byte[] digest(X509Certificate certificate) throws GeneralSecurityException {
    return MessageDigest.getInstance("SHA-256").digest(certificate.getEncoded());
  }

  private static boolean equal(String a, String b) {
    return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
  }

  private static final class Pin implements X509TrustManager {
    private final String expected;

    Pin(String expected) {
      this.expected = expected;
    }

    public void checkServerTrusted(X509Certificate[] chain, String authType) throws CertificateException {
      try {
        if (chain != null && chain.length > 0 && equal(expected, hex(digest(chain[0]))))
          return;
      } catch (GeneralSecurityException ignored) {
      }
      throw new CertificateException("The selected host does not match the pairing code.");
    }

    public void checkClientTrusted(X509Certificate[] chain, String authType) throws CertificateException {
      throw new CertificateException("Client certificates are not supported.");
    }

    public X509Certificate[] getAcceptedIssuers() {
      return new X509Certificate[0];
    }
  }

  private static KeyStore store() throws Exception {
    KeyStore store = KeyStore.getInstance("AndroidKeyStore");
    store.load(null);
    return store;
  }

  private static synchronized void releaseKey(String alias) {
    if (alias != null)
      liveKeys.remove(alias);
    try {
      KeyStore store = store();
      for (String id : Collections.list(store.aliases())) {
        if (id.startsWith(PREFIX) && !liveKeys.contains(id))
          store.deleteEntry(id);
      }
    } catch (Exception ignored) {
      // Retry orphan cleanup on the next launch.
    }
  }

  private static X509KeyManager createKey(String id) throws Exception {
    synchronized (PairLink.class) {
      liveKeys.add(id);
    }
    long time = System.currentTimeMillis();
    KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA", "AndroidKeyStore");
    generator.initialize(new KeyGenParameterSpec.Builder(
        id, KeyProperties.PURPOSE_SIGN | KeyProperties.PURPOSE_DECRYPT)
        .setKeySize(2048)
        .setDigests(KeyProperties.DIGEST_NONE, KeyProperties.DIGEST_SHA256,
            KeyProperties.DIGEST_SHA384, KeyProperties.DIGEST_SHA512)
        .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE,
            KeyProperties.ENCRYPTION_PADDING_RSA_PKCS1)
        .setSignaturePaddings(KeyProperties.SIGNATURE_PADDING_RSA_PKCS1,
            KeyProperties.SIGNATURE_PADDING_RSA_PSS)
        .setCertificateSubject(new X500Principal("CN=Studio Pairing"))
        .setCertificateSerialNumber(new BigInteger(128, random).add(BigInteger.ONE))
        .setCertificateNotBefore(new Date(time - 600000))
        .setCertificateNotAfter(new Date(time + 3600000))
        .build());
    KeyPair pair = generator.generateKeyPair();
    X509Certificate cert = (X509Certificate) store().getCertificate(id);
    cert.checkValidity();
    cert.verify(pair.getPublic());
    // Expose just this invitation's certificate, never another app keystore entry.
    return new X509KeyManager() {
      public String[] getClientAliases(String type, Principal[] issuers) { return null; }
      public String chooseClientAlias(String[] types, Principal[] issuers, Socket s) { return null; }
      public String[] getServerAliases(String type, Principal[] issuers) {
        return "RSA".equals(type) ? new String[] {id} : null;
      }
      public String chooseServerAlias(String type, Principal[] issuers, Socket s) {
        return "RSA".equals(type) ? id : null;
      }
      public PrivateKey getPrivateKey(String alias) {
        return id.equals(alias) ? pair.getPrivate() : null;
      }
      public X509Certificate[] getCertificateChain(String alias) {
        return id.equals(alias) ? new X509Certificate[] {cert} : null;
      }
    };
  }
}
