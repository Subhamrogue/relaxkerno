import crypto from 'node:crypto';
import { applyCors, checkRateLimit, readJsonBody, sanitizeFiles } from './_lib/rate-limit.js';

const SLUG_RE = /^[A-Za-z0-9]{6,16}$/;
const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const SUPPORTED_LANGS = new Set(['java', 'python', 'c', 'cpp', 'javascript', 'typescript', 'go', 'rust', 'kotlin', 'csharp', 'sql', 'web']);

function randomSlug(len = 8) {
  const bytes = crypto.randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

function getSupabaseCreds() {
  const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || '';
  return url && key ? { url, key } : null;
}

export default async function handler(req, res) {
  applyCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  const sb = getSupabaseCreds();
  if (!sb) {
    return res.status(503).json({ ok: false, error: 'Short link storage is not configured on this deployment.' });
  }

  if (req.method === 'GET') {
    const id = String(req.query?.id || '').trim();
    if (!SLUG_RE.test(id)) return res.status(400).json({ ok: false, error: 'Invalid snippet ID.' });

    try {
      const r = await fetch(
        `${sb.url}/rest/v1/rk_snippets?id=eq.${encodeURIComponent(id)}&select=id,title,language,entry_file,files,stdin,created_at&limit=1`,
        {
          headers: {
            apikey: sb.key,
            Authorization: `Bearer ${sb.key}`,
          },
        }
      );
      if (!r.ok) {
        const txt = await r.text();
        return res.status(502).json({ ok: false, error: `Lookup failed (${r.status}): ${txt.slice(0, 120)}` });
      }
      const rows = await r.json();
      if (!Array.isArray(rows) || !rows.length) {
        return res.status(404).json({ ok: false, error: 'Shared snippet not found.' });
      }
      const row = rows[0];
      return res.status(200).json({
        ok: true,
        snippet: {
          id: row.id,
          title: row.title,
          language: row.language,
          activeFile: row.entry_file,
          files: row.files,
          stdin: row.stdin || '',
          createdAt: row.created_at,
        },
      });
    } catch (err) {
      return res.status(502).json({ ok: false, error: err.message });
    }
  }

  if (req.method === 'POST') {
    const rl = checkRateLimit(req, { limit: 15, windowMs: 60_000, bucket: 'share' });
    if (!rl.ok) return res.status(429).json({ ok: false, error: `Rate limit reached. Retry in ${rl.retryAfterSec}s.` });

    try {
      const body = await readJsonBody(req);
      const language = String(body.language || 'java').toLowerCase();
      if (!SUPPORTED_LANGS.has(language)) return res.status(400).json({ ok: false, error: `Unsupported language: ${language}` });

      const files = sanitizeFiles(body.files);
      const entryFile = body.entryFile && files[body.entryFile] ? body.entryFile : Object.keys(files)[0];
      const title = String(body.title || 'Shared Snippet').trim().slice(0, 80) || 'Shared Snippet';
      const stdin = typeof body.stdin === 'string' ? body.stdin.slice(0, 64 * 1024) : '';

      // Optionally bind owner_id when caller passes a valid Supabase Auth Bearer JWT
      const authHeader = String(req.headers?.authorization || '');
      const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      let ownerId = null;
      let writeAuth = `Bearer ${sb.key}`;
      if (bearer && bearer !== sb.key) {
        try {
          const uRes = await fetch(`${sb.url}/auth/v1/user`, {
            headers: { apikey: sb.key, Authorization: `Bearer ${bearer}` },
          });
          if (uRes.ok) {
            const u = await uRes.json();
            if (u && u.id) {
              ownerId = u.id;
              writeAuth = `Bearer ${bearer}`;
            }
          }
        } catch {}
      }

      const id = randomSlug(8);
      const insertRes = await fetch(`${sb.url}/rest/v1/rk_snippets`, {
        method: 'POST',
        headers: {
          apikey: sb.key,
          Authorization: writeAuth,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          id,
          title,
          language,
          entry_file: entryFile,
          files,
          stdin,
          owner_id: ownerId,
        }),
      });

      if (!insertRes.ok) {
        const txt = await insertRes.text();
        return res.status(502).json({ ok: false, error: `Save failed (${insertRes.status}): ${txt.slice(0, 140)}` });
      }

      const host = req.headers?.host || 'relaxkerno.vercel.app';
      const proto = String(host).startsWith('localhost') || String(host).startsWith('127.') ? 'http' : 'https';
      return res.status(201).json({ ok: true, id, url: `${proto}://${host}/s/${id}` });
    } catch (err) {
      return res.status(err.status || 502).json({ ok: false, error: err.message });
    }
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed' });
}
