import type { PlayResult } from "@/lib/playground";

export type BrowserLanguage = "javascript" | "typescript" | "python";

export async function runBrowserLanguage(input: {
  language: BrowserLanguage;
  code: string;
  stdin: string;
}): Promise<PlayResult> {
  const startedAt = performance.now();
  let code = input.code;
  if (input.language === "typescript") {
    try {
      const ts = await import("typescript");
      const result = ts.transpileModule(code, {
        compilerOptions: {
          target: ts.ScriptTarget.ES2022,
          module: ts.ModuleKind.None,
          sourceMap: false,
        },
        reportDiagnostics: true,
      });
      const errors = (result.diagnostics ?? []).filter((diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error);
      if (errors.length) {
        const stderr = errors.map((diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n")).join("\n");
        return { success: false, exitDetail: "TypeScript syntax error", stdout: "", stderr, exitCode: 1, durationMs: Math.max(1, Math.round(performance.now() - startedAt)), runner: "wasm" };
      }
      code = result.outputText;
    } catch (error) {
      return { success: false, exitDetail: "TypeScript could not be prepared", stdout: "", stderr: error instanceof Error ? error.message : "Transpilation failed.", exitCode: 1, durationMs: Math.max(1, Math.round(performance.now() - startedAt)), runner: "wasm" };
    }
  }

  return new Promise((resolve) => {
    const worker = new Worker("/workers/language-runner.js", { type: "module", name: `kiln-${input.language}` });
    let finished = false;
    const timeout = window.setTimeout(() => {
      finish({ success: false, exitDetail: "Timed out", stdout: "", stderr: "This run exceeded its time limit.", exitCode: 124, runner: "wasm" });
    }, input.language === "python" ? 60_000 : 10_000);

    function finish(result: PlayResult) {
      if (finished) return;
      finished = true;
      window.clearTimeout(timeout);
      worker.terminate();
      resolve({ ...result, durationMs: Math.max(1, Math.round(performance.now() - startedAt)), runner: "wasm" });
    }

    worker.onmessage = (event: MessageEvent<PlayResult>) => finish(event.data);
    worker.onerror = (event) => finish({ success: false, exitDetail: "Browser runner failed", stdout: "", stderr: event.message || "The browser worker stopped unexpectedly.", exitCode: 1, runner: "wasm" });
    worker.postMessage({ language: input.language, code, stdin: input.stdin });
  });
}
