// Runs in a disposable worker after explicit per-script consent.
self.onmessage = async function start({ data: { files, path, python } }) {
  self.onmessage = null;
  let output = "";
  const respond = self.postMessage.bind(self);
  const printLine = (...items) => {
    if (output.length < 48000) output += items.map(String).join(" ").slice(0, 48000) + "\n";
    if (output.length > 48000) output = output.slice(0, 48000) + "\n[truncated]\n";
  };
  try {
    if (!Object.hasOwn(files, path)) throw Error("Script is missing from this project.");
    if (python) {
      const mp = await loadMicroPython({
        url: "data:application/wasm;base64,__MP_WASM__",
        stdout: printLine, stderr: printLine, heapsize: 8 * 1024 * 1024, stdin: () => null,
      });
      const fs = mp.FS;
      fs.mkdir("/project");
      fs.chdir("/project");
      for (const [name, text] of Object.entries(files)) {
        const parent = name.split("/").slice(0, -1).join("/");
        if (parent) fs.mkdirTree(parent);
        fs.writeFile(name, text);
      }
      mp.globals.set("__file__", path);
      mp.runPython("import sys\nsys.path.insert(0, '/project')\nsys.path.insert(0, '/project/' + '/'.join(__file__.split('/')[:-1]))\nsys.argv[:] = [__file__]");
      mp.runPython(files[path]);
    } else {
      const modules = new Map();
      const log = { log: printLine, info: printLine, error: printLine, warn: printLine };
      function runFile(name) {
        if (modules.has(name)) return modules.get(name).exports;
        if (!Object.hasOwn(files, name)) throw Error("Missing module " + name);
        const unit = { exports: {} };
        modules.set(name, unit);
        const require = id => {
          if (!/^\.{1,2}\//.test(id)) throw Error("Only project-relative modules are available.");
          const parts = name.split("/").slice(0, -1);
          for (const s of id.split("/")) {
            if (s === "..") {
              if (!parts.length) throw Error("Outside project");
              parts.pop();
            } else if (s && s !== ".") parts.push(s);
          }
          const target = parts.join("/");
          return runFile(Object.hasOwn(files, target) ? target : target + ".js");
        };
        const evaluate = new Function("require", "module", "exports", "console", "files",
            '"use strict";\n' + files[name] + "\n");
        evaluate(require, unit, unit.exports, log, files);
        return unit.exports;
      }
      await runFile(path);
    }
    respond("Exit code: 0\n" + output);
  } catch (e) {
    respond("Exit code: 1\n" + output + String(e));
  }
};
