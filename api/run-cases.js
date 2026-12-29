import { applyCors, checkRateLimit, readJsonBody, sanitizeFiles, withConcurrencyGuard } from './_lib/rate-limit.js';
import { executeCloud } from './_lib/runners.js';

const SUPPORTED = new Set(['java', 'python', 'c', 'cpp', 'javascript', 'typescript', 'go', 'rust', 'kotlin', 'csharp', 'sql']);

export default async function handler(req, res) {
  applyCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  const rl = checkRateLimit(req, { limit: 15, windowMs: 60_000, bucket: 'cases' });
  if (!rl.ok) {
    return res.status(429).json({ ok: false, error: `Rate limit reached. Retry in ${rl.retryAfterSec}s.` });
  }

  try {
    const body = await readJsonBody(req);
    const language = String(body.language || 'java').toLowerCase();
    if (!SUPPORTED.has(language)) return res.status(400).json({ ok: false, error: `Unsupported language: ${language}` });
    const files = sanitizeFiles(body.files);
    const entryFile = body.entryFile && files[body.entryFile] ? body.entryFile : Object.keys(files)[0];
    const cases = Array.isArray(body.cases) ? body.cases.slice(0, 10) : [];
    if (!cases.length) return res.status(400).json({ ok: false, error: 'Provide at least one test case.' });

    const timeoutSec = Math.min(12, Math.max(1, Number(body.timeoutSec) || 8));
    let totalCompileMs = 0;
    const results = [];

    for (const tc of cases) {
      const r = await withConcurrencyGuard(() =>
        executeCloud({ files, entryFile, language, stdin: String(tc.stdin ?? ''), timeoutSec })
      );
      totalCompileMs += r.compileMs || 0;
      if (r.stage === 'compile') {
        return res.status(200).json({
          ok: false,
          stage: 'compile',
          stdout: r.stdout,
          stderr: r.stderr,
          diagnostics: r.diagnostics || [],
          compileMs: totalCompileMs,
          passedCount: 0,
          totalCount: cases.length,
          results: [],
        });
      }
      const actual = String(r.stdout || '').replace(/\r\n/g, '\n').trim();
      const expected = String(tc.expected ?? '').replace(/\r\n/g, '\n').trim();
      const passed = r.ok && actual === expected;
      results.push({
        id: String(tc.id ?? results.length + 1),
        passed,
        status: passed ? 'pass' : (r.stage === 'timeout' ? 'timeout' : (!r.ok ? 'error' : 'fail')),
        actual,
        expected,
        stderr: r.stderr || '',
        runMs: r.runMs || 0,
        peakMemMb: r.peakMemMb ?? null,
      });
    }

    const passedCount = results.filter((x) => x.passed).length;
    return res.status(200).json({
      ok: passedCount === results.length,
      stage: 'run',
      compileMs: totalCompileMs,
      passedCount,
      totalCount: results.length,
      results,
    });
  } catch (err) {
    return res.status(err.status || 502).json({ ok: false, error: err.message });
  }
}
