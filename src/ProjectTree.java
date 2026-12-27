package dev.codexstudio.android;

import android.content.ContentResolver;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.provider.DocumentsContract.Document;
import java.io.*;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;

/** Project documents are reached only by walking children of the selected SAF tree. */
final class ProjectTree {
  private static final int MAX_BYTES = 256 * 1024, MAX_DEPTH = 32, MAX_CHILDREN = 4096;
  private static final String[] COLUMNS = {Document.COLUMN_DOCUMENT_ID, Document.COLUMN_DISPLAY_NAME,
      Document.COLUMN_MIME_TYPE, Document.COLUMN_FLAGS, Document.COLUMN_SIZE};
  private static final Set<String> IGNORED = new HashSet<>(Arrays.asList(
      ".git", ".hg", ".svn", ".gradle", ".cache", ".next", ".venv", "venv", "__pycache__",
      "node_modules", "target", "build", "dist", "out", ".codex", ".ssh", ".aws", ".gnupg",
      ".kube", ".docker", ".npmrc", ".netrc", ".pypirc", ".git-credentials", ".secrets",
      "auth.json", "credentials.json", "google-services.json", "local.properties",
      "keystore.properties", "gradle.properties", "id_rsa", "id_dsa", "id_ed25519", "id_ecdsa"));
  private final ContentResolver cr;
  private final Entry root;
  final Uri uri;
  final String name;

  ProjectTree(ContentResolver cr, Uri tree) throws IOException {
    if (cr == null || tree == null || !"content".equals(tree.getScheme())
        || tree.getAuthority() == null || !DocumentsContract.isTreeUri(tree))
      throw new IOException("Choose a project folder with the Android picker.");
    this.cr = cr;
    try {
      String id = DocumentsContract.getTreeDocumentId(tree);
      uri = DocumentsContract.buildTreeDocumentUri(tree.getAuthority(), id);
      try (Cursor c = query(document(id))) {
        if (!c.moveToFirst())
          throw new IOException("The selected folder is no longer available.");
        root = new Entry(c);
        if (!root.dir || !id.equals(root.id) || !allowed(root.name) || c.moveToNext())
          throw new IOException("Choose a project folder, outside private or generated folders.");
        name = root.name;
      }
    } catch (RuntimeException e) {
      throw unavailable(e);
    }
  }

  private static IOException unavailable(Exception e) {
    return new IOException("Cannot access this project. Check the folder permission and reopen it.", e);
  }

  private static final class Entry {
    final String id, name;
    final boolean dir, skip;
    final long size;

    Entry(Cursor c) throws IOException {
      id = c.getString(0);
      name = c.getString(1);
      dir = Document.MIME_TYPE_DIR.equals(c.getString(2));
      skip = (c.getInt(3) & (Document.FLAG_VIRTUAL_DOCUMENT | Document.FLAG_PARTIAL)) != 0;
      size = c.isNull(4) ? -1 : c.getLong(4);
      if (id == null || id.isEmpty())
        throw new IOException("The document provider returned an invalid item.");
    }
  }

  // A component is a display name, never a document ID or a filesystem path from the model.
  private static boolean allowed(String s) {
    if (s == null || s.isEmpty() || s.equals(".") || s.equals("..") || !s.equals(s.trim())
        || s.indexOf('/') >= 0 || s.indexOf('\\') >= 0 || s.indexOf(':') >= 0
        || s.getBytes(StandardCharsets.UTF_8).length > 255)
      return false;
    for (int i = 0; i < s.length(); i++) {
      char ch = s.charAt(i);
      if (Character.isISOControl(ch) || ch >= 0x2028 && ch <= 0x202e || ch >= 0x2066 && ch <= 0x2069)
        return false;
    }
    String key = s.toLowerCase(Locale.ROOT);
    return !IGNORED.contains(key) && !key.startsWith(".env") && !key.startsWith("service-account")
        && !key.endsWith(".pem") && !key.endsWith(".p12") && !key.endsWith(".pfx")
        && !key.endsWith(".jks") && !key.endsWith(".keystore") && !key.endsWith(".key");
  }

  static void validatePath(String path) throws IOException {
    parts(path);
  }

  private static String[] parts(String path) throws IOException {
    if (path == null || path.length() > 2048)
      throw new IOException("Use a short project-relative path.");
    String[] parts = path.split("/", -1);
    if (parts.length > MAX_DEPTH)
      throw new IOException("Project paths can have up to 32 components.");
    for (String part : parts)
      if (!allowed(part))
        throw new IOException("Invalid or excluded project path. Use relative names separated by /.");
    return parts;
  }

  private Uri document(String id) {
    return DocumentsContract.buildDocumentUriUsingTree(uri, id);
  }

  private Cursor query(Uri target) throws IOException {
    Cursor c = cr.query(target, COLUMNS, null, null, null);
    if (c == null)
      throw new IOException("The document provider is unavailable.");
    if (c.getExtras().getBoolean(DocumentsContract.EXTRA_LOADING)
        || c.getExtras().containsKey(DocumentsContract.EXTRA_ERROR)) {
      c.close();
      throw new IOException("This folder is unavailable or still loading. Try again.");
    }
    return c;
  }

  private Map<String, Entry> children(Entry parent) throws IOException {
    if (!parent.dir)
      throw new IOException("Expected a project folder.");
    Map<String, Entry> result = new TreeMap<>();
    Uri items = DocumentsContract.buildChildDocumentsUriUsingTree(uri, parent.id);
    try (Cursor c = query(items)) {
      int count = 0;
      while (c.moveToNext()) {
        if (++count > MAX_CHILDREN)
          throw new IOException("Select a folder with fewer than 4,096 entries per directory.");
        Entry e = new Entry(c);
        if (!allowed(e.name))
          continue;
        if (parent.id.equals(e.id) || root.id.equals(e.id) || result.put(e.name, e) != null)
          throw new IOException("The provider returned ambiguous filenames or a cyclic directory.");
      }
    }
    return result;
  }

  private Entry create(Entry parent, String name, boolean dir) throws IOException {
    Uri created = DocumentsContract.createDocument(
        cr, document(parent.id), dir ? Document.MIME_TYPE_DIR : "application/octet-stream", name);
    if (created == null || !uri.getAuthority().equals(created.getAuthority()))
      throw new IOException("The provider could not create the requested item.");
    String id = DocumentsContract.getDocumentId(created);
    Entry actual = children(parent).get(name);
    if (actual == null || !actual.id.equals(id) || actual.dir != dir || actual.skip)
      throw new IOException("The provider changed the requested filename. Review the project folder.");
    return actual;
  }

  private Entry resolve(String[] parts, int count, boolean mkdir) throws IOException {
    Entry current = root;
    Set<String> seen = new HashSet<>();
    seen.add(root.id);
    for (int i = 0; i < count; i++) {
      Entry next = children(current).get(parts[i]);
      if (next == null && mkdir)
        next = create(current, parts[i], true);
      if (next == null || next.skip || !seen.add(next.id))
        throw new FileNotFoundException("Cannot find or open that project item.");
      current = next;
    }
    return current;
  }

  synchronized String list(String relativeDir) throws IOException {
    try {
      String[] path = "".equals(relativeDir) || ".".equals(relativeDir)
          ? new String[0] : parts(relativeDir);
      StringBuilder out = new StringBuilder();
      for (Entry e : children(resolve(path, path.length, false)).values()) {
        if (e.skip)
          continue;
        if (out.length() > 48000) {
          out.append("[Listing truncated]\n");
          break;
        }
        out.append(e.name).append(e.dir ? "/\n" : "\n");
      }
      return out.length() == 0 ? "(empty folder)" : out.toString();
    } catch (RuntimeException e) {
      throw unavailable(e);
    }
  }

  private static final class NotText extends IOException {
    NotText() {
      super("Only UTF-8 text files of up to 256 KiB are supported.");
    }
  }

  private static String decode(byte[] bytes) throws NotText {
    if (bytes.length > MAX_BYTES)
      throw new NotText();
    try {
      String s = StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(bytes)).toString();
      if (s.indexOf(0) >= 0)
        throw new NotText();
      return s;
    } catch (CharacterCodingException e) {
      throw new NotText();
    }
  }

  private byte[] bytes(Entry e) throws IOException {
    if (e.dir || e.skip)
      throw new IOException("Choose a regular project file.");
    try (InputStream input = cr.openInputStream(document(e.id))) {
      if (input == null)
        throw new IOException("Could not read the file.");
      ByteArrayOutputStream data = new ByteArrayOutputStream();
      byte[] buf = new byte[8192];
      int n;
      while ((n = input.read(buf)) != -1) {
        if (data.size() + n > MAX_BYTES)
          throw new NotText();
        data.write(buf, 0, n);
      }
      return data.toByteArray();
    }
  }

  synchronized String read(String path) throws IOException {
    try {
      String[] names = parts(path);
      return decode(bytes(resolve(names, names.length, false)));
    } catch (RuntimeException e) {
      throw unavailable(e);
    }
  }

  private void save(Entry file, byte[] value) throws IOException {
    try (OutputStream out = cr.openOutputStream(document(file.id), "wt")) {
      if (out == null)
        throw new IOException("The provider did not allow this write.");
      out.write(value);
    }
    if (!Arrays.equals(value, bytes(file)))
      throw new IOException("The provider did not save the requested text.");
  }

  synchronized String write(String path, String before, String after) throws IOException {
    if (after == null || after.length() > MAX_BYTES)
      throw new NotText();
    byte[] replacement = after.getBytes(StandardCharsets.UTF_8);
    if (!after.equals(decode(replacement)))
      throw new NotText();
    try {
      String[] names = parts(path);
      Entry parent = resolve(names, names.length - 1, before == null);
      String leaf = names[names.length - 1];
      Entry file = children(parent).get(leaf);
      if (before == null) {
        if (file != null)
          throw new IOException("File already exists. Read it again before editing.");
        file = create(parent, leaf, false);
      } else if (file == null) {
        throw new IOException("File was removed or renamed. Read the folder again.");
      }
      byte[] backup = bytes(file);
      if (!decode(backup).equals(before == null ? "" : before))
        throw new IOException("File changed. Read it again before editing.");
      if (Arrays.equals(backup, replacement))
        return before == null ? "Created " + path : "Unchanged " + path;
      try {
        save(file, replacement);
      } catch (IOException | RuntimeException error) {
        // SAF has no provider-independent atomic replace. Restore only if the failed
        // write left our partial data, never overwrite unrelated concurrent changes.
        try {
          byte[] now = bytes(file);
          if (Arrays.equals(now, replacement))
            return (before == null ? "Created " : "Updated ") + path;
          if (!Arrays.equals(now, backup)) {
            if (now.length > replacement.length
                || !Arrays.equals(now, Arrays.copyOf(replacement, now.length)))
              throw new IOException("The document changed during the write.");
            save(file, backup);
          }
          if (before == null && !DocumentsContract.deleteDocument(cr, document(file.id)))
            throw new IOException("Could not remove the failed new file.");
        } catch (IOException | RuntimeException rollback) {
          throw new IOException("Write failed and recovery could not be verified. Check the file.", rollback);
        }
        throw new IOException("Write failed. The original contents were preserved.", error);
      }
      return (before == null ? "Created " : "Updated ") + path;
    } catch (RuntimeException e) {
      throw unavailable(e);
    }
  }

  // Only an empty, app-owned directory is passed in. The caller discards it after each command.
  synchronized void snapshot(File directory) throws IOException {
    try {
      Path path = directory.toPath();
      if (!Files.isDirectory(path, LinkOption.NOFOLLOW_LINKS))
        throw new IOException("A fresh command directory is required.");
      try (DirectoryStream<Path> files = Files.newDirectoryStream(path)) {
        if (files.iterator().hasNext())
          throw new IOException("The command directory must be empty.");
      }
      new Snapshot().copy(root, path, 0);
    } catch (RuntimeException e) {
      throw unavailable(e);
    }
  }

  private final class Snapshot {
    private final Set<String> visited = new HashSet<>();
    private int count, total;

    void copy(Entry folder, Path target, int depth) throws IOException {
      if (depth >= MAX_DEPTH || visited.size() >= 512 || !visited.add(folder.id))
        throw new IOException("Project is too deep or has too many folders. Choose a smaller folder.");
      for (Entry e : children(folder).values()) {
        if (Thread.currentThread().isInterrupted())
          throw new InterruptedIOException("Snapshot cancelled.");
        if (e.skip)
          continue;
        Path next = target.resolve(e.name);
        if (e.dir) {
          copy(e, Files.createDirectory(next), depth + 1);
        } else if (e.size <= MAX_BYTES) {
          byte[] value;
          try {
            value = bytes(e);
            decode(value);
          } catch (NotText binary) {
            continue;
          }
          total += value.length;
          if (++count > 1500 || total > 16 * 1024 * 1024)
            throw new IOException("The command snapshot limit is 1,500 text files and 16 MiB.");
          Files.write(next, value, StandardOpenOption.CREATE_NEW, StandardOpenOption.WRITE);
        }
      }
    }
  }
}
