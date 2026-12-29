// Accurate compiler/runtime error diagnostic parser for Java, C, C++, Python, JS, TS.

const JAVAC_RE = /^([^:\n]+\.java):(\d+):\s*(?:error|warning):\s*(.+)$/;
const GCC_RE = /^([^:\n]+):(\d+):(\d+):\s*(?:fatal )?error:\s*(.+)$/;
const PY_RE = /File "([^"]+)", line (\d+)/g;
const TSC_RE = /^([^(:\n]+)\((\d+),(\d+)\):\s*error\s+TS\d+:\s*(.+)$/;

function snippetFor(files, file, line) {
  const src = files[file] || '';
  if (!src) return '';
  const lines = src.split(/\r?\n/);
  const idx = Math.max(0, Math.min(lines.length - 1, line - 1));
  const start = Math.max(0, idx - 1);
  const end = Math.min(lines.length, idx + 2);
  const out = [];
  for (let i = start; i < end; i++) {
    const marker = i === idx ? '>' : ' ';
    out.push(`${marker} ${String(i + 1).padStart(3)} | ${lines[i]}`);
  }
  return out.join('\n');
}

function matchFileName(rawPath, files, fallback) {
  const clean = String(rawPath || '').replace(/\\/g, '/').replace(/^.*\/(work|tmp|sandbox)\/[^/]+\//, '');
  if (files[clean]) return clean;
  const base = clean.split('/').pop();
  if (base && files[base]) return base;
  for (const k of Object.keys(files)) {
    if (k.endsWith('/' + base) || k === base) return k;
  }
  // Wandbox compiles entry as prog.java — remap back to actual entry file
  if (/^prog\.(java|c|cpp|py|js|ts)$/i.test(base) && fallback && files[fallback]) {
    return fallback;
  }
  return fallback || base || clean;
}

export function parseDiagnostics(stderr, files = {}, language = 'java', entryFile = '') {
  if (!stderr) return [];
  const diags = [];
  const lines = String(stderr).split(/\r?\n/);

  if (language === 'java') {
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(JAVAC_RE);
      if (m) {
        const file = matchFileName(m[1], files, entryFile);
        const line = Number(m[2]) || 1;
        let col = 1;
        for (let j = i + 1; j < Math.min(lines.length, i + 4); j++) {
          const caret = lines[j].indexOf('^');
          if (caret >= 0) { col = caret + 1; break; }
        }
        diags.push({ file, line, column: col, message: m[3].trim(), snippet: snippetFor(files, file, line) });
      }
    }
    // Runtime Java exception stack trace fallback
    if (!diags.length) {
      const exMatch = stderr.match(/Exception in thread "[^"]*" ([^\n]+)\n(?:\s*at [^\n]*\(([^:)]+):(\d+)\))/);
      if (exMatch) {
        const file = matchFileName(exMatch[2], files, entryFile);
        const line = Number(exMatch[3]) || 1;
        diags.push({ file, line, column: 1, message: exMatch[1].trim(), snippet: snippetFor(files, file, line) });
      }
    }
  } else if (language === 'c' || language === 'cpp') {
    for (const ln of lines) {
      const m = ln.match(GCC_RE);
      if (m) {
        const file = matchFileName(m[1], files, entryFile);
        const line = Number(m[2]) || 1;
        const col = Number(m[3]) || 1;
        diags.push({ file, line, column: col, message: m[4].trim(), snippet: snippetFor(files, file, line) });
      }
    }
  } else if (language === 'typescript') {
    for (const ln of lines) {
      const m = ln.match(TSC_RE);
      if (m) {
        const file = matchFileName(m[1], files, entryFile);
        const line = Number(m[2]) || 1;
        const col = Number(m[3]) || 1;
        diags.push({ file, line, column: col, message: m[4].trim(), snippet: snippetFor(files, file, line) });
      }
    }
  } else if (language === 'python') {
    let lastMatch = null;
    for (const m of stderr.matchAll(PY_RE)) lastMatch = m;
    const msgLine = lines.filter(Boolean).pop() || 'Python error';
    if (lastMatch) {
      const file = matchFileName(lastMatch[1], files, entryFile);
      const line = Number(lastMatch[2]) || 1;
      diags.push({ file, line, column: 1, message: msgLine.trim(), snippet: snippetFor(files, file, line) });
    }
  } else if (language === 'javascript') {
    const m = stderr.match(/:(\d+)(?::(\d+))?\s*\n/) || stderr.match(/\((?:.*:)?(\d+):(\d+)\)/);
    const errLine = lines.find((l) => /Error:/.test(l)) || lines[0] || 'Runtime error';
    if (m) {
      const line = Number(m[1]) || 1;
      const col = Number(m[2]) || 1;
      const file = entryFile || Object.keys(files)[0] || 'main.js';
      diags.push({ file, line, column: col, message: errLine.trim(), snippet: snippetFor(files, file, line) });
    }
  } else if (language === 'go') {
    for (const ln of lines) {
      const m = ln.match(/^([^:\n]+\.go):(\d+)(?::(\d+))?:\s*(.+)$/);
      if (m) {
        const file = matchFileName(m[1], files, entryFile);
        const line = Number(m[2]) || 1;
        diags.push({ file, line, column: Number(m[3]) || 1, message: m[4].trim(), snippet: snippetFor(files, file, line) });
      }
    }
  } else if (language === 'rust') {
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^error(?:\[E\d+\])?:\s*(.+)$/);
      if (m) {
        const loc = (lines[i + 1] || '').match(/-->\s*([^:\n]+):(\d+):(\d+)/);
        const file = loc ? matchFileName(loc[1], files, entryFile) : (entryFile || Object.keys(files)[0]);
        const line = loc ? Number(loc[2]) || 1 : 1;
        const col = loc ? Number(loc[3]) || 1 : 1;
        diags.push({ file, line, column: col, message: m[1].trim(), snippet: snippetFor(files, file, line) });
      }
    }
  } else if (language === 'kotlin') {
    for (const ln of lines) {
      const m = ln.match(/^([^:\n]+\.kt):(\d+):(\d+):\s*(?:error|warning):\s*(.+)$/);
      if (m) {
        const file = matchFileName(m[1], files, entryFile);
        const line = Number(m[2]) || 1;
        diags.push({ file, line, column: Number(m[3]) || 1, message: m[4].trim(), snippet: snippetFor(files, file, line) });
      }
    }
  } else if (language === 'csharp') {
    for (const ln of lines) {
      const m = ln.match(/^([^(:\n]+\.cs)\((\d+),(\d+)\):\s*error\s+[A-Z]+\d+:\s*(.+)$/);
      if (m) {
        const file = matchFileName(m[1], files, entryFile);
        const line = Number(m[2]) || 1;
        diags.push({ file, line, column: Number(m[3]) || 1, message: m[4].trim(), snippet: snippetFor(files, file, line) });
      }
    }
  } else if (language === 'sql') {
    const m = stderr.match(/near line (\d+):\s*(.+)/i) || stderr.match(/Error:\s*(.+)/i);
    if (m) {
      const line = m[2] ? Number(m[1]) || 1 : 1;
      const msg = (m[2] || m[1] || 'SQL Error').trim();
      const file = entryFile || Object.keys(files)[0] || 'query.sql';
      diags.push({ file, line, column: 1, message: msg, snippet: snippetFor(files, file, line) });
    }
  }

  return diags.slice(0, 20);
}
