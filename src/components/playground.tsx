import { useEffect, useMemo, useRef, useState } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CodeEditor, type CodeEditorHandle } from "@/components/code-editor";
import { parseDiagnostics, type Diagnostic } from "@/lib/diagnostics";
import { defaultExample, examples } from "@/lib/examples";
import { asmRust, clippyRust, formatRust, runRust, type PlayResult } from "@/lib/playground";
import {
  buildHash,
  defaultSettings,
  readHash,
  readSession,
  writeSession,
  type Settings,
} from "@/lib/session";
import { cn } from "@/lib/cn";

type Tab = "program" | "compiler" | "assembly";
type Action = "run" | "format" | "clippy" | "asm";

const selectClass =
  "h-11 shrink-0 rounded-lg border border-border bg-bg px-2 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper";

export function Playground({ onBack }: { onBack?: () => void }) {
  const hello = defaultExample;
  const [exampleId, setExampleId] = useState<string | null>(hello.id);
  const [code, setCode] = useState(hello.code);
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [hydrated, setHydrated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("Ready");
  const [tab, setTab] = useState<Tab>("program");
  const [program, setProgram] = useState("");
  const [compiler, setCompiler] = useState("");
  const [assembly, setAssembly] = useState("");
  const [hasRun, setHasRun] = useState(false);
  const [stale, setStale] = useState(false);
  const [ok, setOk] = useState(true);
  const [copied, setCopied] = useState(false);
  const [diagnostics, setDiagnostics] = useState<Diagnostic[]>([]);

  const editorRef = useRef<CodeEditorHandle>(null);
  const codeRef = useRef(code);
  const busyRef = useRef(false);
  const actionsRef = useRef({ run: () => {}, format: () => {} });
  codeRef.current = code;

  const selected = examples.find((item) => item.id === exampleId) ?? null;
  const lineCount = useMemo(() => code.split("\n").length, [code]);
  const errorCount = diagnostics.filter((item) => item.severity === "error").length;
  const warnCount = diagnostics.filter((item) => item.severity === "warning").length;

  useEffect(() => {
    const fromHash = readHash(window.location.hash);
    if (fromHash) {
      setCode(fromHash.code);
      setSettings(fromHash.settings);
      setExampleId(null);
    } else {
      const saved = readSession();
      if (saved) {
        setCode(saved.code);
        setSettings(saved.settings);
        setExampleId(saved.exampleId);
      }
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const id = window.setTimeout(() => {
      writeSession({ code, settings, exampleId });
    }, 300);
    return () => window.clearTimeout(id);
  }, [code, settings, exampleId, hydrated]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return;
      if (event.key === "Enter") {
        event.preventDefault();
        actionsRef.current.run();
      } else if (event.key.toLowerCase() === "s") {
        event.preventDefault();
        actionsRef.current.format();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function patchSettings(patch: Partial<Settings>) {
    setSettings((current) => ({ ...current, ...patch }));
  }

  function loadExample(id: string) {
    const example = examples.find((item) => item.id === id);
    if (!example) return;
    setExampleId(example.id);
    setCode(example.code);
    setSettings((current) => ({ ...current, tests: Boolean(example.tests) }));
    setProgram("");
    setCompiler("");
    setAssembly("");
    setDiagnostics([]);
    setHasRun(false);
    setStale(false);
    setOk(true);
    setTab("program");
    setNote("Ready");
  }

  function onEdit(next: string) {
    setCode(next);
    setExampleId(null);
    if (hasRun) setStale(true);
  }

  async function perform(action: Action) {
    if (busyRef.current) return;
    if (!code.trim()) {
      setNote("Write some Rust first");
      return;
    }
    const snapshot = code;
    busyRef.current = true;
    setBusy(true);
    setNote(
      action === "format"
        ? "Formatting"
        : action === "clippy"
          ? "Linting"
          : action === "asm"
            ? "Assembling"
            : settings.tests
              ? "Testing"
              : "Compiling",
    );
    const started = performance.now();
    try {
      const result = await callAction(action, snapshot, settings);
      const edited = codeRef.current !== snapshot;
      const ms = Math.max(1, Math.round(performance.now() - started));
      if (action === "format") {
        if (edited) {
          setNote("Format discarded — source changed");
          return;
        }
        if (result.success && result.code) {
          setCode(result.code);
          setNote("Formatted");
          setOk(true);
          return;
        }
        setCompiler(result.stderr || result.exitDetail);
        setDiagnostics(parseDiagnostics(result.stderr));
        setTab("compiler");
        setOk(false);
        setNote("Format failed");
        return;
      }

      setOk(result.success);
      setStale(edited);
      setHasRun(true);
      setCompiler(result.stderr);
      setDiagnostics(parseDiagnostics(result.stderr));
      if (action === "asm") {
        setAssembly(result.code ?? "");
        setTab(result.success ? "assembly" : "compiler");
        setNote(`${result.success ? "Assembled" : "Assembly failed"} · ${ms} ms`);
        return;
      }
      if (action === "clippy") {
        setProgram(result.stdout);
        setTab("compiler");
        setNote(`${result.success ? "Linted" : "Lint failed"} · ${ms} ms`);
        return;
      }
      setProgram(result.stdout);
      setTab(result.success ? "program" : "compiler");
      setNote(`${result.success ? "Finished" : "Failed"} · ${ms} ms`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "The compiler request failed.";
      setOk(false);
      setHasRun(true);
      setCompiler(message);
      setTab("compiler");
      setNote("Failed");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  const run = () => void perform("run");
  const format = () => void perform("format");
  actionsRef.current = { run, format };

  async function share() {
    const hash = buildHash(code, settings);
    const url = `${window.location.origin}${window.location.pathname}${window.location.search}#${hash}`;
    window.history.replaceState(null, "", `#${hash}`);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setNote("Link updated in the address bar");
    }
  }

  const status = busy ? note : stale && hasRun ? `${note} · source edited` : note;
  const statusClass = busy ? "status-shimmer" : ok ? "text-faint" : "text-danger";

  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-bg text-fg">
      <header className="flex shrink-0 flex-col border-b border-border md:h-16 md:flex-row md:items-center md:gap-3 md:px-4">
        <div className="flex h-14 w-full items-center justify-between gap-3 px-3 md:contents">
          <div className="flex shrink-0 items-baseline gap-3">
            {onBack && <button className="editor-back" onClick={onBack} aria-label="Back to language picker">← Languages</button>}
            <h1 className="text-lg font-semibold tracking-tight text-balance">Kiln</h1>
            <p className="hidden text-sm text-muted sm:block">Rust compiler</p>
          </div>
          <div className="md:order-last">
            <RunButton busy={busy} onClick={run} />
          </div>
        </div>
        <div className="flex min-w-0 gap-2 overflow-x-auto px-3 pb-2 md:flex-1 md:items-center md:justify-end md:px-0 md:pb-0">
          <ToolSelect
            label="Channel"
            value={settings.channel}
            onChange={(channel) => patchSettings({ channel })}
            options={[
              { value: "stable", label: "Stable" },
              { value: "beta", label: "Beta" },
              { value: "nightly", label: "Nightly" },
            ]}
          />
          <ToolSelect
            label="Edition"
            value={settings.edition}
            onChange={(edition) => patchSettings({ edition })}
            options={[
              { value: "2024", label: "2024" },
              { value: "2021", label: "2021" },
              { value: "2018", label: "2018" },
              { value: "2015", label: "2015" },
            ]}
          />
          <ToolSelect
            label="Mode"
            value={settings.mode}
            onChange={(mode) => patchSettings({ mode })}
            options={[
              { value: "debug", label: "Debug" },
              { value: "release", label: "Release" },
            ]}
          />
          <ToolSelect
            label="Crate type"
            value={settings.crateType}
            onChange={(crateType) => patchSettings({ crateType })}
            options={[
              { value: "bin", label: "Binary" },
              { value: "lib", label: "Library" },
            ]}
          />
          <Button
            variant="toggle"
            aria-pressed={settings.backtrace}
            data-on={settings.backtrace ? "true" : "false"}
            onClick={() => patchSettings({ backtrace: !settings.backtrace })}
          >
            Backtrace
          </Button>
          <Button
            variant="toggle"
            aria-pressed={settings.tests}
            data-on={settings.tests ? "true" : "false"}
            onClick={() => patchSettings({ tests: !settings.tests })}
          >
            Tests
          </Button>
          <span className="mx-1 hidden h-5 w-px shrink-0 bg-border md:block" aria-hidden="true" />
          <Button variant="quiet" onClick={() => void perform("format")} disabled={busy} title="Format (Ctrl+S)">
            Format
          </Button>
          <Button variant="quiet" onClick={() => void perform("clippy")} disabled={busy}>
            Clippy
          </Button>
          <Button variant="quiet" onClick={() => void perform("asm")} disabled={busy}>
            Assembly
          </Button>
          <Button variant="quiet" onClick={() => void share()}>
            {copied ? "Copied" : "Share"}
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <aside className="shrink-0 border-b border-border md:flex md:w-56 md:min-h-0 md:flex-col md:border-r md:border-b-0">
          <div className="flex gap-2 overflow-x-auto p-2 md:hidden">
            {examples.map((example) => (
              <Button
                key={example.id}
                variant="toggle"
                data-on={example.id === exampleId ? "true" : "false"}
                aria-pressed={example.id === exampleId}
                onClick={() => loadExample(example.id)}
              >
                {example.title}
              </Button>
            ))}
          </div>
          <div className="hidden min-h-0 flex-1 flex-col md:flex">
            <div className="flex h-11 items-center border-b border-border px-3 text-sm font-medium">
              Examples
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-2">
              <ul className="flex flex-col gap-1">
                {examples.map((example) => {
                  const active = example.id === exampleId;
                  return (
                    <li key={example.id}>
                      <button
                        type="button"
                        onClick={() => loadExample(example.id)}
                        className={cn(
                          "press flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm font-medium",
                          active
                            ? "example-active bg-subtle text-fg"
                            : "text-muted hover:bg-subtle hover:text-fg",
                        )}
                        aria-current={active ? "true" : undefined}
                      >
                        {example.title}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
            <p className="border-t border-border px-3 py-3 text-sm text-pretty text-muted">
              {selected?.blurb ?? "Your source is kept in this browser until you share a link."}
            </p>
          </div>
        </aside>

        <section className="flex min-h-0 min-w-0 flex-1 flex-col border-b border-border md:border-r md:border-b-0">
          <div className="flex h-11 shrink-0 items-center justify-between border-b border-border px-3">
            <h2 className="text-sm font-medium">Source</h2>
            <p className="text-sm text-faint tabular-nums">{lineCount} lines</p>
          </div>
          <div className="min-h-0 flex-1">
            <CodeEditor
              ref={editorRef}
              value={code}
              onChange={onEdit}
              diagnostics={diagnostics}
            />
          </div>
          {diagnostics.length > 0 && (
            <ul className="max-h-36 shrink-0 overflow-auto border-t border-border" aria-label="Diagnostics">
              {diagnostics.map((item, index) => (
                <li key={`${item.line}-${item.column}-${index}`}>
                  <button
                    type="button"
                    className="press flex min-h-11 w-full items-baseline gap-3 px-3 py-2 text-left hover:bg-subtle"
                    onClick={() => editorRef.current?.focusLine(item.line)}
                  >
                    <span className="font-mono text-sm text-faint tabular-nums">{item.line}</span>
                    <span
                      className={cn(
                        "shrink-0 font-mono text-sm",
                        item.severity === "error" ? "text-danger" : "text-sand",
                      )}
                    >
                      {item.code || item.severity}
                    </span>
                    <span className="min-w-0 flex-1 font-mono text-sm text-pretty text-fg">
                      {item.message}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="flex h-72 shrink-0 flex-col md:h-auto md:w-1/3 md:max-w-xl" aria-busy={busy}>
          <div className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-border pr-3 pl-1">
            <div role="tablist" aria-label="Compiler output" className="flex min-w-0">
              <TabButton id="program" current={tab} onSelect={setTab}>
                Program
              </TabButton>
              <TabButton id="compiler" current={tab} onSelect={setTab} count={errorCount || warnCount} danger={errorCount > 0}>
                Compiler
              </TabButton>
              <TabButton id="assembly" current={tab} onSelect={setTab}>
                Assembly
              </TabButton>
            </div>
            <p className={cn("truncate text-sm tabular-nums", statusClass)}>{status}</p>
          </div>
          <div className="min-h-0 flex-1 overflow-auto">
            {tab === "program" && (
              <OutputBody
                text={program}
                empty={
                  hasRun
                    ? ok
                      ? "(no output)"
                      : "No program output. The compiler tab has the reason."
                    : "Run to compile and execute. Ctrl+Enter works from anywhere."
                }
                dim={busy}
                tone={hasRun && !program && !ok ? "muted" : "fg"}
              />
            )}
            {tab === "compiler" && (
              <CompilerBody text={compiler} busy={busy} hasRun={hasRun} />
            )}
            {tab === "assembly" && (
              <OutputBody
                text={assembly}
                empty="Compile to assembly for filtered Intel syntax."
                dim={busy}
                tone="fg"
              />
            )}
          </div>
          <p className="shrink-0 border-t border-border px-3 py-2 text-sm text-pretty text-faint">
            Compiled remotely on the official Rust playground toolchain.
          </p>
        </section>
      </div>
    </main>
  );
}

function RunButton({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  return (
    <Button variant="primary" onClick={onClick} disabled={busy} title="Run (Ctrl+Enter)">
      <Play className="size-4 translate-x-px" aria-hidden="true" />
      {busy ? "Running" : "Run"}
    </Button>
  );
}

function ToolSelect<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (next: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <select
      aria-label={label}
      className={selectClass}
      value={value}
      onChange={(event) => onChange(event.target.value as T)}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

function TabButton({
  id,
  current,
  onSelect,
  count,
  danger,
  children,
}: {
  id: Tab;
  current: Tab;
  onSelect: (tab: Tab) => void;
  count?: number;
  danger?: boolean;
  children: string;
}) {
  const selected = current === id;
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      className={cn(
        "press inline-flex h-11 items-center gap-2 border-b-2 px-3 text-sm font-medium",
        selected ? "border-paper text-fg" : "border-transparent text-muted hover:text-fg",
      )}
      onClick={() => onSelect(id)}
    >
      {children}
      {count ? (
        <span className={cn("tabular-nums", danger ? "text-danger" : "text-sand")}>{count}</span>
      ) : null}
    </button>
  );
}

function OutputBody({
  text,
  empty,
  dim,
  tone,
}: {
  text: string;
  empty: string;
  dim: boolean;
  tone: "fg" | "muted";
}) {
  if (!text) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center">
        <p className="max-w-xs text-sm text-pretty text-muted">{empty}</p>
      </div>
    );
  }
  return (
    <pre
      data-testid="program-output"
      className={cn(
        "p-4 font-mono text-sm whitespace-pre-wrap transition-opacity duration-150",
        tone === "muted" ? "text-muted" : "text-fg",
        dim && "opacity-60",
      )}
    >
      {text}
    </pre>
  );
}

function CompilerBody({ text, busy, hasRun }: { text: string; busy: boolean; hasRun: boolean }) {
  if (!text) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center">
        <p className="max-w-xs text-sm text-pretty text-muted">
          {hasRun
            ? "No compiler notes for that run."
            : "Compiler notes land here — cargo output, errors, and Clippy."}
        </p>
      </div>
    );
  }
  return (
    <pre
      className={cn(
        "p-4 font-mono text-sm whitespace-pre-wrap transition-opacity duration-150",
        busy && "opacity-60",
      )}
    >
      {text.split("\n").map((line, index) => (
        <span
          key={index}
          className={cn(
            "block",
            line.startsWith("error") ? "text-danger" : line.startsWith("warning") ? "text-sand" : "text-fg",
          )}
        >
          {line || " "}
        </span>
      ))}
    </pre>
  );
}

async function callAction(action: Action, source: string, settings: Settings): Promise<PlayResult> {
  if (action === "format") {
    return formatRust({ data: { edition: settings.edition, code: source } });
  }
  if (action === "clippy") {
    return clippyRust({
      data: {
        channel: settings.channel,
        edition: settings.edition,
        crateType: settings.crateType,
        code: source,
      },
    });
  }
  const data = {
    channel: settings.channel,
    edition: settings.edition,
    mode: settings.mode,
    crateType: settings.crateType,
    tests: settings.tests,
    backtrace: settings.backtrace,
    code: source,
  };
  return action === "asm" ? asmRust({ data }) : runRust({ data });
}

