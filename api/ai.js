import { applyCors, checkRateLimit, readJsonBody } from './_lib/rate-limit.js';
import { askFreeAI } from './_lib/explain.js';

const MODE_PROMPTS = {
  explain: 'Explain the provided code clearly and concisely (purpose, flow, time/space complexity).',
  debug: 'Find bugs, edge cases, or logical errors in the provided code and show how to fix them.',
  generate: 'Write clean, idiomatic, runnable code for the user request in the specified language. Wrap code in a fenced code block.',
  fix: 'Return a brief explanation followed by the FULL corrected file inside a single fenced code block.',
  chat: 'Answer the programming question concisely with runnable examples when helpful.',
};

export default async function handler(req, res) {
  applyCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  const rl = checkRateLimit(req, { limit: 20, windowMs: 60_000, bucket: 'ai' });
  if (!rl.ok) return res.status(429).json({ ok: false, error: `AI rate limit reached. Retry in ${rl.retryAfterSec}s.` });

  try {
    const body = await readJsonBody(req);
    const mode = MODE_PROMPTS[body.mode] ? body.mode : 'chat';
    const language = String(body.language || 'java');
    const prompt = String(body.prompt || '').slice(0, 4000);
    const code = String(body.code || '').slice(0, 8000);
    const stderr = String(body.stderr || '').slice(0, 2000);

    if (!prompt && !code) {
      return res.status(400).json({ ok: false, error: 'Provide a prompt or code context.' });
    }

    const userParts = [`Language: ${language}`];
    if (prompt) userParts.push(`Request: ${prompt}`);
    if (code) userParts.push(`Active Code:\n\`\`\`${language}\n${code}\n\`\`\``);
    if (stderr) userParts.push(`Recent Error Output:\n${stderr}`);

    const reply = await askFreeAI([
      {
        role: 'system',
        content: `You are RelaxKerno AI, a senior developer assistant inside RelaxKerno IDE. ${MODE_PROMPTS[mode]} Be concise and accurate.`,
      },
      { role: 'user', content: userParts.join('\n\n') },
    ]);

    return res.status(200).json({ ok: true, provider: 'Pollinations Free AI', mode, reply });
  } catch (err) {
    return res.status(502).json({
      ok: false,
      error: `Free AI service is temporarily busy (${err.message}). Built-in rule explanations still work offline.`,
    });
  }
}
