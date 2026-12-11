import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Compartment, EditorState } from "@codemirror/state";
import {
  Decoration,
  EditorView,
  drawSelection,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from "@codemirror/view";
import { rust } from "@codemirror/lang-rust";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import {
  HighlightStyle,
  bracketMatching,
  indentOnInput,
  indentUnit,
  syntaxHighlighting,
} from "@codemirror/language";
import { autocompletion, closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { highlightSelectionMatches, searchKeymap } from "@codemirror/search";
import { tags } from "@lezer/highlight";
import type { Diagnostic } from "@/lib/diagnostics";

export type CodeEditorHandle = {
  focusLine: (line: number) => void;
};

type Props = {
  value: string;
  onChange: (next: string) => void;
  diagnostics: Diagnostic[];
};

const diagnosticsCompartment = new Compartment();

const kilnHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: "var(--color-fg)", fontWeight: "500" },
  { tag: [tags.string, tags.special(tags.string)], color: "var(--color-sand)" },
  { tag: tags.comment, color: "var(--color-faint)", fontStyle: "italic" },
  { tag: [tags.number, tags.bool, tags.null], color: "var(--color-muted)" },
  { tag: [tags.function(tags.variableName), tags.variableName], color: "var(--color-fg)" },
  { tag: [tags.typeName, tags.className, tags.macroName], color: "var(--color-paper)" },
  { tag: [tags.operator, tags.punctuation, tags.bracket], color: "var(--color-muted)" },
]);

const kilnTheme = EditorView.theme(
  {
    "&": {
      height: "100%",
      backgroundColor: "transparent",
      color: "var(--color-fg)",
      fontSize: "0.875rem",
    },
    ".cm-scroller": {
      fontFamily: "var(--font-mono)",
      lineHeight: "1.55",
      overflow: "auto",
    },
    ".cm-content": {
      padding: "12px 0 32px",
      caretColor: "var(--color-paper)",
    },
    ".cm-gutters": {
      backgroundColor: "transparent",
      color: "var(--color-faint)",
      borderRight: "1px solid var(--color-border)",
    },
    ".cm-activeLine": {
      backgroundColor: "color-mix(in oklab, var(--color-fg) 4%, transparent)",
    },
    ".cm-activeLineGutter": {
      backgroundColor: "transparent",
      color: "var(--color-muted)",
    },
    "&.cm-focused": { outline: "none" },
    ".cm-cursor, .cm-dropCursor": { borderLeftColor: "var(--color-paper)" },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": {
      backgroundColor: "color-mix(in oklab, var(--color-paper) 18%, transparent)",
    },
    ".cm-kiln-error": {
      backgroundColor: "color-mix(in oklab, var(--color-danger) 16%, transparent)",
    },
    ".cm-kiln-warn": {
      backgroundColor: "color-mix(in oklab, var(--color-sand) 14%, transparent)",
    },
    ".cm-panels": {
      backgroundColor: "var(--color-elevated)",
      color: "var(--color-fg)",
    },
    ".cm-panels input, .cm-textfield": {
      backgroundColor: "var(--color-bg)",
      color: "var(--color-fg)",
      border: "1px solid var(--color-border)",
    },
    ".cm-button": {
      background: "var(--color-subtle)",
      color: "var(--color-fg)",
      backgroundImage: "none",
    },
    ".cm-tooltip": {
      backgroundColor: "var(--color-elevated)",
      color: "var(--color-fg)",
      border: "1px solid var(--color-border)",
    },
    ".cm-tooltip-autocomplete ul li[aria-selected]": {
      backgroundColor: "var(--color-subtle)",
      color: "var(--color-fg)",
    },
  },
  { dark: true },
);

function diagnosticExtension(view: EditorView, diagnostics: Diagnostic[]) {
  const marks = [];
  const seen = new Set<number>();
  for (const item of diagnostics) {
    if (item.line < 1 || item.line > view.state.doc.lines || seen.has(item.line)) continue;
    const errorOnLine = diagnostics.some(
      (other) => other.line === item.line && other.severity === "error",
    );
    if (errorOnLine && item.severity !== "error") continue;
    seen.add(item.line);
    const line = view.state.doc.line(item.line);
    const cls = item.severity === "error" ? "cm-kiln-error" : "cm-kiln-warn";
    marks.push(Decoration.line({ class: cls }).range(line.from));
  }
  return EditorView.decorations.of(Decoration.set(marks, true));
}

export const CodeEditor = forwardRef<CodeEditorHandle, Props>(function CodeEditor(
  { value, onChange, diagnostics },
  ref,
) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const applyingRef = useRef(false);
  const [ready, setReady] = useState(false);

  onChangeRef.current = onChange;

  useImperativeHandle(ref, () => ({
    focusLine(line: number) {
      const view = viewRef.current;
      if (!view) return;
      const clamped = Math.min(Math.max(1, line), view.state.doc.lines);
      const pos = view.state.doc.line(clamped).from;
      view.dispatch({ selection: { anchor: pos }, scrollIntoView: true });
      view.focus();
    },
  }));

  useEffect(() => {
    const parent = hostRef.current;
    if (!parent) return;

    const view = new EditorView({
      parent,
      state: EditorState.create({
        doc: value,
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
          autocompletion(),
          highlightSelectionMatches(),
          syntaxHighlighting(kilnHighlight),
          rust(),
          keymap.of([
            indentWithTab,
            ...closeBracketsKeymap,
            ...defaultKeymap,
            ...historyKeymap,
            ...searchKeymap,
          ]),
          EditorView.updateListener.of((update) => {
            if (update.docChanged && !applyingRef.current) {
              onChangeRef.current(update.state.doc.toString());
            }
          }),
          EditorView.contentAttributes.of({
            "aria-label": "Rust source",
            autocapitalize: "off",
            autocorrect: "off",
            spellcheck: "false",
          }),
          EditorView.lineWrapping,
          kilnTheme,
          diagnosticsCompartment.of([]),
        ],
      }),
    });

    viewRef.current = view;
    setReady(true);

    return () => {
      view.destroy();
      viewRef.current = null;
      setReady(false);
    };
    // Mount once. Later value changes are applied below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current === value) return;
    const head = view.state.selection.main.head;
    applyingRef.current = true;
    view.dispatch({
      changes: { from: 0, to: current.length, insert: value },
      selection: { anchor: Math.min(head, value.length) },
    });
    applyingRef.current = false;
  }, [value, ready]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: diagnosticsCompartment.reconfigure(diagnosticExtension(view, diagnostics)),
    });
  }, [diagnostics, ready]);

  return (
    <div className="relative h-full min-h-0">
      <div ref={hostRef} className="h-full min-h-0" />
      {!ready && (
        <pre className="pointer-events-none absolute inset-0 overflow-auto p-3 font-mono text-sm whitespace-pre-wrap text-fg">
          {value}
        </pre>
      )}
    </div>
  );
});
