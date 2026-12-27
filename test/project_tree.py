"""Run ProjectTree against a fault-injecting in-memory SAF provider using a JDK."""

import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory


ROOT = Path(__file__).resolve().parents[1]
SOURCES = {
    "Uri": """
package android.net;
public class Uri {
  public final String id;
  public final boolean children;
  public Uri(String id, boolean children) { this.id = id; this.children = children; }
  public String getScheme() { return "content"; }
  public String getAuthority() { return "test"; }
}
""",
    "DocumentsContract": """
package android.provider;
import android.net.Uri;
import android.content.ContentResolver;
public class DocumentsContract {
  public static final String EXTRA_LOADING = "loading", EXTRA_ERROR = "error";
  public static class Document {
    public static final String COLUMN_DOCUMENT_ID = "id", COLUMN_DISPLAY_NAME = "name",
        COLUMN_MIME_TYPE = "mime", COLUMN_FLAGS = "flags", COLUMN_SIZE = "size",
        MIME_TYPE_DIR = "directory";
    public static final int FLAG_VIRTUAL_DOCUMENT = 512, FLAG_PARTIAL = 8192;
  }
  public static boolean isTreeUri(Uri u) { return u.id.equals("root"); }
  public static String getTreeDocumentId(Uri u) { return u.id; }
  public static String getDocumentId(Uri u) { return u.id; }
  public static Uri buildTreeDocumentUri(String authority, String id) { return new Uri(id, false); }
  public static Uri buildDocumentUriUsingTree(Uri t, String id) { return new Uri(id, false); }
  public static Uri buildChildDocumentsUriUsingTree(Uri t, String id) { return new Uri(id, true); }
  public static Uri createDocument(ContentResolver cr, Uri parent, String mime, String name) {
    return cr.add(parent.id, name, mime, new byte[0]);
  }
  public static boolean deleteDocument(ContentResolver cr, Uri u) {
    return cr.rows.remove(u.id) != null;
  }
}
""",
    "Cursor": """
package android.database;
import java.util.*;
public class Cursor implements AutoCloseable {
  public final List<Object[]> rows = new ArrayList<>();
  private int index = -1;
  public boolean moveToFirst() { index = -1; return moveToNext(); }
  public boolean moveToNext() { return ++index < rows.size(); }
  public boolean isNull(int col) { return rows.get(index)[col] == null; }
  public String getString(int col) { return (String) rows.get(index)[col]; }
  public int getInt(int col) { return (int) rows.get(index)[col]; }
  public long getLong(int col) { return ((byte[]) rows.get(index)[col]).length; }
  public Cursor getExtras() { return this; }
  public boolean getBoolean(String key) { return false; }
  public boolean containsKey(String key) { return false; }
  public void close() {}
}
""",
    "ContentResolver": """
package android.content;
import android.database.Cursor;
import android.net.Uri;
import java.io.*;
import java.util.*;
public class ContentResolver {
  public final Map<String, Object[]> rows = new HashMap<>();
  int seq;
  public boolean fail, revoked;
  public ContentResolver() {
    rows.put("root", new Object[]{"root", "Demo", "directory", 0, new byte[0], ""});
  }
  public Uri add(String parent, String name, String mime, byte[] data) {
    String id = "opaque:id/" + ++seq;
    rows.put(id, new Object[]{id, name, mime, 0, data, parent});
    return new Uri(id, false);
  }
  public Cursor query(Uri u, String[] q, String a, String[] b, String c) {
    if (revoked) throw new SecurityException();
    Cursor cursor = new Cursor();
    for (Object[] row : rows.values())
      if (u.id.equals(row[u.children ? 5 : 0])) cursor.rows.add(row);
    return cursor;
  }
  public InputStream openInputStream(Uri u) {
    return new ByteArrayInputStream((byte[]) rows.get(u.id)[4]);
  }
  public OutputStream openOutputStream(Uri u, String mode) {
    if (!"wt".equals(mode)) throw new AssertionError(mode);
    return new ByteArrayOutputStream() {
      @Override public void close() throws IOException {
        rows.get(u.id)[4] = fail ? Arrays.copyOf(toByteArray(), size() / 2) : toByteArray();
        if (fail) {
          fail = false;
          throw new IOException("injected partial write");
        }
      }
    };
  }
}
""",
    "ProjectTreeTest": r"""
package dev.codexstudio.android;
import android.content.ContentResolver;
import android.net.Uri;
import java.io.*;
import java.nio.file.*;
public class ProjectTreeTest {
  interface Action { void run() throws IOException; }
  static void rejected(Action action) {
    try { action.run(); throw new AssertionError("Unexpected success"); }
    catch (IOException expected) {}
  }
  public static void main(String[] args) throws Exception {
    ContentResolver cr = new ContentResolver();
    ProjectTree tree = new ProjectTree(cr, new Uri("root", false));
    assert tree.name.equals("Demo");
    cr.add("root", ".env.local", "text", new byte[0]);
    cr.add("root", ".git", "directory", new byte[0]);
    cr.add("root", "../outside", "text", new byte[0]);
    assert tree.list(".").equals("(empty folder)");
    String path = "src/تست.txt";
    tree.write(path, null, "سلام\n");
    assert tree.list("").equals("src/\n");
    assert tree.list("src").equals("تست.txt\n");
    assert tree.read(path).equals("سلام\n");
    rejected(() -> tree.write(path, null, "duplicate"));
    rejected(() -> tree.write(path, "stale", "new"));
    rejected(() -> tree.write(path, "سلام\n", "\u0000"));
    cr.fail = true;
    rejected(() -> tree.write(path, "سلام\n", "replacement"));
    assert tree.read(path).equals("سلام\n");
    tree.write(path, "سلام\n", "edited");
    assert tree.read(path).equals("edited");
    cr.fail = true;
    rejected(() -> tree.write("partial", null, "replacement"));
    assert !tree.list("").contains("partial");
    for (String invalid : new String[]{"", ".", "../outside", "/absolute", "a//b", "src/..",
        ".env.local", ".git/hooks/action", "a\\b", "dir:a", "key.pem", "too\nmany"}) {
      rejected(() -> tree.write(invalid, null, "x"));
      rejected(() -> tree.read(invalid));
    }
    cr.add("root", "bad.bin", "file", new byte[]{(byte)0xff});
    cr.add("root", "large.dat", "file", new byte[262145]);
    rejected(() -> tree.read("bad.bin"));
    rejected(() -> tree.read("large.dat"));
    Path dir = Files.createTempDirectory(Paths.get(args[0]), "snapshot");
    tree.snapshot(dir.toFile());
    assert Files.readString(dir.resolve(path)).equals("edited");
    try (var files = Files.walk(dir)) { assert files.count() == 3; }
    rejected(() -> tree.snapshot(dir.toFile()));
    cr.revoked = true;
    rejected(() -> tree.read(path));
    cr.revoked = false;
    cr.add("root", "src", "directory", new byte[0]);
    rejected(() -> tree.list(""));
    System.out.println("ProjectTree passed: paths, UTF-8, conflicts, rollback, filtering and snapshots.");
  }
}
""",
}


def main():
    with TemporaryDirectory() as directory:
        paths = []
        for name, source in SOURCES.items():
            path = Path(directory) / (name + ".java")
            path.write_text(source, encoding="utf-8")
            paths.append(path)
        subprocess.run(
            ["javac", "-encoding", "UTF-8", "--release", "11", "-d", directory,
             ROOT / "src" / "ProjectTree.java", *paths],
            check=True,
        )
        subprocess.run(
            ["java", "-ea", "-cp", directory, "dev.codexstudio.android.ProjectTreeTest", directory],
            check=True,
        )


if __name__ == "__main__":
    main()
