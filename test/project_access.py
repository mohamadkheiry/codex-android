"""Run real Android project tools against the in-memory document provider and a test UI."""

from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from project_tree import ROOT, SOURCES


STUBS = {
    "JSONObject": """
package org.json;
import java.util.HashMap;
public class JSONObject {
  public static final Object NULL = new Object();
  private final HashMap<String, Object> values = new HashMap<>();
  public JSONObject put(String name, Object value) { values.put(name, value); return this; }
  public Object opt(String name) { return values.get(name); }
  public String getString(String name) { return (String) opt(name); }
  public JSONObject getJSONObject(String name) { return (JSONObject) opt(name); }
}
""",
    "JSONArray": """
package org.json;
public class JSONArray {
  public JSONArray put(Object value) { return this; }
}
""",
    "JSONException": """
package org.json;
public class JSONException extends RuntimeException {}
""",
    "ProjectAccessTest": r"""
package dev.codexstudio.android;

import android.content.ContentResolver;
import android.net.Uri;
import java.io.*;
import java.nio.file.*;
import org.json.*;
import static dev.codexstudio.android.Engine.obj;

class Engine {
  static String clean(String s) { return s; }
  static JSONObject obj(Object... fields) {
    JSONObject o = new JSONObject();
    for (int i = 0; i < fields.length; i += 2) o.put((String) fields[i], fields[i+1]);
    return o;
  }
}
class Studio {
  File cache;
  ProjectTools tools = new ProjectTools(this);
  int approvals;
  boolean approve;
  File getCacheDir() { return cache; }
  void emit(String event, JSONObject item) {
    if ("approval".equals(event)) {
      approvals++;
      tools.decide(item.getString("id"), approve);
    }
  }
}
class ScriptJob {
  static final String HELP = "";
  static boolean handles(String cmd) { return cmd.equals("js demo.js"); }
  static String run(Studio ui, File dir, String cmd) throws IOException {
    assert dir.getParentFile().equals(ui.cache);
    Path file = dir.toPath().resolve("demo.js");
    assert Files.readString(file).equals("updated");
    Files.writeString(file, "copy only");
    return "Exit code: 0\n";
  }
}
public class ProjectAccessTest {
  static boolean run(Studio ui, ProjectTree folder, String tool, Object... fields) {
    JSONObject request = obj("tool", tool, "arguments", obj(fields), "full", true);
    return Boolean.TRUE.equals(ui.tools.invoke(folder, request).opt("success"));
  }
  public static void main(String[] args) throws Exception {
    Studio ui = new Studio();
    ui.cache = new File(args[0]);
    ProjectTree a = new ProjectTree(new ContentResolver(), new Uri("root", false));
    ProjectTree b = new ProjectTree(new ContentResolver(), new Uri("root", false));
    assert a.name.equals(b.name);
    ui.tools.startTurn(null);
    assert !run(ui, a, "project_create", "path", "demo.js", "text", "declined");
    assert !run(ui, a, "project_run", "command", "js demo.js");
    assert ui.approvals == 2 && a.list(".").equals("(empty folder)");
    ui.tools.cancel();

    ui.tools.startTurn(a);
    assert run(ui, a, "project_create", "path", "demo.js", "text", "original");
    assert run(ui, a, "project_edit", "path", "demo.js", "oldText", "original", "newText", "updated");
    assert run(ui, a, "project_run", "command", "js demo.js");
    assert a.read("demo.js").equals("updated") && ui.cache.list().length == 0;
    assert !run(ui, a, "project_create", "path", "demo.js", "text", "overwrite");
    assert !run(ui, a, "project_create", "path", "../outside", "text", "bad");
    assert !run(ui, a, "project_create", "path", ".env", "text", "bad");
    assert !run(ui, a, "project_run", "command", "cat ../outside");
    assert ui.approvals == 2;
    assert !run(ui, b, "project_create", "path", "demo.js", "text", "wrong project");
    assert ui.approvals == 3 && b.list(".").equals("(empty folder)");
    ui.tools.requireReview();
    assert !run(ui, a, "project_create", "path", "other.txt", "text", "declined");
    assert ui.approvals == 4;
    ui.approve = true;
    assert run(ui, a, "project_create", "path", "other.txt", "text", "approved");
    assert ui.approvals == 5 && a.read("other.txt").equals("approved");
    ui.tools.cancel();
    assert !run(ui, a, "project_create", "path", "late.txt", "text", "cancelled");
    assert ui.approvals == 5;
    System.out.println("Project access: default review, scoped automation, write verification, "
        + "snapshot isolation, revocation and cancellation passed.");
  }
}
""",
}


def main():
    with TemporaryDirectory() as td:
        directory = Path(td)
        cache = directory / "cache"
        cache.mkdir()
        sources = []
        for name, code in {**SOURCES, **STUBS}.items():
            file = directory / (name + ".java")
            file.write_text(code, encoding="utf-8")
            sources.append(file)
        for name in ("ProjectTree", "ProjectTools", "ProjectCommands"):
            sources.append(ROOT / "src" / (name + ".java"))
        subprocess.run(["javac", "-encoding", "UTF-8", "--release", "11",
                        "-d", td, *sources], check=True)
        subprocess.run(["java", "-ea", "-cp", td,
                        "dev.codexstudio.android.ProjectAccessTest", cache], check=True)


if __name__ == "__main__":
    main()
