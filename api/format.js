import { applyCors, readJsonBody } from './_lib/rate-limit.js';

function formatBraceCode(src, indentStr = '    ') {
  const lines = String(src || '').replace(/\r\n/g, '\n').split('\n');
  let depth = 0;
  let inBlockComment = false;
  const out = [];

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed) {
      if (out.length && out[out.length - 1] !== '') out.push('');
      continue;
    }
    if (trimmed.startsWith('/*')) inBlockComment = true;
    const isComment = inBlockComment || trimmed.startsWith('//') || trimmed.startsWith('*');
    if (trimmed.endsWith('*/')) inBlockComment = false;

    const leadingClose = !isComment && /^[}\])]/.test(trimmed);
    if (leadingClose && depth > 0) depth--;

    out.push(indentStr.repeat(depth) + trimmed);

    if (!isComment) {
      const stripped = trimmed.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/.*$/g, '');
      const opens = (stripped.match(/{/g) || []).length;
      const closes = (stripped.match(/}/g) || []).length;
      depth = Math.max(0, depth + opens - closes + (leadingClose && trimmed.startsWith('}') ? 1 : 0));
    }
  }
  return out.join('\n').trimEnd() + '\n';
}

function formatPython(src) {
  return String(src || '')
    .replace(/\r\n/g, '\n')
    .replace(/\t/g, '    ')
    .split('\n')
    .map((l) => l.replace(/\s+$/, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trimEnd() + '\n';
}

export default async function handler(req, res) {
  applyCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  try {
    const body = await readJsonBody(req);
    const language = String(body.language || 'java').toLowerCase();
    const code = String(body.code || '');
    const formatted = (language === 'python' || language === 'sql')
      ? formatPython(code)
      : formatBraceCode(code, (language === 'javascript' || language === 'typescript' || language === 'web') ? '  ' : '    ');
    return res.status(200).json({ ok: true, formatted, formatter: 'RelaxKerno Built-in Formatter' });
  } catch (err) {
    return res.status(err.status || 400).json({ ok: false, error: err.message });
  }
}
