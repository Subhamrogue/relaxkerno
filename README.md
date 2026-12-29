# RelaxKerno — Standalone Hybrid Cloud IDE

A standalone, zero-setup online IDE for **Java 21**, **Python 3**, **C17**, **C++17**, **JavaScript**, and **TypeScript**.  
No Google Colab, no ngrok, no Cloudflare tunnels, no localhost, no manual servers, and no user-provided API keys required.

> Original project preserved untouched at `D:\JavaForge\` and backed up at `D:\JavaForge-Backup\`.

---

## Architecture (Hybrid Browser + Cloud Sandbox, ₹0 Budget)

```
Browser (User Device)
├── Monaco Editor (themes, snippets, autocomplete, split view, undo/redo, find/replace)
├── IndexedDB Storage (guest mode, multi-project, fork/duplicate, snapshots, recovery)
├── Browser Web Workers (zero backend cost, instant, hard worker.terminate() kill)
│   ├── workers/js-worker.js     -> JavaScript (ES2023 + async/await + stdin shim)
│   ├── workers/ts-worker.js     -> TypeScript 5.7.3 compiler + isolated Worker run
│   └── workers/py-worker.js     -> Pyodide v0.27.4 (CPython WASM, optional toggle)
└── Same-origin API (/api/* on Vercel Node.js Fluid Compute)
    ├── /api/execute   -> Wandbox (OpenJDK 21 multi-file, packages, virtual threads)
    │                     with automatic failover to Judge0 CE (JDK 17, GCC 14.1, Py 3.13, Node 22, TS 5.6)
    ├── /api/run-cases -> Batch DSA test runner (expected vs actual)
    ├── /api/format    -> Multi-language code formatter
    ├── /api/explain   -> Built-in rule engine + 1-click patcher + optional free AI
    ├── /api/ai        -> Pollinations Free AI gateway (explain, debug, generate, fix)
    └── /api/health    -> Live engine status & real sandbox limits
```

---

## Supported Languages & Engines

| Language | Auto Default Engine | Alternate Engine | Key Capabilities |
| :--- | :--- | :--- | :--- |
| **Java 21** | Cloud OpenJDK 21 (Wandbox) | Cloud JDK 17 (Judge0 CE failover) | Multi-file, packages (`com/demo/Foo.java`), OOP, Collections, Virtual Threads, Reflection, sandbox file I/O, Scanner stdin, memory allocation |
| **Python 3** | Cloud Python 3.13 / 3.15 | Browser WASM (Pyodide v0.27.4) | Stdlib, stdin, file I/O in Pyodide virtual FS, instant cloud startup |
| **C17** | Cloud GCC 14.1 / 13.2 | — | Full C17 compilation, stdin, exact CPU time & memory (Judge0) |
| **C++17** | Cloud GCC 14.1 / 13.2 | — | STL, C++17, stdin, exact CPU time & memory (Judge0) |
| **JavaScript** | Browser Web Worker | Cloud Node.js 22 / 20 | Instant (~5ms), async/await, real-time streaming, hard infinite-loop cancel |
| **TypeScript** | Browser Worker + TS 5.7.3 | Cloud TypeScript 5.6.2 | Client-side diagnostics + line mapping + isolated Worker run |

---

## Security & Resource Isolation

- Untrusted code **never** executes on the Vercel host or main browser thread.
- Browser execution runs inside isolated **Web Workers** with hard `worker.terminate()` timeout enforcement.
- Cloud execution delegates to sandboxed public execution engines (**Wandbox** and **Judge0 CE**).
- `/api/*` enforces:
  - Per-IP sliding-window rate limiting (`30/min` execute, `15/min` test cases, `20/min` AI)
  - Concurrency guard (`8` in-flight executions per instance)
  - Strict filename/path validation (blocks `..` path traversal)
  - Payload caps (`30` files max, `400 KB` total source, `128 KB` stdin, `512 KB` output truncation)
  - Execution timeout caps (`25s` cloud, `15s` browser)
  - Security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`)

---

## Honest Free-Tier Limitations

- **External Maven JARs (Gson, Jackson, Apache Commons, JUnit 5):** Public free execution sandboxes (Wandbox / Judge0 CE) do not preinstall third-party Maven JARs. RelaxKerno detects these imports and shows an honest notice instead of faking results. For full Maven JAR + JUnit 5 + interactive PTY WebSocket support, deploy the included `self-host/Dockerfile` on Render, Koyeb, or Fly.io.
- **Public API availability & uptime:** Wandbox and Judge0 CE are free community/public services with no uptime SLA and shared rate limits. Automatic failover between them reduces downtime, and Browser Workers stay 100% available offline/serverless for JS, TS, and Pyodide Python.
- **Cloud sync & accounts:** Guest mode works immediately with **IndexedDB** (multi-project, fork/duplicate, snapshots, recovery) and shareable URL links (`#share=...`). Optional cloud auth/sync requires configuring a Supabase project (free projects pause after 7 days of inactivity).
- **Rate limiter scope:** The built-in serverless rate limiter is per-instance in-memory; for heavy public traffic, add Vercel Firewall rules or Upstash Redis.
- **Free AI:** Uses Pollinations public AI gateway (no API key required, may occasionally rate-limit); built-in deterministic error explanations work instantaneously even if AI is busy.

---

## Maintenance & Testing

```bash
# Syntax check frontend + browser workers
npm run check

# Run live end-to-end verification suite
node tests/run_tests.mjs https://relaxkerno.vercel.app
```

### Optional Self-Hosted Full-JAR Container (`self-host/`)

Build and run OpenJDK 21 + Gson + Apache Commons + JUnit 5 + `google-java-format` + Python + GCC + Node locally or on Render/Koyeb/Fly.io:

```bash
docker compose -f self-host/docker-compose.yml up --build
```
