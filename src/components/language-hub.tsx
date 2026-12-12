import { ArrowDown, ArrowRight, ArrowUpRight, Braces, Check, Command, Search, ShieldCheck, Terminal } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { languageCompletions, type LanguageCompletion } from "@/lib/language-completions";

export type CatalogLanguage = "Bash script" | "C" | "C++" | "C#" | "Crystal" | "D" | "Elixir" | "Erlang" | "Go" | "Groovy" | "Haskell" | "Java" | "JavaScript" | "Julia" | "Lazy K" | "Lisp" | "Lua" | "Nim" | "OCaml" | "Pascal" | "Perl" | "PHP" | "Pony" | "Python" | "R" | "Ruby" | "Rust" | "Scala" | "SQL" | "Swift" | "TypeScript" | "Vim script" | "Zig";
export type RunnerType = "wasm" | "onlinecompiler" | "wandbox";
export type Language = { id: string; name: string; logo: string; code: string; compiler: CatalogLanguage; slug: string; starterCode: string; runnerType: RunnerType; compilerId?: string; completions: LanguageCompletion[] };

const iconSlugs: Record<string, string> = {
  bash: "bash", c: "c", cpp: "cplusplus",
  csharp: "csharp", crystal: "crystal", elixir: "elixir", erlang: "erlang",
  go: "go", groovy: "groovy", haskell: "haskell", java: "java",
  javascript: "javascript", julia: "julia", lua: "lua",
  nim: "nim", ocaml: "ocaml", perl: "perl", php: "php", python: "python",
  r: "r", ruby: "ruby", rust: "rust", scala: "scala", swift: "swift",
  typescript: "typescript", vimscript: "vim", zig: "zig",
};

export function LanguageMark({ language }: { language: Language }) {
  const slug = iconSlugs[language.id];
  return <span className={`language-logo logo-${language.id}`} aria-hidden="true">
    {slug ? <img src={`/language-logos/${slug}.svg`} alt="" /> : language.logo}
  </span>;
}

const languageDefinitions: Array<Omit<Language, "slug" | "starterCode" | "runnerType" | "compilerId" | "completions">> = [
  { id: "cpp", name: "C++", logo: "C++", compiler: "C++", code: `#include <iostream>\n#include <vector>\n\nint main() {\n    std::vector<int> values{4, 8, 15, 16, 23, 42};\n    for (const auto value : values) {\n        std::cout << value << "\\n";\n    }\n}`, },
  { id: "c", name: "C", logo: "C", compiler: "C", code: `#include <stdio.h>\n\nint main(void) {\n    puts("Hello from C");\n    return 0;\n}` },
  { id: "python", name: "Python", logo: "Py", compiler: "Python", code: `def fibonacci(limit):\n    a, b = 0, 1\n    for _ in range(limit):\n        print(a)\n        a, b = b, a + b\n\nfibonacci(10)` },
  { id: "javascript", name: "JavaScript", logo: "JS", compiler: "JavaScript", code: `const languages = ["C++", "Python", "Rust"];\n\nfor (const language of languages) {\n  console.log("Hello, " + language + "!");\n}` },
  { id: "typescript", name: "TypeScript", logo: "TS", compiler: "TypeScript", code: `type Language = { name: string; compiled: boolean };\n\nconst language: Language = { name: "TypeScript", compiled: true };\nconsole.log(language);` },
  { id: "java", name: "Java", logo: "Jv", compiler: "Java", code: `class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from Java");\n    }\n}` },
  { id: "go", name: "Go", logo: "Go", compiler: "Go", code: `package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("Hello from Go")\n}` },
  { id: "rust", name: "Rust", logo: "Rs", compiler: "Rust", code: `fn main() {\n    let stages = ["lex", "parse", "typecheck", "codegen"];\n    for (index, stage) in stages.iter().enumerate() {\n        println!("{:>2}  {stage}", index + 1);\n    }\n}` },
  { id: "csharp", name: "C#", logo: "C#", compiler: "C#", code: `using System;\n\nclass Program {\n    static void Main() {\n        Console.WriteLine("Hello from C#");\n    }\n}` },
  { id: "ruby", name: "Ruby", logo: "Rb", compiler: "Ruby", code: `10.times do |n|\n  puts "#{n + 1}: hello from Ruby"\nend` },
  { id: "php", name: "PHP", logo: "php", compiler: "PHP", code: `<?php\n$items = ["compile", "run", "repeat"];\nforeach ($items as $item) {\n    echo strtoupper($item) . "\\n";\n}` },
  { id: "swift", name: "Swift", logo: "Sw", compiler: "Swift", code: `let values = [2, 4, 6, 8]\nlet doubled = values.map { $0 * 2 }\nprint(doubled)` },
  { id: "haskell", name: "Haskell", logo: "Hs", compiler: "Haskell", code: `main :: IO ()\nmain = mapM_ print (take 10 fibonacci)\n  where fibonacci = 0 : 1 : zipWith (+) fibonacci (tail fibonacci)` },
  { id: "lua", name: "Lua", logo: "Lu", compiler: "Lua", code: `for i = 1, 5 do\n  print(string.format("step %d", i))\nend` },
  { id: "scala", name: "Scala", logo: "Sc", compiler: "Scala", code: `object Main {\n  def main(args: Array[String]): Unit =\n    List(1, 2, 3, 4).map(_ * 2).foreach(println)\n}` },
  { id: "r", name: "R", logo: "R", compiler: "R", code: `values <- c(3, 5, 8, 13, 21)\nprint(mean(values))\nprint(summary(values))` },
  { id: "d", name: "D", logo: "D", compiler: "D", code: `import std.stdio;\n\nvoid main() {\n    writeln("Hello from D");\n}` },
  { id: "bash", name: "Bash", logo: "$_", compiler: "Bash script", code: `#!/usr/bin/env bash\nfor language in Python C++ Rust; do\n  echo "Hello from $language"\ndone` },
  { id: "crystal", name: "Crystal", logo: "Cr", compiler: "Crystal", code: `numbers = [2, 4, 8, 16]\nputs numbers.map { |n| n * 2 }` },
  { id: "elixir", name: "Elixir", logo: "Ex", compiler: "Elixir", code: `1..5\n|> Enum.map(&(&1 * &1))\n|> Enum.each(&IO.puts/1)` },
  { id: "erlang", name: "Erlang", logo: "Er", compiler: "Erlang", code: `-module(main).\n-export([main/0]).\n\nmain() -> io:format("Hello from Erlang~n").` },
  { id: "groovy", name: "Groovy", logo: "Gr", compiler: "Groovy", code: `def names = ['Ada', 'Grace', 'Linus']\nnames.each { println "Hello, $it" }` },
  { id: "julia", name: "Julia", logo: "Jl", compiler: "Julia", code: `values = [3, 5, 8, 13, 21]\nprintln("mean = ", sum(values) / length(values))` },
  { id: "lazy-k", name: "Lazy K", logo: "Lk", compiler: "Lazy K", code: `S(K(SI))(K(K))` },
  { id: "lisp", name: "Lisp", logo: "Li", compiler: "Lisp", code: `(format t "Hello from Lisp~%")` },
  { id: "nim", name: "Nim", logo: "Ni", compiler: "Nim", code: `for i in 1..5:\n  echo i, " squared = ", i * i` },
  { id: "ocaml", name: "OCaml", logo: "Oc", compiler: "OCaml", code: `let () =\n  List.iter (fun n -> Printf.printf "%d\\n" (n * n)) [1; 2; 3; 4; 5]` },
  { id: "pascal", name: "Pascal", logo: "Pa", compiler: "Pascal", code: `program Hello;\nbegin\n  writeln('Hello from Pascal');\nend.` },
  { id: "perl", name: "Perl", logo: "Pl", compiler: "Perl", code: `use strict;\nuse warnings;\nmy @values = (3, 5, 8, 13);\nprint "$_\\n" for @values;` },
  { id: "pony", name: "Pony", logo: "Po", compiler: "Pony", code: `actor Main\n  new create(env: Env) =>\n    env.out.print("Hello from Pony")` },
  { id: "sql", name: "SQL", logo: "SQL", compiler: "SQL", code: `SELECT language, COUNT(*) AS examples\nFROM (VALUES ('C++'), ('Python'), ('Rust')) AS runtimes(language)\nGROUP BY language\nORDER BY language;` },
  { id: "vimscript", name: "Vim script", logo: "Vim", compiler: "Vim script", code: `echo "Hello from Vim script"` },
  { id: "zig", name: "Zig", logo: "Zg", compiler: "Zig", code: `const std = @import("std");\n\npub fn main() void {\n    std.debug.print("Hello from Zig\\n", .{});\n}` },
];

const compilerIds: Partial<Record<string, string>> = {
  bash: "bash-5.2", c: "gcc-15", cpp: "g++-15", csharp: "dotnet-csharp-10", crystal: "crystal-1.22", d: "ldc-1.43", elixir: "elixir-1.20", erlang: "erlang-29", go: "go-1.26", groovy: "groovy-6.0", haskell: "haskell-9.12", java: "openjdk-25", javascript: "nodejs-24", julia: "julia-1.13", lisp: "sbcl-2.6", lua: "lua-5.5", nim: "nim-2.2", ocaml: "ocaml-5.4", pascal: "fpc-3.2", perl: "perl-5.44", php: "php-8.5", python: "python-3.14", r: "r-4.6", ruby: "ruby-4.0", rust: "rust-1.93", scala: "scala-3.10", sql: "sqlite-3", swift: "swift-6.4", typescript: "typescript-deno", zig: "zig-0.17",
};
const browserRunners = new Set(["javascript", "typescript", "python"]);
const languages: Language[] = languageDefinitions.map((language) => ({
  ...language,
  slug: language.id,
  starterCode: language.code,
  runnerType: browserRunners.has(language.id) ? "wasm" : compilerIds[language.id] ? "onlinecompiler" : "wandbox",
  compilerId: compilerIds[language.id],
  completions: languageCompletions[language.id] ?? [],
}));

export function getLanguage(id: string) { return languages.find((language) => language.id === id) ?? languages[7]!; }

export function LanguageHub({ onSelect }: { onSelect: (language: Language) => void }) {
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const visible = useMemo(() => languages.filter((language) => `${language.name} ${language.id} ${language.compiler}`.toLowerCase().includes(query.trim().toLowerCase())), [query]);
  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, []);

  return <main className="kiln-home">
    <header className="kiln-nav"><a className="kiln-wordmark" href="/" aria-label="Kiln home"><span className="kiln-symbol"><Terminal size={17} /></span><span>kiln<span>.</span></span></a><nav aria-label="Main navigation"><a href="#languages">Languages</a><a href="#how-it-works">How it works</a></nav><div className="kiln-nav-actions"><a className="signin-link" href="/login">Sign in</a><a className="nav-start" href="#languages">Open a workspace <ArrowUpRight size={14} /></a></div></header>
    <section className="kiln-hero">
      <div className="hero-grid-glow" aria-hidden="true" />
      <div className="kiln-hero-copy"><div className="hero-eyebrow"><span className="live-dot" /> A LITTLE SPACE TO BUILD</div><h1>Make room.<br /><em>What if?</em></h1><p>Try a new language, test a thought, and see where it goes. Your next idea has a place to run.</p><div className="hero-actions"><a className="hero-primary" href="#languages">Choose a language <ArrowRight size={16} /></a><a className="hero-secondary" href="#how-it-works">Take a look <ArrowDown size={14} /></a></div><div className="hero-trust"><span><Check size={13} /> No setup needed</span><i /><span><Check size={13} /> Output beside your code</span></div></div>
      <div className="hero-stage" aria-label="Illustrative code editor preview"><div className="stage-orbit stage-orbit-a"/><div className="stage-orbit stage-orbit-b"/><div className="stage-glow"/><div className="stage-editor"><div className="stage-top"><div className="stage-dots"><i/><i/><i/></div><span>playground / hello.cpp</span><span className="stage-ready"><i/>READY</span></div><div className="stage-body"><div className="stage-lines"><span>01</span><span>02</span><span>03</span><span>04</span><span>05</span><span>06</span><span>07</span></div><pre><span className="syntax-purple">#include</span> &lt;iostream&gt;{"\n\n"}<span className="syntax-blue">int</span> main() {'{'}{"\n"}  std::cout &lt;&lt; <span className="syntax-green">"Hello, world!"</span> &lt;&lt; std::endl;{"\n"}  <span className="syntax-purple">return</span> <span className="syntax-gold">0</span>;{"\n"}{'}'}</pre></div><div className="stage-output"><span className="output-label"><i/> SAMPLE OUTPUT</span><code>Hello, world!</code><span className="output-time">C++</span></div><div className="stage-float stage-float-one"><span className="float-icon float-cpp">C++</span><span><b>33 languages</b><small>One calm workspace</small></span></div><div className="stage-float stage-float-two"><span className="float-icon float-check"><Check size={15}/></span><span><b>Ready to run</b><small>Start with an example</small></span></div></div></div>
    </section>
    <section className="home-signals" id="how-it-works"><div><strong>01</strong><span><b>Pick your language</b><small>Choose from familiar favorites or try something new.</small></span></div><div><strong>02</strong><span><b>Start with a sketch</b><small>Every workspace opens with a useful starting point.</small></span></div><div><strong>03</strong><span><b>Run it and keep going</b><small>Code, input, and output stay in one clear view.</small></span></div></section>
    <section id="languages" className="kiln-language-section"><div className="language-heading"><div><div className="language-kicker"><Command size={13}/> THE LANGUAGE SHELF</div><h2>What are we making today?</h2><p>Choose a language and jump straight into the work.</p></div><label className="kiln-search"><Search size={16}/><input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find your language" aria-label="Search languages"/><kbd>Ctrl K</kbd></label></div>
      <div className="kiln-language-grid">{visible.map((language, index) => <button className="kiln-language-card" key={language.id} onClick={() => onSelect(language)}><LanguageMark language={language}/><span className="kiln-language-copy"><strong>{language.name}</strong><small>{language.runnerType === "wasm" ? "Runs in your browser" : "Compiler workspace"}</small></span><span className="kiln-language-arrow"><ArrowUpRight size={15}/></span><span className="kiln-card-number">{String(index+1).padStart(2,"0")}</span></button>)}</div>
      {!visible.length && <div className="kiln-empty-search"><Braces size={19}/>Nothing here yet. Try a shorter search.</div>}
      <div className="kiln-catalog-foot"><span><ShieldCheck size={15}/> Each language opens in its own focused workspace.</span><span>33 languages <span className="catalog-separator">·</span> pick one and begin</span></div>
    </section>
    <footer className="kiln-home-footer"><a className="kiln-wordmark" href="/" aria-label="Kiln home"><span className="kiln-symbol"><Terminal size={15}/></span><span>kiln<span>.</span></span></a><span>A little space to build.</span><a href="/login">Sign in <ArrowUpRight size={13}/></a></footer>
  </main>;
}
