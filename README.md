# Kiln

Kiln is a browser-based coding workspace with a 33-language catalog, a focused
editor, standard input, and program output beside the source. Rust keeps its
dedicated Rust Playground workflow for formatting, Clippy, tests, and assembly.

## Execution model

- JavaScript runs in a browser Web Worker. TypeScript is transpiled on demand
  with the TypeScript compiler, then runs in that worker. It checks syntax but
  does not type-check. Browser runs can use `readLine()` to consume standard
  input, one line per call.
- Python runs locally with Pyodide in a Web Worker. Its interpreter is copied
  from the npm package into `public/pyodide` during install. The first Python
  run downloads about 13 MB of runtime assets; browsers can cache them for later
  runs.
- The remaining catalog languages use OnlineCompiler's server API when a
  compiler ID is available. Set `ONLINECOMPILER_API_KEY` in the server
  environment to use its keyed plan. Without the key, Kiln uses the provider's
  limited guest endpoint (20 runs/hour/address and a 5-second run limit).
  Keep the key server-side; never place it in Vite client variables.
- Lazy K, Pony, and Vim script use the existing Wandbox API because neither
  hosted compiler catalog offers those runtimes. JDoodle is an optional
  fallback if `JDOODLE_CLIENT_ID` and `JDOODLE_CLIENT_SECRET` are configured.

Network access is disabled for all code runs in this release. Browser runs stay
in the worker; hosted compiler sandboxes have no outbound network access. Never
run code you do not trust or paste credentials into a shared compiler.

The animated editor line is a run activity cue, not compiler instrumentation:
hosted runners do not report which source line they are processing.

Language marks come from Devicon where available; languages without a mark use
text initials. The icon set is not an official endorsement by each language
project.

## Local development

Requirements: Node.js 22 or later and npm.

```sh
npm install
npm run dev
```

The dev server listens on port 8080. Run the checks and production build with:

```sh
npm run typecheck
npm run build
```

`npm run build` also runs the existing database migration step. Vercel builds
use the Nitro Vercel preset in `vite.config.ts`.
