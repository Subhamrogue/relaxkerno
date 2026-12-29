import { applyCors, checkRateLimit, readJsonBody, sanitizeFiles, withConcurrencyGuard } from './_lib/rate-limit.js';
import { executeCloud } from './_lib/runners.js';

const SUPPORTED = new Set(['java', 'python', 'c', 'cpp', 'javascript', 'typescript', 'go', 'rust', 'kotlin', 'csharp', 'sql']);

export default async function handler(req, res) {
  applyCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  const rl = checkRateLimit(req, { limit: 30, windowMs: 60_000, bucket: 'execute' });
  res.setHeader('X-RateLimit-Remaining', String(rl.remaining));
  if (!rl.ok) {
    res.setHeader('Retry-After', String(rl.retryAfterSec));
    return res.status(429).json({ ok: false, error: `Rate limit reached. Retry in ${rl.retryAfterSec}s.` });
  }

  try {
    const body = await readJsonBody(req);
    const language = String(body.language || 'java').toLowerCase();
    if (!SUPPORTED.has(language)) {
      return res.status(400).json({ ok: false, error: `Unsupported language: ${language}` });
    }
    const files = sanitizeFiles(body.files);
    const entryFile = body.entryFile && files[body.entryFile] ? body.entryFile : Object.keys(files)[0];
    const stdin = typeof body.stdin === 'string' ? body.stdin.slice(0, 128 * 1024) : '';
    const timeoutSec = Math.min(25, Math.max(1, Number(body.timeoutSec) || 20));

    const result = await withConcurrencyGuard(() =>
      executeCloud({ files, entryFile, language, stdin, timeoutSec })
    );
    return res.status(200).json(result);
  } catch (err) {
    const status = err.status || 502;
    return res.status(status).json({
      ok: false,
      stage: status >= 500 ? 'network' : 'validation',
      stdout: '',
      stderr: err.message || 'Execution failed.',
      exitCode: -1,
      compileMs: 0,
      runMs: 0,
      diagnostics: [],
    });
  }
}
