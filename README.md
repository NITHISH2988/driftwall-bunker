# Kiln

Kiln is a browser based coding workspace. Pick from 34 language toolchains in
the current hosted catalog, edit a ready-to-run example, and inspect the
program output or compiler diagnostics. Rust retains its dedicated Rust
Playground workflow, including formatting, Clippy, tests, and assembly output.

Other language runs use Wandbox's hosted compiler API. The source code is sent
to Wandbox to compile and run in its isolated toolchain; don't paste secrets or
private code. The list and stable compiler version are checked against the
current catalog when a run is submitted. Language availability and response
times depend on that service.

## Run locally

Requirements: Node.js 22 or later and npm.

```sh
npm install
npm run dev
```

The development server listens on port 8080. For a production build:

```sh
npm run typecheck
npm run build
```

Vercel builds use the Nitro Vercel preset in `vite.config.ts`.
