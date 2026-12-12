export type LanguageCompletion = {
  label: string;
  insertText: string;
  detail: string;
  documentation: string;
  kind: "function" | "class" | "keyword" | "snippet" | "constant";
};

const entry = (
  label: string,
  insertText: string,
  detail: string,
  documentation: string,
  kind: LanguageCompletion["kind"] = "function",
): LanguageCompletion => ({ label, insertText, detail, documentation, kind });

export const languageCompletions: Record<string, LanguageCompletion[]> = {
  bash: [entry("for loop", "for item in \${1:items}; do\n  \${2:echo \"$item\"}\ndone", "Loop over a list", "Runs a block once for each item.", "snippet"), entry("printf", "printf '%s\\n' \"\${1:value}\"", "Formatted output", "Prints formatted text to standard output.")],
  c: [entry("printf", "printf(\"%s\\n\", \${1:value});", "Formatted output", "Writes formatted text to stdout."), entry("for loop", "for (int \${1:i} = 0; \${1:i} < \${2:count}; ++\${1:i}) {\n    \${3:/* body */}\n}", "Indexed loop", "Iterates over an integer range.", "snippet")],
  cpp: [entry("std::cout", "std::cout << \${1:value} << std::endl;", "Print to stdout", "Writes a value to the standard output stream."), entry("std::vector", "std::vector<\${1:int}> \${2:values};", "Dynamic array", "A sequence container with contiguous storage.", "class"), entry("for loop", "for (int \${1:i} = 0; \${1:i} < \${2:count}; ++\${1:i}) {\n    \${3}\n}", "Indexed loop", "Iterates over an integer range.", "snippet")],
  csharp: [entry("Console.WriteLine", "Console.WriteLine(\${1:value});", "Write a line", "Writes text followed by a line terminator."), entry("List<T>", "List<\${1:string}> \${2:items} = new();", "Generic list", "Creates a resizable list of values.", "class")],
  crystal: [entry("puts", "puts \${1:value}", "Print a line", "Writes a value followed by a newline."), entry("each do", "\${1:items}.each do |\${2:item}|\n  \${3}\nend", "Iterate over values", "Runs a block for each collection item.", "snippet")],
  d: [entry("writeln", "writeln(\${1:value});", "Write a line", "Writes text to standard output."), entry("foreach", "foreach (\${1:item}; \${2:items}) {\n    \${3}\n}", "Collection loop", "Iterates over a range or collection.", "snippet")],
  elixir: [entry("IO.puts", "IO.puts(\${1:value})", "Print a line", "Writes a value with a newline."), entry("Enum.map", "Enum.map(\${1:items}, fn \${2:item} -> \${3:item} end)", "Transform a collection", "Returns a new list with each item transformed.")],
  erlang: [entry("io:format", "io:format(\"~p~n\", [\${1:value}])", "Formatted output", "Writes a formatted term to standard output."), entry("case", "case \${1:expression} of\n    \${2:pattern} -> \${3:result}\nend", "Pattern match", "Selects a branch using Erlang pattern matching.", "snippet")],
  go: [entry("fmt.Println", "fmt.Println(\${1:value})", "Print a line", "Writes arguments followed by a newline."), entry("for range", "for \${1:key}, \${2:value} := range \${3:items} {\n    \${4}\n}", "Range loop", "Iterates over an array, slice, map, or channel.", "snippet")],
  groovy: [entry("println", "println \${1:value}", "Print a line", "Writes a value followed by a newline."), entry("each", "\${1:items}.each { \${2:item} ->\n    \${3}\n}", "Collection loop", "Runs a closure for each item.", "snippet")],
  haskell: [entry("mapM_", "mapM_ \${1:print} \${2:values}", "Map an effect", "Applies an effectful function to each value and discards results."), entry("list comprehension", "[\${1:expression} | \${2:value} <- \${3:values}]", "List comprehension", "Builds a list from a generator and expression.", "snippet")],
  java: [entry("System.out.println", "System.out.println(\${1:value});", "Print a line", "Writes a value followed by a line terminator."), entry("for loop", "for (int \${1:i} = 0; \${1:i} < \${2:count}; i++) {\n    \${3}\n}", "Indexed loop", "Iterates over an integer range.", "snippet")],
  javascript: [entry("console.log", "console.log(\${1:value});", "Print a value", "Writes values to the program output."), entry("Array.map", "\${1:items}.map((\${2:item}) => \${3:item})", "Transform an array", "Creates an array from the results of a callback."), entry("async function", "async function \${1:name}(\${2:args}) {\n  \${3}\n}", "Async function", "Declares a function that can use await.", "snippet")],
  julia: [entry("println", "println(\${1:value})", "Print a line", "Writes a value followed by a newline."), entry("for loop", "for \${1:item} in \${2:items}\n    \${3}\nend", "Loop over values", "Runs a block for each value.", "snippet")],
  "lazy-k": [entry("S combinator", "S(\${1:f})(\${2:g})", "S combinator", "Applies the S combinator to two expressions."), entry("K combinator", "K(\${1:value})", "K combinator", "Returns a constant function.")],
  lisp: [entry("format", "(format t \"~a~%\" \${1:value})", "Formatted output", "Writes formatted text to standard output."), entry("defun", "(defun \${1:name} (\${2:args})\n  \${3})", "Define a function", "Defines a named Common Lisp function.", "snippet")],
  lua: [entry("print", "print(\${1:value})", "Print a value", "Writes values to standard output."), entry("ipairs loop", "for \${1:index}, \${2:value} in ipairs(\${3:items}) do\n  \${4}\nend", "Iterate over an array", "Loops over array indices and values.", "snippet")],
  nim: [entry("echo", "echo \${1:value}", "Print a value", "Writes values to standard output."), entry("for loop", "for \${1:item} in \${2:items}:\n  \${3}", "Loop over values", "Runs a block for each value.", "snippet")],
  ocaml: [entry("Printf.printf", "Printf.printf \"%s\\n\" \${1:value}", "Formatted output", "Prints formatted text to standard output."), entry("List.map", "List.map (fun \${1:item} -> \${2:item}) \${3:items}", "Transform a list", "Returns a list by applying a function to each element.")],
  pascal: [entry("WriteLn", "WriteLn(\${1:value});", "Print a line", "Writes a value followed by a line ending."), entry("for loop", "for \${1:i} := 1 to \${2:count} do\nbegin\n  \${3}\nend;", "Counted loop", "Runs a block over an integer range.", "snippet")],
  perl: [entry("print", "print \"\${1:value}\\n\";", "Print text", "Writes text to standard output."), entry("foreach", "foreach my \${1:$item} (@\${2:items}) {\n    \${3}\n}", "Loop over a list", "Runs a block for each list item.", "snippet")],
  php: [entry("echo", "echo \${1:$value}, PHP_EOL;", "Print a line", "Writes text to standard output."), entry("foreach", "foreach (\${1:$items} as \${2:$item}) {\n    \${3}\n}", "Loop over a collection", "Runs a block for each value.", "snippet")],
  pony: [entry("actor", "actor \${1:Worker}\n  new create(\${2:env: Env}) =>\n    \${3}", "Declare an actor", "Defines an actor with a constructor.", "snippet"), entry("env.out.print", "env.out.print(\"\${1:message}\")", "Print a line", "Writes a string to the program output.")],
  python: [entry("print", "print(\${1:object})", "Print objects", "Writes objects to the text stream."), entry("list comprehension", "[\${1:expression} for \${2:item} in \${3:items}]", "Build a list", "Creates a list from an expression and iterable.", "snippet"), entry("function", "def \${1:name}(\${2:args}):\n    \${3:pass}", "Define a function", "Declares a Python function.", "snippet")],
  r: [entry("print", "print(\${1:value})", "Print a value", "Writes a value to the console."), entry("lapply", "lapply(\${1:values}, function(\${2:item}) {\n  \${3:item}\n})", "Apply over a list", "Applies a function to each list element.", "snippet")],
  ruby: [entry("puts", "puts \${1:value}", "Print a line", "Writes a value followed by a newline."), entry("each do", "\${1:items}.each do |\${2:item}|\n  \${3}\nend", "Iterate over values", "Runs a block for each collection item.", "snippet")],
  rust: [entry("println!", "println!(\"{}\", \${1:value});", "Print a line", "Writes formatted text and a newline."), entry("Vec::new", "Vec::<\${1:i32}>::new()", "Create a vector", "Creates an empty growable vector.", "class"), entry("for loop", "for \${1:item} in \${2:items} {\n    \${3}\n}", "Loop over values", "Iterates over any value that implements IntoIterator.", "snippet")],
  scala: [entry("println", "println(\${1:value})", "Print a line", "Writes a value followed by a newline."), entry("map", "\${1:items}.map(\${2:item} => \${3:item})", "Transform a collection", "Returns a collection transformed by a function.")],
  sql: [entry("SELECT", "SELECT \${1:columns}\nFROM \${2:table}\nWHERE \${3:condition};", "Query rows", "Selects columns from rows matching a condition.", "snippet"), entry("CREATE TABLE", "CREATE TABLE \${1:name} (\n  \${2:id} INTEGER PRIMARY KEY,\n  \${3:value} TEXT\n);", "Create a table", "Creates a SQLite table.", "snippet")],
  swift: [entry("print", "print(\${1:value})", "Print a value", "Writes a value to standard output."), entry("for in", "for \${1:item} in \${2:items} {\n    \${3}\n}", "Loop over values", "Iterates over a sequence.", "snippet")],
  typescript: [entry("console.log", "console.log(\${1:value});", "Print a value", "Writes values to the program output."), entry("interface", "interface \${1:Name} {\n  \${2:property}: \${3:string};\n}", "Declare a shape", "Defines the structure of an object.", "snippet"), entry("async function", "async function \${1:name}(\${2:args}): Promise<\${3:void}> {\n  \${4}\n}", "Async function", "Declares an async function with a return type.", "snippet")],
  vimscript: [entry("echo", "echo \"\${1:message}\"", "Print a message", "Writes a message in Vim."), entry("function", "function! \${1:Name}() abort\n  \${2}\nendfunction", "Define a function", "Defines a Vimscript function.", "snippet")],
  zig: [entry("std.debug.print", "std.debug.print(\"{}\\n\", .{\${1:value}});", "Print a line", "Writes formatted output to stderr."), entry("for loop", "for (\${1:items}) |\${2:item}| {\n    \${3}\n}", "Loop over a slice", "Iterates over each element in a slice.", "snippet")],
};
