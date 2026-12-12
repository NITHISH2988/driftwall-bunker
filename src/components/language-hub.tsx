import { ArrowDown, ArrowRight, Braces, Code2, Search, ShieldCheck, Sparkles, Terminal } from "lucide-react";
import { useMemo, useState } from "react";

export type CatalogLanguage = "Bash script" | "C" | "C++" | "C#" | "Crystal" | "D" | "Elixir" | "Erlang" | "Go" | "Groovy" | "Haskell" | "Java" | "JavaScript" | "Julia" | "Lazy K" | "Lisp" | "Lua" | "Nim" | "OCaml" | "Pascal" | "Perl" | "PHP" | "Pony" | "Python" | "R" | "Ruby" | "Rust" | "Scala" | "SQL" | "Swift" | "TypeScript" | "Vim script" | "Zig";
export type Language = { id: string; name: string; logo: string; code: string; compiler: CatalogLanguage };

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

const languages: Language[] = [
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

export function getLanguage(id: string) { return languages.find((language) => language.id === id) ?? languages[7]!; }

export function LanguageHub({ onSelect }: { onSelect: (language: Language) => void }) {
  const [query, setQuery] = useState("");
  const visible = useMemo(() => languages.filter((language) => `${language.name} ${language.id} ${language.compiler}`.toLowerCase().includes(query.trim().toLowerCase())), [query]);

  return <main className="hub-shell">
    <header className="hub-nav"><a className="brand" href="#"><span className="brand-mark"><Terminal size={18} /></span> kiln<span className="brand-dot">.</span></a><div className="nav-center"><span className="live-dot" /> CODE, RUN, LEARN</div><a className="nav-link" href="#languages">Browse languages <ArrowDown size={14} /></a></header>
    <section className="hero">
      <div className="hero-copy"><div className="eyebrow"><Sparkles size={14} /> YOUR NEXT IDEA STARTS HERE</div><h1>Make something.<br /><span>Run it here.</span></h1><p className="hero-intro">Write a little code, try a new language, or work through an idea. Pick a compiler and get a clean workspace.</p><a className="hero-cta" href="#languages">Pick a language <ArrowDown size={16} /></a><div className="hero-proof"><ShieldCheck size={15} /><span>Runs in a hosted sandbox</span><i /> <span>Output beside your code</span></div></div>
      <div className="hero-visual" aria-hidden="true"><div className="visual-glow" /><div className="code-window"><div className="window-bar"><div className="window-dots"><i /><i /><i /></div><span>main.cpp</span><span className="window-ready"><span /> READY</span></div><div className="code-sample"><div><b>01</b><span><em>#include</em> &lt;iostream&gt;</span></div><div><b>02</b><span /></div><div><b>03</b><span><em>int</em> main() {'{'}</span></div><div><b>04</b><span>  std::cout &lt;&lt; <strong>"Hello, world!"</strong>;</span></div><div><b>05</b><span>  <em>return</em> <strong>0</strong>;</span></div><div><b>06</b><span>{'}'}</span></div></div><div className="terminal-row"><span className="terminal-prompt">›</span><span>Compilation finished</span><span className="terminal-time">0.08s</span></div><div className="language-orbit orbit-one"><span>C++</span><i>C</i><i>Py</i></div><div className="language-orbit orbit-two"><i>Go</i><span>Rs</span><i>JS</i></div></div></div>
    </section>
    <section id="languages" className="language-section"><div className="section-top"><div><div className="section-kicker">CHOOSE YOUR TOOL</div><h2>What do you want to code in?</h2><p>Start with an example, then make it your own.</p></div><label className="language-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search languages" aria-label="Search languages" /></label></div>
      <div className="language-grid">{visible.map((language, index) => <button className="language-card" key={language.id} onClick={() => onSelect(language)}><LanguageMark language={language} /><span className="language-card-copy"><strong>{language.name}</strong><small>{language.compiler} toolchain</small></span><span className="card-arrow"><ArrowRight size={16} /></span><span className="card-index">{String(index + 1).padStart(2, "0")}</span></button>)}</div>
      {!visible.length && <div className="empty-search"><Braces size={20} /> No matching language in the current compiler catalog.</div>}
      <div className="catalog-note"><Code2 size={16} /><span>Choose from 33 language toolchains. Availability can vary by hosted compiler.</span><span className="catalog-note-tail">Pick one to start <ArrowRight size={14} /></span></div>
    </section>
    <footer className="hub-footer"><span>kiln<span className="brand-dot">.</span> <span className="footer-muted">A calmer place to compile.</span></span><span className="footer-meta">Built for the curious <span>✳</span></span></footer>
  </main>;
}
