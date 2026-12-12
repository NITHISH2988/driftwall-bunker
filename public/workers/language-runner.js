const nativePostMessage = self.postMessage.bind(self);
function lockNetwork() {
  Object.defineProperty(self, "fetch", {
    configurable: false,
    writable: false,
    value: () => Promise.reject(new TypeError("Network access is disabled in this workspace.")),
  });
  for (const name of ["XMLHttpRequest", "WebSocket", "EventSource", "SharedWorker", "postMessage"]) {
    try { Object.defineProperty(self, name, { value: undefined, configurable: false, writable: false }); } catch { /* Browser may expose a read-only property. */ }
  }
  try { Object.defineProperty(self, "importScripts", { value: undefined, configurable: false, writable: false }); } catch { /* Module workers do not support importScripts. */ }
}

function format(value) {
  if (typeof value === "string") return value;
  try {
    const json = JSON.stringify(value);
    return json === undefined ? String(value) : json;
  } catch {
    return String(value);
  }
}

function createConsole() {
  let stdout = "";
  let stderr = "";
  const emit = (target) => (...values) => {
    const line = `${values.map(format).join(" ")}\n`;
    if (target === "stderr") stderr += line;
    else stdout += line;
  };
  return {
    console: { log: emit("stdout"), info: emit("stdout"), warn: emit("stderr"), error: emit("stderr"), debug: emit("stdout") },
    read: () => ({ stdout, stderr }),
  };
}

self.onmessage = async (event) => {
  const { language, code, stdin = "" } = event.data ?? {};
  const startedAt = performance.now();
  const captured = createConsole();
  try {
    if (language === "python") {
      const { loadPyodide } = await import("/pyodide/pyodide.mjs");
      const lines = stdin.split(/\r?\n/);
      let nextLine = 0;
      let stdout = "";
      let stderr = "";
      const pyodide = await loadPyodide({
        indexURL: new URL("/pyodide/", self.location.origin).href,
        stdin: () => nextLine < lines.length ? lines[nextLine++] : null,
      });
      lockNetwork();
      pyodide.setStdout({ batched: (text) => { stdout += `${text}\n`; } });
      pyodide.setStderr({ batched: (text) => { stderr += `${text}\n`; } });
      await pyodide.runPythonAsync(code);
      nativePostMessage({ success: true, exitDetail: "Python · Pyodide", stdout, stderr, exitCode: 0, durationMs: Math.max(1, Math.round(performance.now() - startedAt)), runner: "wasm" });
      return;
    }

    lockNetwork();
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
    const inputLines = stdin.split(/\r?\n/);
    let nextInputLine = 0;
    const readLine = () => nextInputLine < inputLines.length ? inputLines[nextInputLine++] : null;
    const execute = new AsyncFunction("console", "readLine", `"use strict";\n${code}`);
    await execute(captured.console, readLine);
    const output = captured.read();
    nativePostMessage({ success: true, exitDetail: `${language === "typescript" ? "TypeScript" : "JavaScript"} · Web Worker`, ...output, exitCode: 0, durationMs: Math.max(1, Math.round(performance.now() - startedAt)), runner: "wasm" });
  } catch (error) {
    const output = captured.read();
    nativePostMessage({ success: false, exitDetail: "Program error", ...output, stderr: `${output.stderr}${error instanceof Error ? error.stack || error.message : String(error)}`, exitCode: 1, durationMs: Math.max(1, Math.round(performance.now() - startedAt)), runner: "wasm" });
  }
};
