import { mkdir, copyFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const source = join(root, "node_modules", "pyodide");
const destination = join(root, "public", "pyodide");
const assets = ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];

await mkdir(destination, { recursive: true });
await Promise.all(assets.map((asset) => copyFile(join(source, asset), join(destination, asset))));
console.log(`Copied ${assets.length} Pyodide runtime assets to public/pyodide.`);
