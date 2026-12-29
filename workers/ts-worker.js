let tsReady = false;
function ensureTypeScript() {
  if (tsReady && self.ts) return;
  self.postMessage({ type: 'status', text: 'Loading TypeScript 5.7.3 compiler…' });
  importScripts('https://cdn.jsdelivr.net/npm/typescript@5.7.3/lib/typescript.min.js');
  if (!self.ts) throw new Error('Failed to load TypeScript compiler from CDN.');
  tsReady = true;
}
function formatArg(arg) {
  if (typeof arg === 'string') return arg;
  if (arg instanceof Error) return arg.stack || arg.message;
  try { return JSON.stringify(arg, null, 2); } catch { return String(arg); }
}

self.onmessage = async (ev) => {
  const { code = '', stdin = '', file = 'main.ts' } = ev.data || {};
  const t0 = performance.now();
  try {
    ensureTypeScript();
    const out = self.ts.transpileModule(code, {
      fileName: file, reportDiagnostics: true,
      compilerOptions: { module: self.ts.ModuleKind.CommonJS, target: self.ts.ScriptTarget.ES2022, strict: false },
    });
    const compileMs = Math.max(1, Math.round(performance.now() - t0));
    const tsDiags = (out.diagnostics || []).map((d) => {
      const pos = d.file && d.start !== undefined ? d.file.getLineAndCharacterOfPosition(d.start) : { line: 0, character: 0 };
      return { file, line: pos.line + 1, column: pos.character + 1, message: self.ts.flattenDiagnosticMessageText(d.messageText, '\n'), snippet: '' };
    });
    if (tsDiags.length) {
      self.postMessage({
        type: 'done',
        result: {
          ok: false, stage: 'compile', engine: 'browser-ts-worker', engineLabel: 'Browser Worker · TypeScript 5.7',
          language: 'typescript', mainClass: file, stdout: '',
          stderr: tsDiags.map((d) => `${d.file}(${d.line},${d.column}): error: ${d.message}`).join('\n'),
          exitCode: 1, compileMs, runMs: 0, peakMemMb: null, diagnostics: tsDiags,
        },
      });
      return;
    }

    const runStart = performance.now(), stdout = [], stderr = [];
    const stdinLines = String(stdin || '').split(/\r?\n/); let stdinIdx = 0;
    let pendingTimers = 0, topLevelDone = false, finished = false, ok = true, exitCode = 0;
    const origSetTimeout = self.setTimeout.bind(self), origClearTimeout = self.clearTimeout.bind(self), activeTimers = new Set();

    function maybeFinish() {
      if (finished || !topLevelDone || pendingTimers > 0) return;
      finished = true;
      self.postMessage({
        type: 'done',
        result: {
          ok, stage: 'run', engine: 'browser-ts-worker', engineLabel: 'Browser Worker · TypeScript 5.7',
          language: 'typescript', mainClass: file,
          stdout: stdout.join('\n') + (stdout.length ? '\n' : ''),
          stderr: stderr.join('\n') + (stderr.length ? '\n' : ''),
          exitCode, compileMs, runMs: Math.max(1, Math.round(performance.now() - runStart)), peakMemMb: null, diagnostics: [],
        },
      });
    }

    const trackedSetTimeout = (cb, ms, ...args) => {
      pendingTimers++; let id;
      id = origSetTimeout(() => {
        activeTimers.delete(id);
        try { if (typeof cb === 'function') cb(...args); }
        catch (err) { ok = false; exitCode = 1; const msg = err?.stack || err?.message || String(err); stderr.push(msg); self.postMessage({ type: 'stream', stream: 'stderr', text: msg + '\n' }); }
        finally { pendingTimers = Math.max(0, pendingTimers - 1); maybeFinish(); }
      }, Math.min(ms || 0, 8000));
      activeTimers.add(id); return id;
    };
    const trackedClearTimeout = (id) => { if (activeTimers.has(id)) { activeTimers.delete(id); pendingTimers = Math.max(0, pendingTimers - 1); } origClearTimeout(id); maybeFinish(); };

    const customConsole = {
      log: (...args) => { const line = args.map(formatArg).join(' '); stdout.push(line); self.postMessage({ type: 'stream', stream: 'stdout', text: line + '\n' }); },
      info: (...args) => customConsole.log(...args),
      warn: (...args) => { const line = '[warn] ' + args.map(formatArg).join(' '); stderr.push(line); self.postMessage({ type: 'stream', stream: 'stderr', text: line + '\n' }); },
      error: (...args) => { const line = args.map(formatArg).join(' '); stderr.push(line); self.postMessage({ type: 'stream', stream: 'stderr', text: line + '\n' }); },
    };
    const readLine = () => (stdinIdx < stdinLines.length ? stdinLines[stdinIdx++] : '');
    const exportsObj = {}, moduleObj = { exports: exportsObj };

    try {
      const AsyncFn = Object.getPrototypeOf(async function () {}).constructor;
      await new AsyncFn('console', 'readLine', 'prompt', 'exports', 'module', 'setTimeout', 'clearTimeout', out.outputText)(customConsole, readLine, readLine, exportsObj, moduleObj, trackedSetTimeout, trackedClearTimeout);
    } catch (err) {
      ok = false; exitCode = 1;
      const msg = err?.stack || err?.message || String(err);
      stderr.push(msg); self.postMessage({ type: 'stream', stream: 'stderr', text: msg + '\n' });
    } finally { topLevelDone = true; maybeFinish(); }
  } catch (err) {
    self.postMessage({ type: 'done', result: { ok: false, stage: 'network', engine: 'browser-ts-worker', engineLabel: 'Browser Worker · TypeScript 5.7', language: 'typescript', mainClass: file, stdout: '', stderr: err.message || String(err), exitCode: -1, compileMs: 0, runMs: 0, diagnostics: [] } });
  }
};
