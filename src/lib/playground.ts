import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const PLAYGROUND = "https://play.rust-lang.org";
const WANDBOX = "https://wandbox.org/api";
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
};

const channel = z.enum(["stable", "beta", "nightly"]);
const edition = z.enum(["2015", "2018", "2021", "2024"]);
const mode = z.enum(["debug", "release"]);
const crateType = z.enum(["bin", "lib"]);
const code = z.string().min(1).max(MAX_CODE);
const stdinSchema = z.string().max(16_000).default("");
const catalogLanguage = z.enum(["Bash script", "C", "C++", "C#", "Crystal", "D", "Elixir", "Erlang", "Go", "Groovy", "Haskell", "Java", "JavaScript", "Julia", "Lazy K", "Lisp", "Lua", "Nim", "OCaml", "Pascal", "Perl", "PHP", "Pony", "Python", "R", "Ruby", "Rust", "Scala", "SQL", "Swift", "TypeScript", "Vim script", "Zig"]);

export const runCatalogLanguage = createServerFn({ method: "POST" })
  .validator((input: unknown) =>
    z.object({ language: catalogLanguage, code, stdin: stdinSchema }).parse(input),
  )
  .handler(async ({ data }) => {
    try {
      const compilers = await getCompilerCatalog();
      const compiler = compilers.find((entry) => entry.language === data.language && !/head|experimental/i.test(entry.name));
      if (!compiler) return fail("Unavailable", `No stable ${data.language} compiler is currently available.`);
      const startedAt = performance.now();
      const response = await fetch(`${WANDBOX}/compile.json`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: AbortSignal.timeout(22_000),
        body: JSON.stringify({ compiler: compiler.name, code: data.code, save: false, stdin: data.stdin }),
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
        exitDetail: `${data.language} · ${compiler.version}`,
        stdout: cap(result.program_output ?? ""),
        stderr: cap(stderr),
        durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
      } satisfies PlayResult;
    } catch (error) {
      const timedOut = error instanceof Error && error.name === "TimeoutError";
      return fail(timedOut ? "Timed out" : "Compiler unreachable", timedOut
        ? "That run took too long. Try again with a smaller program."
        : `The compiler service could not complete this run. ${error instanceof Error ? error.message : "Network error"}`);
    }
  });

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
