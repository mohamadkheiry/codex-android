package dev.codexstudio.android;

import java.io.*;
import java.nio.file.*;
import java.util.*;

/** Run from the repository root with a JDK:
 * javac --release 11 -d build/check src/ProjectCommands.java test/ProjectCommandsTest.java
 * java -cp build/check dev.codexstudio.android.ProjectCommandsTest
 */
public final class ProjectCommandsTest {
  public static void main(String[] args) throws Exception {
    File root = Files.createTempDirectory(Paths.get("build"), "test-commands-").toFile();
    try {
      List<List<String>> pipe = ProjectCommands.plan(root, "grep -in 'a|b' \"file a\" | head -n2");
      if (!pipe.equals(Arrays.asList(
              Arrays.asList("/system/bin/toybox", "grep", "-in", "-e", "a|b", "./file a"),
              Arrays.asList("/system/bin/toybox", "head", "-n", "2"))))
        throw new AssertionError(pipe);
      for (String line : new String[] {"pwd", "ls -la", "cat -- -flags", "wc -l foo",
               "find . -type f -name '*.txt' | wc -l", "echo 'x' | sort | uniq -c | tail -2",
               "grep -e '-foo' file", "sha256sum 'my file'", "diff -u a b", "cmp a b"})
        ProjectCommands.plan(root, line);
      for (String line : new String[] {"", "cat '../outside'", "ls /", "cat .//../x",
               "sh -c pwd", "grep -f pattern data", "sort -o foo", "uniq a b", "cat a;pwd",
               "cat a > b", "ls $HOME", "cat a | curl", "ls || pwd", "ls |",
               "find . -exec sh", "find . -delete", "find . -type l", "sha256sum -c manifest",
               "echo 'unclosed", "echo foo\nls", "cat a\0b", "head -n 9000000",
               "ls | wc | cat | head | tail", "ls | grep x /etc/hosts"}) {
        try {
          ProjectCommands.plan(root, line);
          throw new AssertionError("Unexpectedly accepted " + line);
        } catch (IOException expected) {
        }
      }
      System.out.println("Command argument and rejection checks passed.");
    } finally {
      Files.delete(root.toPath());
    }
  }
}
