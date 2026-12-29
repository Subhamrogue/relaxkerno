// Sliding-window in-memory rate limiter + concurrency guard for serverless instances.
// Note: serverless instances may scale horizontally; pair with Vercel Firewall / Upstash Redis for global limits.

const buckets = new Map();
let activeRuns = 0;
const MAX_CONCURRENT = 8;

export function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || '';
  const ip = Array.isArray(fwd) ? fwd[0] : String(fwd).split(',')[0].trim();
  return ip || 'unknown';
}

export function checkRateLimit(req, { limit = 30, windowMs = 60_000, bucket = 'exec' } = {}) {
  const now = Date.now();
  const key = `${bucket}:${getClientIp(req)}`;
  let list = buckets.get(key);
  if (!list) {
    list = [];
    buckets.set(key, list);
  }
  const cutoff = now - windowMs;
  while (list.length && list[0] < cutoff) list.shift();
  if (list.length >= limit) {
    const retryAfterSec = Math.max(1, Math.ceil((list[0] + windowMs - now) / 1000));
    return { ok: false, retryAfterSec, remaining: 0 };
  }
  list.push(now);
  // Prevent unbounded growth on long-lived warm instances
  if (buckets.size > 2000) {
    for (const [k, v] of buckets.entries()) {
      if (!v.length || v[v.length - 1] < cutoff) buckets.delete(k);
    }
  }
  return { ok: true, remaining: Math.max(0, limit - list.length), retryAfterSec: 0 };
}

export async function withConcurrencyGuard(fn) {
  if (activeRuns >= MAX_CONCURRENT) {
    const err = new Error('Execution queue is busy — please retry in a moment.');
    err.status = 429;
    throw err;
  }
  activeRuns++;
  try {
    return await fn();
  } finally {
    activeRuns--;
  }
}

export function applyCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('X-Content-Type-Options', 'nosniff');
}

export function readJsonBody(req, maxBytes = 512 * 1024) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(Object.assign(new Error('Request payload too large (max 512 KB).'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(Object.assign(new Error('Invalid JSON request body.'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

export function sanitizeFiles(files) {
  if (!files || typeof files !== 'object' || Array.isArray(files)) {
    throw Object.assign(new Error('Missing or invalid files map.'), { status: 400 });
  }
  const entries = Object.entries(files);
  if (entries.length === 0) {
    throw Object.assign(new Error('Project has no files.'), { status: 400 });
  }
  if (entries.length > 30) {
    throw Object.assign(new Error('Too many files (max 30 per execution).'), { status: 400 });
  }
  const out = {};
  let totalBytes = 0;
  for (const [rawName, rawContent] of entries) {
    const cleanName = String(rawName || '')
      .replace(/\\/g, '/')
      .replace(/^\/+/, '');
    if (
      !cleanName ||
      cleanName.includes('..') ||
      !/^[A-Za-z0-9_][A-Za-z0-9_.\-/]*$/.test(cleanName)
    ) {
      throw Object.assign(new Error(`Invalid file path: ${rawName}`), { status: 400 });
    }
    const content = typeof rawContent === 'string' ? rawContent : String(rawContent ?? '');
    totalBytes += Buffer.byteLength(content, 'utf8');
    if (totalBytes > 400 * 1024) {
      throw Object.assign(new Error('Total source size exceeds 400 KB limit.'), { status: 413 });
    }
    out[cleanName] = content;
  }
  return out;
}
