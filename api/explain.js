import { applyCors, checkRateLimit, readJsonBody } from './_lib/rate-limit.js';
import { ruleBasedExplain, askFreeAI } from './_lib/explain.js';

export default async function handler(req, res) {
  applyCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  const rl = checkRateLimit(req, { limit: 25, windowMs: 60_000, bucket: 'explain' });
  if (!rl.ok) return res.status(429).json({ ok: false, error: `Rate limit reached. Retry in ${rl.retryAfterSec}s.` });

  try {
    const body = await readJsonBody(req);
    const base = ruleBasedExplain(body);
    if (!body.useAI) {
      return res.status(200).json(base);
    }
    try {
      const reply = await askFreeAI([
        {
          role: 'system',
          content: 'You are a concise senior programming tutor inside RelaxKerno IDE. Explain the error in 2-3 clear sentences and provide a short fix snippet.',
        },
        {
          role: 'user',
          content: `Language: ${body.language}\nFile: ${body.file}:${body.line}\nError: ${body.message}\n\nCode:\n${String(body.code || '').slice(0, 4000)}`,
        },
      ]);
      return res.status(200).json({ ...base, source: 'ai', aiExplanation: reply });
    } catch {
      return res.status(200).json(base);
    }
  } catch (err) {
    return res.status(err.status || 400).json({ ok: false, error: err.message });
  }
}
