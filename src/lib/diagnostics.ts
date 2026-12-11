export type Diagnostic = {
  severity: "error" | "warning";
  code: string;
  message: string;
  line: number;
  column: number;
};

const HEAD = /^(error|warning)(?:\[(E\d+)\])?: (.+)$/;
const LOC = /^\s+--> src\/main\.rs:(\d+):(\d+)/;

export function parseDiagnostics(stderr: string): Diagnostic[] {
  const lines = stderr.split("\n");
  const found: Diagnostic[] = [];

  for (let i = 0; i < lines.length; i++) {
    const head = HEAD.exec(lines[i] ?? "");
    if (!head) continue;

    let line = 0;
    let column = 0;
    const stop = Math.min(i + 8, lines.length);
    for (let j = i + 1; j < stop; j++) {
      const row = lines[j] ?? "";
      if (HEAD.test(row)) break;
      const loc = LOC.exec(row);
      if (loc) {
        line = Number(loc[1]);
        column = Number(loc[2]);
        break;
      }
    }
    if (!line) continue;

    found.push({
      severity: head[1] === "warning" ? "warning" : "error",
      code: head[2] ?? "",
      message: head[3] ?? "",
      line,
      column,
    });
  }

  return found;
}
