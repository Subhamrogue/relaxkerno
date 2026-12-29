import { applyCors } from './_lib/rate-limit.js';

export default async function handler(req, res) {
  applyCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  return res.status(200).json({
    ok: true,
    service: 'RelaxKerno API',
    version: '1.0.0',
    mode: 'hybrid',
    engines: {
      browser: {
        javascript: 'Web Worker (Sandboxed JS + Step Visualizer)',
        typescript: 'Web Worker + TypeScript 5.7.3',
        python: 'Pyodide v0.27.4 (CPython WASM Worker + Tracer)',
        web: 'Sandboxed Live HTML/CSS/JS Preview iframe',
      },
      cloud: {
        java: 'OpenJDK 21 (Wandbox) + Paiza + Judge0 CE',
        python: 'Python 3 (Paiza) / 3.15 (Wandbox) / 3.13 (Judge0 CE)',
        c: 'GCC C17 (Paiza / Wandbox / Judge0 CE)',
        cpp: 'GCC C++17 (Paiza / Wandbox / Judge0 CE)',
        javascript: 'Node.js (Paiza / Wandbox / Judge0 CE)',
        typescript: 'TypeScript (Paiza / Wandbox / Judge0 CE)',
        go: 'Go (Paiza / Official Go Playground / Judge0 CE)',
        rust: 'Rust (Paiza / Official Rust Playground / Judge0 CE)',
        kotlin: 'Kotlin (Paiza / JetBrains Official API / Judge0 CE)',
        csharp: 'C# (Paiza / Wandbox Mono 6.12 / Judge0 CE)',
        sql: 'SQLite 3.46 (Wandbox / Judge0 CE)',
      },
    },
    limits: {
      maxFiles: 30,
      maxTotalSourceKb: 400,
      maxCloudTimeoutSec: 25,
      rateLimitPerMin: 30,
      externalMavenJars: 'Requires self-host/Dockerfile container (not preinstalled on free public sandboxes)',
    },
    ai: {
      provider: 'Pollinations Free Gateway + Deterministic Rules',
      requiresKey: false,
    },
    cloudSync: {
      enabled: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY),
      provider: 'Supabase (optional accounts + short /s/ links)',
    },
  });
}
