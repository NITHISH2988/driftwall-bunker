import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const PLAYGROUND = "https://play.rust-lang.org";
const WANDBOX = "https://wandbox.org/api";
const ONLINECOMPILER = "https://api.onlinecompiler.io/api";
const JDOODLE = "https://api.jdoodle.com/v1/execute";
const MAX_CODE = 64_000;
const CATALOG_TTL_MS = 15 * 60 * 1000;

let compilerCatalogCache: {
  expiresAt: number;
  compilers: Array<{ name: string; language: string; version: string }>;
} | null = null;
let compilerCatalogRequest: Promise<
  Array<{ name: string; language: string; version: string }>
> | null = null;

export type PlayResult = {
  success: boolean;
  exitDetail: string;
  stdout: string;
  stderr: string;
  code?: string;
  durationMs?: number;
  exitCode?: number;
  runner?: "wasm" | "onlinecompiler" | "jdoodle" | "wandbox" | "rust-playground";
};

const channel = z.enum(["stable", "beta", "nightly"]);
const edition = z.enum(["2015", "2018", "2021", "2024"]);
const mode = z.enum(["debug", "release"]);
const crateType = z.enum(["bin", "lib"]);
const code = z.string().min(1).max(MAX_CODE);
const stdinSchema = z.string().max(16_000).default("");
const catalogLanguage = z.enum(["Bash script", "C", "C++", "C#", "Crystal", "D", "Elixir", "Erlang", "Go", "Groovy", "Haskell", "Java", "JavaScript", "Julia", "Lazy K", "Lisp", "Lua", "Nim", "OCaml", "Pascal", "Perl", "PHP", "Pony", "Python", "R", "Ruby", "Rust", "Scala", "SQL", "Swift", "TypeScript", "Vim script", "Zig"]);

const onlineCompilerIds: Partial<Record<z.infer<typeof catalogLanguage>, string>> = {
  "Bash script": "bash-5.2", C: "gcc-15", "C++": "g++-15", "C#": "dotnet-csharp-10", Crystal: "crystal-1.22", D: "ldc-1.43", Elixir: "elixir-1.20", Erlang: "erlang-29", Go: "go-1.26", Groovy: "groovy-6.0", Haskell: "haskell-9.12", Java: "openjdk-25", JavaScript: "nodejs-24", Julia: "julia-1.13", Lisp: "sbcl-2.6", Lua: "lua-5.5", Nim: "nim-2.2", OCaml: "ocaml-5.4", Pascal: "fpc-3.2", Perl: "perl-5.44", PHP: "php-8.5", Python: "python-3.14", R: "r-4.6", Ruby: "ruby-4.0", Rust: "rust-1.93", Scala: "scala-3.10", SQL: "sqlite-3", Swift: "swift-6.4", TypeScript: "typescript-deno", Zig: "zig-0.17",
};

const jdoodleLanguages: Partial<Record<z.infer<typeof catalogLanguage>, { language: string; versionIndex: string }>> = {
  "Bash script": { language: "bash", versionIndex: "6" }, C: { language: "c", versionIndex: "7" }, "C++": { language: "cpp", versionIndex: "7" }, "C#": { language: "csharp", versionIndex: "6" }, Crystal: { language: "crystal", versionIndex: "1" }, D: { language: "d", versionIndex: "4" }, Elixir: { language: "elixir", versionIndex: "6" }, Erlang: { language: "erlang", versionIndex: "3" }, Go: { language: "go", versionIndex: "6" }, Groovy: { language: "groovy", versionIndex: "6" }, Haskell: { language: "haskell", versionIndex: "6" }, Java: { language: "java", versionIndex: "6" }, JavaScript: { language: "nodejs", versionIndex: "7" }, Julia: { language: "julia", versionIndex: "1" }, Lisp: { language: "clisp", versionIndex: "9" }, Lua: { language: "lua", versionIndex: "5" }, Nim: { language: "nim", versionIndex: "5" }, OCaml: { language: "ocaml", versionIndex: "4" }, Pascal: { language: "pascal", versionIndex: "3" }, Perl: { language: "perl", versionIndex: "6" }, PHP: { language: "php", versionIndex: "6" }, Python: { language: "python3", versionIndex: "6" }, R: { language: "r", versionIndex: "6" }, Ruby: { language: "ruby", versionIndex: "6" }, Rust: { language: "rust", versionIndex: "6" }, Scala: { language: "scala", versionIndex: "6" }, SQL: { language: "sql", versionIndex: "6" }, Swift: { language: "swift", versionIndex: "6" }, TypeScript: { language: "typescript", versionIndex: "1" }, Zig: { language: "zig", versionIndex: "0" },
};

export const runCatalogLanguage = createServerFn({ method: "POST" })
  .validator((input: unknown) =>
    z.object({ language: catalogLanguage, code, stdin: stdinSchema }).parse(input),
  )
  .handler(async ({ data }) => {
    const compilerId = onlineCompilerIds[data.language];
    if (compilerId) return runOnlineCompiler(compilerId, data.language, data.code, data.stdin);
    return runLegacyCatalogLanguage(data.language, data.code, data.stdin);
  });

async function runOnlineCompiler(compiler: string, language: string, code: string, stdin: string): Promise<PlayResult> {
  const key = process.env.ONLINECOMPILER_API_KEY?.trim();
  const endpoint = key ? `${ONLINECOMPILER}/run-code-sync/` : `${ONLINECOMPILER}/guest/run-code/`;
  const startedAt = performance.now();
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(key ? { authorization: key } : {}),
      },
      body: JSON.stringify({ compiler, code, input: stdin }),
      signal: AbortSignal.timeout(33_000),
    });
    const result = await response.json() as { output?: string; error?: string; status?: string; exit_code?: number; signal?: string | null; total?: string; time?: string; detail?: string };
    if (response.status === 429 || response.status === 503) {
      const retryAfter = Number(response.headers.get("retry-after") ?? "0");
      if (retryAfter > 0 && retryAfter <= 2) {
        await new Promise((resolve) => setTimeout(resolve, retryAfter * 1000));
        return runOnlineCompilerOnce(compiler, language, code, stdin, key, startedAt);
      }
      return await runJdoodleFallback(language, code, stdin) ?? fail("Runner busy", result.detail || "The hosted runner is at capacity. Try again shortly.");
    }
    if (!response.ok) {
      return await runJdoodleFallback(language, code, stdin) ?? fail(`Runner HTTP ${response.status}`, result.detail || "The hosted runner rejected this request.");
    }
    const exitCode = result.exit_code ?? (result.status === "success" ? 0 : 1);
    return {
      success: exitCode === 0 && !result.signal,
      exitDetail: `${language} · ${compiler}`,
      stdout: cap(result.output ?? ""),
      stderr: cap(result.error ?? ""),
      durationMs: providerDurationMs(result.total) ?? Math.max(1, Math.round(performance.now() - startedAt)),
      exitCode,
      runner: "onlinecompiler",
    };
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return await runJdoodleFallback(language, code, stdin) ?? fail(timedOut ? "Timed out" : "Runner unreachable", timedOut
      ? "That run took too long. Try a smaller program or check the hosted runner limits."
      : `The hosted runner could not complete this run. ${error instanceof Error ? error.message : "Network error"}`);
  }
}

async function runOnlineCompilerOnce(compiler: string, language: string, code: string, stdin: string, key: string | undefined, startedAt: number): Promise<PlayResult> {
  try {
    const response = await fetch(key ? `${ONLINECOMPILER}/run-code-sync/` : `${ONLINECOMPILER}/guest/run-code/`, {
      method: "POST",
      headers: { "content-type": "application/json", ...(key ? { authorization: key } : {}) },
      body: JSON.stringify({ compiler, code, input: stdin }),
      signal: AbortSignal.timeout(33_000),
    });
    const result = await response.json() as { output?: string; error?: string; status?: string; exit_code?: number; signal?: string | null; total?: string; detail?: string };
    if (!response.ok) return await runJdoodleFallback(language, code, stdin) ?? fail(`Runner HTTP ${response.status}`, result.detail || "The hosted runner rejected this request.");
    const exitCode = result.exit_code ?? (result.status === "success" ? 0 : 1);
    return { success: exitCode === 0 && !result.signal, exitDetail: `${language} · ${compiler}`, stdout: cap(result.output ?? ""), stderr: cap(result.error ?? ""), durationMs: providerDurationMs(result.total) ?? Math.max(1, Math.round(performance.now() - startedAt)), exitCode, runner: "onlinecompiler" };
  } catch (error) {
    return await runJdoodleFallback(language, code, stdin) ?? fail("Runner unreachable", error instanceof Error ? error.message : "Network error");
  }
}

async function runJdoodleFallback(language: string, code: string, stdin: string): Promise<PlayResult | null> {
  const clientId = process.env.JDOODLE_CLIENT_ID?.trim();
  const clientSecret = process.env.JDOODLE_CLIENT_SECRET?.trim();
  const config = jdoodleLanguages[language as z.infer<typeof catalogLanguage>];
  if (!clientId || !clientSecret || !config) return null;
  const startedAt = performance.now();
  try {
    const response = await fetch(JDOODLE, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ clientId, clientSecret, script: code, stdin, ...config }),
      signal: AbortSignal.timeout(28_000),
    });
    const result = await response.json() as { output?: string; statusCode?: number; memory?: string; cpuTime?: string; error?: string };
    if (!response.ok) return fail(`JDoodle HTTP ${response.status}`, result.error || "The backup runner rejected the request.");
    const exitCode = result.statusCode === 200 && !result.error ? 0 : result.statusCode ?? 1;
    return { success: exitCode === 0, exitDetail: `${language} · JDoodle`, stdout: cap(result.output ?? ""), stderr: cap(result.error ?? ""), durationMs: Math.max(1, Math.round(performance.now() - startedAt)), exitCode, runner: "jdoodle" };
  } catch (error) {
    return fail("Backup runner unreachable", error instanceof Error ? error.message : "Network error");
  }
}

async function runLegacyCatalogLanguage(language: z.infer<typeof catalogLanguage>, code: string, stdin: string): Promise<PlayResult> {
    try {
      const compilers = await getCompilerCatalog();
      const compiler = compilers.find((entry) => entry.language === language && !/head|experimental/i.test(entry.name));
      if (!compiler) return fail("Unavailable", `No stable ${language} compiler is currently available.`);
      const startedAt = performance.now();
      const response = await fetch(`${WANDBOX}/compile.json`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: AbortSignal.timeout(22_000),
        body: JSON.stringify({ compiler: compiler.name, code, save: false, stdin }),
      });
      const result = await response.json() as {
        status?: string; compiler_error?: string;
        compiler_output?: string; compiler_message?: string;
        program_output?: string; program_message?: string; program_error?: string;
        program_status?: string; signal?: string;
      };
      if (!response.ok) return fail(`Compiler HTTP ${response.status}`, result.compiler_message || "The compiler service rejected the request.");
      const stderr = [result.compiler_output, result.compiler_message, result.program_error, result.program_message].filter(Boolean).join("\n");
      const success = !result.compiler_error && !result.program_status && !result.signal && result.status === "0";
      return {
        success,
        exitDetail: `${language} · ${compiler.version}`,
        stdout: cap(result.program_output ?? ""),
        stderr: cap(stderr),
        durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
        exitCode: success ? 0 : Number(result.program_status || result.status || 1),
        runner: "wandbox",
      } satisfies PlayResult;
    } catch (error) {
      const timedOut = error instanceof Error && error.name === "TimeoutError";
      return fail(timedOut ? "Timed out" : "Compiler unreachable", timedOut
        ? "That run took too long. Try again with a smaller program."
        : `The compiler service could not complete this run. ${error instanceof Error ? error.message : "Network error"}`);
    }
}

async function getCompilerCatalog() {
  if (compilerCatalogCache && compilerCatalogCache.expiresAt > Date.now()) {
    return compilerCatalogCache.compilers;
  }

  if (!compilerCatalogRequest) {
    compilerCatalogRequest = (async () => {
      const response = await fetch(`${WANDBOX}/list.json`, {
        signal: AbortSignal.timeout(6_000),
      });
      if (!response.ok) throw new Error(`Compiler catalog returned HTTP ${response.status}.`);
      const compilers = await response.json() as Array<{
        name: string;
        language: string;
        version: string;
      }>;
      compilerCatalogCache = {
        compilers,
        expiresAt: Date.now() + CATALOG_TTL_MS,
      };
      return compilers;
    })().finally(() => {
      compilerCatalogRequest = null;
    });
  }

  return compilerCatalogRequest;
}

const runSchema = z.object({
  channel,
  edition,
  mode,
  crateType,
  tests: z.boolean(),
  backtrace: z.boolean(),
  code,
});

const formatSchema = z.object({ edition, code });

const clippySchema = z.object({ channel, edition, crateType, code });

function fail(exitDetail: string, stderr: string): PlayResult {
  return { success: false, exitDetail, stdout: "", stderr };
}

function cap(text: string): string {
  if (text.length <= 300_000) return text;
  return `${text.slice(0, 300_000)}\n\n… output truncated`;
}

function providerDurationMs(total: string | undefined): number | undefined {
  if (total === undefined) return undefined;
  const seconds = Number(total);
  return Number.isFinite(seconds) && seconds >= 0 ? Math.max(1, Math.round(seconds * 1000)) : undefined;
}

function normalize(raw: unknown, status: number): PlayResult {
  if (!raw || typeof raw !== "object") {
    return fail(`HTTP ${status}`, "The compiler returned an unreadable response.");
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.error === "string" && obj.success === undefined) {
    return fail("Rejected", obj.error);
  }
  return {
    success: Boolean(obj.success),
    exitDetail: String(obj.exitDetail ?? obj.exit_detail ?? ""),
    stdout: cap(String(obj.stdout ?? "")),
    stderr: cap(String(obj.stderr ?? "")),
    code: typeof obj.code === "string" ? cap(obj.code) : undefined,
  };
}

async function postPlay(path: string, body: unknown): Promise<PlayResult> {
  try {
    const response = await fetch(`${PLAYGROUND}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(28_000),
    });
    const raw: unknown = await response.json().catch(() => null);
    return normalize(raw, response.status);
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    if (timedOut) {
      return fail(
        "Timed out",
        "The compiler took too long. Try again, or shorten the program.",
      );
    }
    const message = error instanceof Error ? error.message : "Network error";
    return fail("Compiler unreachable", `Could not reach the Rust compiler. ${message}`);
  }
}

export const runRust = createServerFn({ method: "POST" })
  .validator((input: unknown) => runSchema.parse(input))
  .handler(async ({ data }) => postPlay("/execute", data));

export const formatRust = createServerFn({ method: "POST" })
  .validator((input: unknown) => formatSchema.parse(input))
  .handler(async ({ data }) => postPlay("/format", data));

export const clippyRust = createServerFn({ method: "POST" })
  .validator((input: unknown) => clippySchema.parse(input))
  .handler(async ({ data }) => postPlay("/clippy", data));

export const asmRust = createServerFn({ method: "POST" })
  .validator((input: unknown) => runSchema.parse(input))
  .handler(async ({ data }) =>
    postPlay("/compile", {
      ...data,
      target: "asm",
      assemblyFlavor: "intel",
      demangleAssembly: "demangle",
      processAssembly: "filter",
    }),
  );
