package dev.codexstudio.android;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.*;
import java.util.concurrent.TimeUnit;

/** Runs Android's own read-only utilities inside a fresh, private tree snapshot. */
final class ProjectCommands {
  static final String HELP =
      "Run an Android command on a read-only snapshot of the project. "
      + "Use relative paths, quotes for spaces, and up to four stages joined by |. "
      + "Available: pwd, ls, find (one root, -type f/d, -name, -iname, -path, -maxdepth, "
      + "-mindepth), cat, grep (-rinvEFHhlw, -m N), head/tail (-n N), wc, sort, uniq, "
      + "diff, cmp, sha256sum, echo. No shell expansion, redirects or chaining. "
      + "Use find for wildcards. Exit code 1 from grep means no matches, from diff means changed.";

  private static final String TOYBOX = "/system/bin/toybox";
  private static final int LIMIT = 48 * 1024;
  private static final int MAX_STAGES = 4;

  static String run(File directory, String command) throws IOException {
    File root = directory.getCanonicalFile();
    if (!root.isDirectory() || Files.isSymbolicLink(directory.toPath()))
      throw new IOException("Project snapshot unavailable.");
    List<List<String>> stages = plan(root, command);
    byte[] input = new byte[0];
    StringBuilder errors = new StringBuilder();
    long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(15);
    int status = 0;
    for (int i = 0; i < stages.size(); i++) {
      if (Thread.currentThread().isInterrupted())
        throw new IOException("Command cancelled.");
      ProcessBuilder builder = new ProcessBuilder(stages.get(i)).directory(root);
      builder.environment().clear();
      builder.environment().put("PATH", "/system/bin");
      builder.environment().put("LANG", "C.UTF-8");
      Process child = builder.start();
      boolean last = i == stages.size() - 1;
      Capture out = new Capture(child.getInputStream(), last ? LIMIT : LIMIT * 8);
      Capture err = new Capture(child.getErrorStream(), 4096);
      try {
        out.start();
        err.start();
        feed(child.getOutputStream(), input);
        long remaining = deadline - System.nanoTime();
        if (remaining <= 0 || !child.waitFor(remaining, TimeUnit.NANOSECONDS))
          throw new IOException("Command exceeded 15 seconds.");
        status = child.exitValue();
        out.join(1000);
        err.join(1000);
        if (out.isAlive() || err.isAlive() || out.failed || err.failed)
          throw new IOException("Could not read the command output.");
        errors.append(err.text());
        if (!last && out.truncated)
          throw new IOException("Pipeline too large. Narrow the search.");
        if (last || status != 0) {
          String result = "Exit code: " + status + "\n" + out.text() + errors;
          return result.replace(root.toString(), ".").replace(directory.toString(), ".");
        }
        input = out.bytes.toByteArray();
      } catch (InterruptedException cancelled) {
        Thread.currentThread().interrupt();
        throw new IOException("Command cancelled.");
      } finally {
        if (child.isAlive())
          child.destroyForcibly();
      }
    }
    throw new IOException("Expected a command.");
  }

  // Pipe I/O must not block cancellation or the timeout. No unbounded shell processes or streams.
  private static void feed(OutputStream sink, byte[] input) {
    Thread t = new Thread(() -> {
      try (OutputStream s = sink) {
        s.write(input);
      } catch (IOException ignored) {
        // A consumer like head can finish before reading its entire input.
      }
    }, "studio-stdin");
    t.setDaemon(true);
    t.start();
  }

  private static final class Capture extends Thread {
    final ByteArrayOutputStream bytes = new ByteArrayOutputStream();
    final InputStream source;
    final int max;
    boolean truncated, failed;

    Capture(InputStream source, int max) {
      super("studio-output");
      this.source = source;
      this.max = max;
      setDaemon(true);
    }

    public void run() {
      try (InputStream in = source) {
        byte[] chunk = new byte[8192];
        int n;
        while ((n = in.read(chunk)) != -1) {
          int keep = Math.min(max - bytes.size(), n);
          bytes.write(chunk, 0, keep);
          if (keep < n)
            truncated = true;
        }
      } catch (IOException e) {
        failed = true;
      }
    }

    String text() {
      return new String(bytes.toByteArray(), StandardCharsets.UTF_8)
          + (truncated ? "\n[truncated]\n" : "");
    }
  }

  // Parse and validate the entire pipeline before starting any process.
  static List<List<String>> plan(File root, String command) throws IOException {
    if (command == null || command.length() > 4096 || command.indexOf('\0') >= 0
        || command.indexOf('\r') >= 0 || command.indexOf('\n') >= 0)
      throw new IOException("Enter a single command line of up to 4096 characters.");
    List<List<String>> stages = new ArrayList<>();
    Deque<String> words = new ArrayDeque<>();
    StringBuilder word = new StringBuilder();
    char quote = 0;
    boolean active = false;
    for (int i = 0; i < command.length(); i++) {
      char c = command.charAt(i);
      if (c == '\\' && quote == 0) {
        if (++i == command.length())
          throw new IOException("Incomplete escape.");
        word.append(command.charAt(i));
        active = true;
      } else if (quote != 0) {
        if (quote == c)
          quote = 0;
        else
          word.append(c);
      } else if (c == '\'' || c == '"') {
        quote = c;
        active = true;
      } else if (c == '|' || Character.isWhitespace(c)) {
        if (active) {
          words.add(word.toString());
          word.setLength(0);
          active = false;
        }
        if (c == '|') {
          if (stages.size() >= MAX_STAGES - 1)
            throw new IOException("Use at most four pipeline stages.");
          stages.add(stage(root, words));
        }
      } else {
        if (";&<>$()".indexOf(c) >= 0 || c == 96)
          throw new IOException("Unsupported shell operator. Quote literal patterns.");
        word.append(c);
        active = true;
      }
    }
    if (quote != 0)
      throw new IOException("Unclosed quotation mark.");
    if (active)
      words.add(word.toString());
    stages.add(stage(root, words));
    return stages;
  }

  // Every operand is typed. For example grep patterns are never file paths, and uniq can
  // receive at most one path because its second path would be an output file.
  private static List<String> stage(File root, Deque<String> words) throws IOException {
    if (words.isEmpty() || words.size() > 128)
      throw new IOException("Each stage needs a command and no more than 127 arguments.");
    String cmd = words.remove();
    List<String> argv = new ArrayList<>(Arrays.asList(TOYBOX, cmd));
    String flags;
    switch (cmd) {
      case "pwd": flags = ""; break;
      case "ls": flags = "1aAlhRrSt"; break;
      case "cat": flags = "nETv"; break;
      case "grep": flags = "rinvEFHhlwcsqx"; break;
      case "head":
      case "tail": flags = ""; break;
      case "wc": flags = "clmw"; break;
      case "sort": flags = "bdfnru"; break;
      case "uniq": flags = "cdiu"; break;
      case "diff": flags = "Bbiqruw"; break;
      case "cmp": flags = "s"; break;
      case "sha256sum": flags = ""; break;
      case "echo":
        argv.addAll(words);
        words.clear();
        return argv;
      case "find":
        argv.add(!words.isEmpty() && !words.peek().startsWith("-")
                ? path(root, words.remove()) : ".");
        while (!words.isEmpty()) {
          String op = words.remove();
          String value = next(words);
          switch (op) {
            case "-type":
              if (!value.matches("[fd]"))
                throw new IOException("Use -type f or -type d.");
              break;
            case "-name":
            case "-iname":
            case "-path": break;
            case "-maxdepth":
            case "-mindepth": number(value); break;
            default: throw new IOException("Unsupported find predicate.");
          }
          argv.add(op);
          argv.add(value);
        }
        return argv;
      default: throw new IOException("Unsupported Android command. " + HELP);
    }
    while (!words.isEmpty() && words.peek().startsWith("-")) {
      String option = words.remove();
      if ("--".equals(option) || ("grep".equals(cmd) && "-e".equals(option)))
        break;
      if ("grep".equals(cmd) && "-R".equals(option)) {
        argv.add("-r");
      } else if (("head".equals(cmd) || "tail".equals(cmd)) && option.matches("-(n[0-9]*|[0-9]+)")) {
        argv.add("-n");
        argv.add(number("-n".equals(option) ? next(words) : option.replaceFirst("^-n?", "")));
      } else if ("grep".equals(cmd) && option.matches("-m[0-9]*")) {
        argv.add("-m");
        argv.add(number("-m".equals(option) ? next(words) : option.substring(2)));
      } else {
        if (flags.isEmpty() || !option.matches("-[" + flags + "]+"))
          throw new IOException("Unsupported " + cmd + " option.");
        argv.add(cmd.equals("ls") ? option.replace('a', 'A') : option);
      }
    }
    if ("grep".equals(cmd)) {
      argv.add("-e");
      argv.add(next(words));
    }
    if (("pwd".equals(cmd) && !words.isEmpty()) || ("uniq".equals(cmd) && words.size() > 1)
        || (("cmp".equals(cmd) || "diff".equals(cmd)) && words.size() != 2))
      throw new IOException("Invalid number of paths for " + cmd + ".");
    while (!words.isEmpty())
      argv.add(path(root, words.remove()));
    return argv;
  }

  private static String next(Deque<String> words) throws IOException {
    if (words.isEmpty())
      throw new IOException("Missing argument.");
    return words.remove();
  }

  private static String number(String value) throws IOException {
    if (!value.matches("[0-9]{1,5}"))
      throw new IOException("Expected a number from 0 to 99999.");
    return value;
  }

  private static String path(File root, String name) throws IOException {
    if (name.isEmpty() || name.startsWith("/") || name.indexOf('\\') >= 0)
      throw new IOException("Use project-relative paths.");
    File f = root;
    for (String part : name.split("/")) {
      if (part.isEmpty() || ".".equals(part))
        continue;
      if ("..".equals(part) || part.indexOf(':') >= 0)
        throw new IOException("Use project-relative paths.");
      f = new File(f, part);
      if (Files.isSymbolicLink(f.toPath()))
        throw new IOException("Symbolic links are not supported.");
    }
    // Always start paths with a dot so file names can never turn into command options.
    return ".".equals(name) || name.startsWith("./") ? name : "./" + name;
  }
}
