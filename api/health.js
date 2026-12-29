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
        java: 'JDK 17 (Judge0 CE) + OpenJDK 21 (Wandbox)',
        python: 'Python 3.13 (Judge0 CE) / 3.15 (Wandbox)',
        c: 'GCC 14.1 (Judge0 CE) / 13.2 (Wandbox)',
        cpp: 'GCC 14.1 C++17 (Judge0 CE) / 13.2 (Wandbox)',
        javascript: 'Node.js 22 (Judge0 CE) / 20 (Wandbox)',
        typescript: 'TypeScript 5.6 (Judge0 CE / Wandbox)',
        go: 'Go 1.23.5 (Judge0 CE)',
        rust: 'Rust 1.85.0 (Judge0 CE)',
        kotlin: 'Kotlin 2.1.10 (Judge0 CE)',
        csharp: 'C# Mono 6.6 (Judge0 CE)',
        sql: 'SQLite 3 (Judge0 CE)',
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
