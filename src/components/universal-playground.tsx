import { useEffect, useState } from "react";
import { ArrowLeft, Check, CircleAlert, Clipboard, Code2, ExternalLink, Play, RotateCcw } from "lucide-react";
import { runCatalogLanguage, type PlayResult } from "@/lib/playground";
import { LanguageMark, type Language } from "@/components/language-hub";

export function UniversalPlayground({ language, onBack }: { language: Language; onBack: () => void }) {
  const [code, setCode] = useState(language.code);
  const [stdin, setStdin] = useState("");
  const [result, setResult] = useState<PlayResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [processingLine, setProcessingLine] = useState(-1);
  const [tab, setTab] = useState<"output" | "compiler">("output");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!busy) { setProcessingLine(-1); return; }
    const lineCount = code.split("\n").length;
    let line = 0;
    setProcessingLine(line);
    const timer = window.setInterval(() => {
      line = (line + 1) % lineCount;
      setProcessingLine(line);
    }, 110);
    return () => window.clearInterval(timer);
  }, [busy, code]);

  async function run() {
    if (busy || !code.trim()) return;
    setBusy(true);
    try {
      const startedAt = performance.now();
      const next = await runCatalogLanguage({ data: { language: language.compiler, code, stdin } });
      setResult({ ...next, durationMs: Math.max(1, Math.round(performance.now() - startedAt)) });
      setTab(next.success ? "output" : "compiler");
    } catch (error) {
      setResult({ success: false, exitDetail: "Request failed", stdout: "", stderr: error instanceof Error ? error.message : "The compiler request failed." });
      setTab("compiler");
    } finally { setBusy(false); }
  }

  async function copy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }

  return <main className="universal-shell">
    <header className="universal-header"><button className="editor-back" onClick={onBack}><ArrowLeft size={15} /> All languages</button><a className="brand" href="#"><span className="brand-mark"><Code2 size={18} /></span> kiln<span className="brand-dot">.</span></a><div className="universal-lang"><LanguageMark language={language} /><span>{language.name}</span><span className="runtime-pill">HOSTED RUNTIME</span></div><button className="run-action" onClick={() => void run()} disabled={busy}><Play size={15} fill="currentColor" /> {busy ? "Running…" : "Run code"}<kbd>Ctrl ↵</kbd></button></header>
    <div className="universal-toolbar"><div className="file-tab"><LanguageMark language={language} /><span>main.{extension(language.id)}</span><span className="file-unsaved" /></div><div className="toolbar-right"><span className="runtime-version">Hosted {language.name} toolchain</span><button className="icon-action" title="Copy source" onClick={() => void copy()}>{copied ? <Check size={15} /> : <Clipboard size={15} />}</button><button className="icon-action" title="Reset example" onClick={() => { setCode(language.code); setStdin(""); setResult(null); }}><RotateCcw size={15} /></button></div></div>
    <div className="universal-workspace"><section className="source-panel"><div className="panel-heading"><div><span className="panel-label">SOURCE</span><span className="line-count">{code.split("\n").length} lines</span></div><span className="autosave"><span /> Local draft</span></div><div className="editor-area"><pre aria-hidden="true" className="line-gutter">{code.split("\n").map((_, index) => <span className={busy && index === processingLine ? "processing" : ""} key={index}>{String(index + 1).padStart(2, "0")}</span>)}</pre><textarea className={busy ? "processing-source" : ""} style={{ backgroundPosition: `left ${18 + processingLine * 21.6}px` }} aria-label={`${language.name} source code`} spellCheck={false} value={code} onChange={(event) => setCode(event.target.value)} onKeyDown={(event) => { if ((event.ctrlKey || event.metaKey) && event.key === "Enter") { event.preventDefault(); void run(); } if (event.key === "Tab") { event.preventDefault(); const input = event.currentTarget; const start = input.selectionStart; const end = input.selectionEnd; const next = `${code.slice(0, start)}    ${code.slice(end)}`; setCode(next); requestAnimationFrame(() => input.setSelectionRange(start + 4, start + 4)); } }} /></div><details className="stdin-panel"><summary>Standard input <span>{stdin ? "Input added" : "Optional"}</span></summary><textarea aria-label="Program standard input" value={stdin} maxLength={16_000} onChange={(event) => setStdin(event.target.value)} placeholder="Add input for programs that prompt in the terminal…" /></details><div className="source-footer"><span><kbd>⌘/Ctrl</kbd> + <kbd>Enter</kbd> to run</span><span>Runs on a hosted compiler. Avoid pasting secrets.</span></div></section>
      <section className="output-panel"><div className="output-heading"><div className="output-tabs"><button className={tab === "output" ? "active" : ""} onClick={() => setTab("output")}>Program output</button><button className={tab === "compiler" ? "active" : ""} onClick={() => setTab("compiler")}>Compiler</button></div>{busy ? <span className="result-state compiling"><i /> Compiling</span> : result && <span className={`result-state ${result.success ? "success" : "failure"}`}>{result.success ? <Check size={13} /> : <CircleAlert size={13} />}{result.success ? result.exitDetail : "Execution failed"}</span>}</div><div className="output-body">{busy ? <div className="output-empty"><div className="empty-icon compiling-icon"><Play size={17} /></div><strong>Working through your code</strong><span>Compiler and runtime are processing this run.</span></div> : !result ? <div className="output-empty"><div className="empty-icon"><Play size={17} /></div><strong>Ready when you are</strong><span>Run your code to see its output here.</span></div> : tab === "output" ? <pre>{result.stdout || (result.success ? "Program finished with no output." : result.stderr || result.exitDetail)}</pre> : <pre className={result.success ? "" : "stderr"}>{result.stderr || (result.success ? "No compiler messages." : result.exitDetail)}</pre>}</div><div className="output-foot"><span><span className={result?.success ? "online-dot" : ""} />{busy ? "Run in progress" : result ? result.success ? `Finished · ${result.durationMs ?? "—"} ms` : "Compiler reported an error" : "Waiting for run"}</span><span className="powered">POWERED BY WANDBOX <ExternalLink size={11} /></span></div></section></div>
    <footer className="universal-footer"><span><span className="footer-brand">kiln.</span> <span>Code freely. Build carefully.</span></span><span className="footer-legal">Each run uses an isolated hosted toolchain.</span></footer>
  </main>;
}

function extension(id: string) {
  return ({ cpp: "cpp", c: "c", python: "py", javascript: "js", typescript: "ts", java: "java", go: "go", csharp: "cs", ruby: "rb", php: "php", kotlin: "kt", swift: "swift", haskell: "hs", lua: "lua", scala: "scala", r: "r", d: "d" } as Record<string, string>)[id] ?? id;
}
