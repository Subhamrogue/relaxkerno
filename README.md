# RelaxKerno — Free Hybrid Online IDE

[![Live App](https://img.shields.io/badge/Live-relaxkerno.vercel.app-10B981?style=for-the-badge)](https://relaxkerno.vercel.app)
[![GitHub](https://img.shields.io/badge/Source-Subhamrogue%2Frelaxkerno-181717?style=for-the-badge&logo=github)](https://github.com/Subhamrogue/relaxkerno)

A standalone, zero-setup online IDE supporting **12 languages & modes**: **Java 21/17**, **Python 3**, **C17**, **C++17**, **JavaScript**, **TypeScript**, **Go 1.23**, **Rust 1.85**, **Kotlin 2.1**, **C# (Mono)**, **SQL (SQLite)**, and **Live HTML/CSS/JS Preview**.

No Google Colab, no ngrok, no Cloudflare tunnels, no localhost, no manual servers, and no user-provided API keys required.

---

## Features

- **Hybrid Execution Engine:** Instant off-thread **Browser Web Workers / WASM** (JS, TS 5.7, optional Pyodide Python, sandboxed live HTML/CSS/JS iframe) + isolated **Cloud Sandboxes** (Judge0 CE fast path + Wandbox OpenJDK 21 for multi-file Java, packages, and virtual threads).
- **VS Code–Style Editor:** Monaco Editor 0.52.2 with multi-tab & split editor, folder-aware Explorer, Command Palette (`Ctrl+Shift+P`), Global Search (`Ctrl+Shift+F`), Find/Replace, 4 themes (Obsidian Dark, Dracula, Tokyo Night, Crisp Light), snapshots, `.zip` import/export.
- **Curated DSA Practice Pack:** 8 built-in interview problems (*Two Sum, Valid Parentheses, Binary Search, Kadane's Max Subarray, Fibonacci DP, Palindrome Check, Reverse Words, FizzBuzz*) with real stdin/expected test suites.
- **Step-by-Step Visualizer:** Real off-thread execution tracer for **JavaScript** and **Python** (via Pyodide `sys.settrace`) with Prev/Next/Play-Pause, line highlighting, live variable snapshots, and stdout-so-far.
- **Smart `stdin` Detector & Free AI Assistant:** Warns when code reads stdin while the box is empty; built-in rule-based error explainer + 1-click patches + Pollinations keyless free AI gateway.
- **Short Links, Optional Cloud Sync & PWA:** Persistent `/s/<id>` share links + `<iframe>` embed snippets, optional Supabase Auth (Email/Password & Magic Link) for cross-device project sync with strict Row-Level Security, installable PWA + offline shell, and a private scheduled Supabase keep-alive job (`@vercel/schedules`).

---

## Architecture (₹0 Budget)

```text
Browser (User Device)
├── Monaco Editor + IndexedDB Guest Storage + Service Worker (PWA)
├── Sandboxed HTML/CSS/JS Live Preview iframe
├── Browser Web Workers (off-thread, hard timeout termination)
│   ├── workers/js-worker.js     -> JavaScript (ES2023 + async/await)
│   ├── workers/ts-worker.js     -> TypeScript 5.7.3 compiler + Worker run
│   ├── workers/py-worker.js     -> Pyodide v0.27.4 (CPython WASM)
│   └── workers/trace-worker.js  -> Step-by-step JS & Python tracer
└── Same-origin API (/api/* on Vercel Node.js Fluid Compute)
    ├── /api/execute               -> Judge0 CE (11 langs) + Wandbox OpenJDK 21
    ├── /api/run-cases             -> Batch DSA test runner
    ├── /api/share                 -> Short /s/<id> links (Supabase rk_snippets)
    ├── /api/config                -> Public publishable Supabase config only
    ├── /api/format                -> Multi-language formatter
    ├── /api/explain & /api/ai     -> Rule-based explainer + keyless free AI
    ├── /api/health                -> Live engine status & real limits
    └── /api/jobs/supabase-keepalive -> Private Vercel Schedule (every 3 days)
```

---

## Supported Languages

| Language | Default Engine | Alternate |
| :--- | :--- | :--- |
| **Java 21 / 17** | Judge0 CE JDK 17 (single-file fast path) | Wandbox OpenJDK 21 (multi-file, packages, virtual threads) |
| **Python 3** | Cloud Python 3.13 / 3.15 | Browser WASM (Pyodide v0.27.4) |
| **C17 / C++17** | Cloud GCC 14.1 / 13.2 | — |
| **JavaScript** | Browser Web Worker | Cloud Node.js 22 / 20 |
| **TypeScript** | Browser Worker + TS 5.7.3 | Cloud TypeScript 5.6.2 |
| **Go 1.23.5** | Cloud Judge0 CE | — |
| **Rust 1.85.0** | Cloud Judge0 CE | — |
| **Kotlin 2.1.10** | Cloud Judge0 CE | — |
| **C# (Mono 6.6)** | Cloud Judge0 CE | — |
| **SQL (SQLite 3)** | Cloud Judge0 CE | — |
| **HTML/CSS/JS** | Browser Live Preview `<iframe>` | — |

---

## Security & Environment Variables

- **No secrets in this repository.** Optional Supabase integration reads `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` strictly from environment variables (never service-role keys).
- Row-Level Security (RLS) isolates every user's synced `rk_projects` rows.
- Per-IP rate limits, concurrency caps, path-traversal protection, payload limits (`30` files / `400 KB`), and timeout caps enforced on `/api/*`.

---

## Honest Free-Tier Limitations

- External Maven JARs (Gson, Jackson, Apache Commons, JUnit 5) are not preinstalled on free public execution sandboxes; deploy the included `self-host/Dockerfile` if you need persistent custom JARs or PTY WebSockets.
- Public execution APIs (Judge0 CE / Wandbox) and Pollinations AI are free community endpoints with shared rate limits and no uptime SLA.
- The built-in rate limiter is per-instance in-memory.

---

## Local Verification & Optional Self-Host

```bash
npm run check
node tests/run_tests.mjs https://relaxkerno.vercel.app

# Optional container with OpenJDK 21 + Maven JARs + JUnit 5
docker compose -f self-host/docker-compose.yml up --build
```
