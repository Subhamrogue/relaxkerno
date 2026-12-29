// Real Step-by-Step Execution Tracer Worker for JavaScript & Python (Pyodide sys.settrace).
// Runs completely off the main thread so infinite loops cannot freeze RelaxKerno.

const MAX_STEPS = 180;
let pyodide = null;

function serializeVal(v, depth = 0) {
  if (depth > 2) return '…';
  if (v === null) return 'null';
  if (v === undefined) return 'undefined';
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (typeof v === 'string') return v.length > 60 ? JSON.stringify(v.slice(0, 60) + '…') : JSON.stringify(v);
  if (typeof v === 'function') return `[fn ${v.name || 'anon'}]`;
  if (Array.isArray(v)) {
    const items = v.slice(0, 12).map((x) => serializeVal(x, depth + 1));
    return `[${items.join(', ')}${v.length > 12 ? ', …' : ''}]`;
  }
  if (typeof v === 'object') {
    const keys = Object.keys(v).slice(0, 8);
    const pairs = keys.map((k) => `${k}: ${serializeVal(v[k], depth + 1)}`);
    return `{${pairs.join(', ')}${Object.keys(v).length > 8 ? ', …' : ''}}`;
  }
  return String(v);
}

function runJsTrace(code, stdin) {
  const steps = [];
  const stdinLines = String(stdin || '').split(/\r?\n/);
  let stdinIdx = 0;
  let stdout = '';

  const readLine = () => (stdinIdx < stdinLines.length ? stdinLines[stdinIdx++] : '');
  const consoleProxy = {
    log: (...args) => { stdout += args.map((a) => (typeof a === 'object' ? serializeVal(a) : String(a))).join(' ') + '\n'; },
    error: (...args) => { stdout += '[err] ' + args.map(String).join(' ') + '\n'; },
    warn: (...args) => { stdout += args.map(String).join(' ') + '\n'; },
  };

  // Collect simple top-level/block variable names declared via let/const/var/function params
  const varNames = new Set();
  for (const m of code.matchAll(/\b(?:let|const|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)/g)) {
    varNames.add(m[1]);
  }
  for (const m of code.matchAll(/\bfor\s*\(\s*(?:let|const|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)/g)) {
    varNames.add(m[1]);
  }
  const tracked = Array.from(varNames).slice(0, 20);

  // Instrument safe standalone statements (skip lines inside multiline strings / braces-only lines)
  const lines = code.replace(/\r\n/g, '\n').split('\n');
  const snapshotExpr = `{${tracked.map((v) => `${v}:(typeof ${v}!=='undefined'?${v}:undefined)`).join(',')}}`;
  const instrLines = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const t = line.trim();
    const skip = !t
      || t.startsWith('//')
      || t.startsWith('/*')
      || t.startsWith('*')
      || t.startsWith('import ')
      || t.startsWith('export ')
      || t.startsWith('else')
      || t.startsWith('catch')
      || t.startsWith('finally')
      || /^[}\]);,]+$/.test(t)
      || t.endsWith('`')
      || /=>\s*$/.test(t)
      || /:\s*$/.test(t);

    if (!skip && !t.startsWith('return ') && !t.startsWith('throw ')) {
      instrLines.push(`__RK_STEP(${i + 1}, () => (${snapshotExpr}));`);
    }
    instrLines.push(line);
  }

  let truncated = false;
  const __RK_STEP = (lineNo, getVars) => {
    if (steps.length >= MAX_STEPS) { truncated = true; return; }
    let locals = {};
    try {
      const raw = getVars();
      for (const [k, v] of Object.entries(raw)) {
        if (v !== undefined) locals[k] = serializeVal(v);
      }
    } catch {}
    steps.push({ line: lineNo, vars: locals, stdout });
  };

  let error = null;
  try {
    const fn = new Function('console', 'readLine', 'prompt', '__RK_STEP', instrLines.join('\n'));
    fn(consoleProxy, readLine, readLine, __RK_STEP);
    // Final snapshot after last line finishes
    if (steps.length < MAX_STEPS) {
      const last = steps[steps.length - 1];
      if (!last || last.stdout !== stdout) {
        steps.push({ line: lines.length, vars: last ? { ...last.vars } : {}, stdout });
      }
    }
  } catch (err) {
    error = err?.message || String(err);
  }

  return { ok: !error, language: 'javascript', steps, stdout, error, truncated };
}

async function ensurePyodide() {
  if (pyodide) return pyodide;
  self.postMessage({ type: 'status', text: 'Loading Python WASM tracer (Pyodide v0.27.4)…' });
  importScripts('https://cdn.jsdelivr.net/pyodide/v0.27.4/full/pyodide.js');
  pyodide = await self.loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.4/full/' });
  return pyodide;
}

async function runPyTrace(code, stdin) {
  const py = await ensurePyodide();
  py.globals.set('__rk_code', code);
  py.globals.set('__rk_stdin', String(stdin || ''));
  py.globals.set('__rk_max', MAX_STEPS);

  const runner = `
import sys, io, json

_stdout = io.StringIO()
_old_stdout = sys.stdout
_old_stdin = sys.stdin
sys.stdout = _stdout
sys.stdin = io.StringIO(__rk_stdin)

_steps = []
_truncated = False
_error = None
_filename = "<user_code>"

def _fmt(v, depth=0):
    if depth > 2:
        return "..."
    try:
        if isinstance(v, (int, float, bool, type(None))):
            return repr(v)
        if isinstance(v, str):
            return repr(v[:60] + "..." if len(v) > 60 else v)
        if isinstance(v, list):
            return "[" + ", ".join(_fmt(x, depth+1) for x in v[:12]) + (", ..." if len(v) > 12 else "") + "]"
        if isinstance(v, tuple):
            return "(" + ", ".join(_fmt(x, depth+1) for x in v[:12]) + (", ..." if len(v) > 12 else "") + ")"
        if isinstance(v, dict):
            items = list(v.items())[:8]
            return "{" + ", ".join(f"{_fmt(k, depth+1)}: {_fmt(val, depth+1)}" for k, val in items) + (", ..." if len(v) > 8 else "") + "}"
        if isinstance(v, set):
            items = list(v)[:8]
            return "{" + ", ".join(_fmt(x, depth+1) for x in items) + (", ..." if len(v) > 8 else "") + "}"
        r = repr(v)
        return r[:60] + "..." if len(r) > 60 else r
    except Exception:
        return "<obj>"

def _tracer(frame, event, arg):
    global _truncated
    if frame.f_code.co_filename != _filename:
        return None
    if event == "line":
        if len(_steps) >= __rk_max:
            _truncated = True
            return None
        locs = {}
        for k, v in frame.f_locals.items():
            if not k.startswith("__") and not callable(v) and type(v).__name__ != "module":
                locs[k] = _fmt(v)
        _steps.append({"line": frame.f_lineno, "vars": locs, "stdout": _stdout.getvalue()})
    return _tracer

try:
    _compiled = compile(__rk_code, _filename, "exec")
    sys.settrace(_tracer)
    exec(_compiled, {})
except Exception as e:
    _error = f"{type(e).__name__}: {e}"
finally:
    sys.settrace(None)
    sys.stdout = _old_stdout
    sys.stdin = _old_stdin

_out = _stdout.getvalue()
if len(_steps) < __rk_max and (not _steps or _steps[-1]["stdout"] != _out):
    _last_vars = _steps[-1]["vars"] if _steps else {}
    _steps.append({"line": len(__rk_code.splitlines()) or 1, "vars": _last_vars, "stdout": _out})

json.dumps({"ok": _error is None, "language": "python", "steps": _steps, "stdout": _out, "error": _error, "truncated": _truncated})
`;
  const raw = await py.runPythonAsync(runner);
  return JSON.parse(raw);
}

self.onmessage = async (ev) => {
  const { language, code, stdin } = ev.data || {};
  try {
    const result = language === 'python'
      ? await runPyTrace(String(code || ''), stdin)
      : runJsTrace(String(code || ''), stdin);
    self.postMessage({ type: 'done', result });
  } catch (err) {
    self.postMessage({
      type: 'done',
      result: { ok: false, language, steps: [], stdout: '', error: err?.message || String(err), truncated: false },
    });
  }
};
