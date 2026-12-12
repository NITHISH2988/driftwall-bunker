import { useEffect, useRef } from "react";
import { autocompletion, closeBrackets, closeBracketsKeymap, nextSnippetField, snippetCompletion, type CompletionContext } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { Compartment, EditorState, type Extension } from "@codemirror/state";
import { bracketMatching, HighlightStyle, indentOnInput, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { tags } from "@lezer/highlight";
import { Decoration, EditorView, drawSelection, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from "@codemirror/view";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { sql } from "@codemirror/lang-sql";
import { cpp } from "@codemirror/lang-cpp";
import { java } from "@codemirror/lang-java";
import { go } from "@codemirror/lang-go";
import { languageCompletions } from "@/lib/language-completions";
import type { LanguageCompletion } from "@/lib/language-completions";

const kilnHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: "#eef3f8", fontWeight: "500" },
  { tag: [tags.string, tags.special(tags.string)], color: "#a4c2df" },
  { tag: tags.comment, color: "#647586", fontStyle: "italic" },
  { tag: [tags.number, tags.bool, tags.null], color: "#95a4b4" },
  { tag: [tags.function(tags.variableName), tags.variableName], color: "#eef3f8" },
  { tag: [tags.typeName, tags.className, tags.macroName], color: "#c8b5ff" },
  { tag: [tags.operator, tags.punctuation, tags.bracket], color: "#95a4b4" },
]);

function languageMode(id: string): Extension[] {
  if (id === "javascript") return [javascript()];
  if (id === "typescript") return [javascript({ typescript: true })];
  if (id === "python") return [python()];
  if (id === "sql") return [sql()];
  if (id === "cpp" || id === "c") return [cpp()];
  if (id === "java") return [java()];
  if (id === "go") return [go()];
  return [];
}

function completionSource(items: LanguageCompletion[]) {
  const options = items.map((item) => snippetCompletion(item.insertText, {
    label: item.label,
    type: item.kind,
    detail: item.detail,
    info: item.documentation,
  }));
  return (context: CompletionContext) => {
    // Offer completions as soon as a user starts a token, but never open the
    // full catalog just because the cursor is sitting after whitespace.
    const word = context.matchBefore(/[\w:!.]+/);
    if ((!word || !word.text) && !context.explicit) return null;
    const prefix = word?.text.toLowerCase() ?? "";
    const matches = options.filter((option) => option.label.toLowerCase().startsWith(prefix));
    return matches.length ? { from: word?.from ?? context.pos, options: matches, validFor: /[\w:!.]*/ } : null;
  };
}

export function LanguageCodeEditor({
  languageId,
  languageName,
  value,
  onChange,
  onRun,
  processingLine = -1,
}: {
  languageId: string;
  languageName: string;
  value: string;
  onChange: (value: string) => void;
  onRun: () => void;
  processingLine?: number;
}) {
  const parentRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onRunRef = useRef(onRun);
  const valueRef = useRef(value);
  const processing = useRef(new Compartment());
  onChangeRef.current = onChange;
  onRunRef.current = onRun;
  valueRef.current = value;

  useEffect(() => {
    const parent = parentRef.current;
    if (!parent) return;
    const items = languageCompletions[languageId] ?? [];
    const view = new EditorView({
      parent,
      state: EditorState.create({
        doc: valueRef.current,
        extensions: [
          lineNumbers(),
          highlightActiveLine(),
          highlightActiveLineGutter(),
          drawSelection(),
          history(),
          indentOnInput(),
          indentUnit.of("    "),
          EditorState.tabSize.of(4),
          bracketMatching(),
          closeBrackets(),
          autocompletion({
            override: [completionSource(items)],
            maxRenderedOptions: 6,
            activateOnTyping: true,
            selectOnOpen: false,
            closeOnBlur: true,
            icons: false,
          }),
          syntaxHighlighting(kilnHighlight),
          ...languageMode(languageId),
          processing.current.of([]),
          keymap.of([
            { key: "Mod-Enter", run: () => { onRunRef.current(); return true; } },
            indentWithTab,
            ...closeBracketsKeymap,
            ...defaultKeymap,
            ...historyKeymap,
            { key: "Tab", run: nextSnippetField },
          ]),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) onChangeRef.current(update.state.doc.toString());
          }),
          EditorView.contentAttributes.of({
            "aria-label": `${languageName} source code`,
            autocapitalize: "off",
            autocorrect: "off",
            spellcheck: "false",
          }),
          EditorView.lineWrapping,
          EditorView.theme({
            "&": { height: "100%", backgroundColor: "transparent", color: "#c8d5df", fontSize: "12px" },
            ".cm-scroller": { fontFamily: '"DM Mono", monospace', lineHeight: "1.8", overflow: "auto" },
            ".cm-content": { padding: "18px 18px 35px", caretColor: "#c0adff" },
            ".cm-gutters": { backgroundColor: "transparent", color: "#455565", border: "0" },
            ".cm-activeLine": { backgroundColor: "#ffffff08" },
            ".cm-activeLineGutter": { backgroundColor: "transparent", color: "#95a4b4" },
            "&.cm-focused": { outline: "none" },
            ".cm-cursor, .cm-dropCursor": { borderLeftColor: "#b7f35b" },
            "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": { backgroundColor: "#b7f35b2e" },
            ".cm-tooltip-autocomplete": {
              backgroundColor: "#171326f2",
              color: "#f3efff",
              border: "1px solid #8c6ce65c",
              borderRadius: "10px",
              boxShadow: "0 12px 32px #09051080",
              maxWidth: "min(300px, calc(100vw - 32px))",
              overflow: "hidden",
              backdropFilter: "blur(14px)",
            },
            ".cm-tooltip-autocomplete ul": { fontFamily: '"DM Mono", monospace', maxHeight: "176px" },
            ".cm-tooltip-autocomplete ul li": { padding: "5px 9px", lineHeight: "1.4", fontSize: "11px" },
            ".cm-tooltip-autocomplete ul li[aria-selected]": { backgroundColor: "#7956d833", color: "#fff" },
            ".cm-completionLabel": { color: "#f3efff" },
            ".cm-completionDetail": { color: "#a99cc8", fontStyle: "normal", marginLeft: "8px" },
            ".cm-processing-line": { backgroundColor: "#b7f35b12" },
            ".cm-processing-gutter": { color: "#b7f35b", textShadow: "0 0 10px #b7f359aa" },
          }, { dark: true }),
        ],
      }),
    });
    viewRef.current = view;
    return () => { view.destroy(); viewRef.current = null; };
  }, [languageId, languageName]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) view.dispatch({ changes: { from: 0, to: current.length, insert: value } });
  }, [value]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    let decorations = Decoration.none;
    if (processingLine >= 0 && processingLine < view.state.doc.lines) {
      const line = view.state.doc.line(processingLine + 1);
      decorations = Decoration.set([Decoration.line({ class: "cm-processing-line" }).range(line.from)]);
    }
    view.dispatch({ effects: processing.current.reconfigure(EditorView.decorations.of(decorations)) });
  }, [processingLine, value]);

  return <div ref={parentRef} className="language-code-editor" />;
}
