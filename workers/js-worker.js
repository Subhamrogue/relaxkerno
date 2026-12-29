// Sandboxed JavaScript execution Web Worker (runs completely off main thread).
// Properly waits for async/await AND scheduled setTimeout callbacks before exiting.

function formatArg(arg) {
  if (typeof arg === 'string') return arg;
  if (arg instanceof Error) return arg.stack || arg.message;
  try { return JSON.stringify(arg, null, 2); } catch { return String(arg); }
}

self.onmessage = async (ev) => {
  const { code = '', stdin = '', file = 'main.js' } = ev.data || {};
  const t0 = performance.now();
  const stdout = [];
  const stderr = [];
  const stdinLines = String(stdin || '').split(/\r?\n/);
  let stdinIdx = 0;

  let pendingTimers = 0;
  let topLevelDone = false;
  let finished = false;
  let ok = true;
  let exitCode = 0;

  const origSetTimeout = self.setTimeout.bind(self);
  const origClearTimeout = self.clearTimeout.bind(self);
  const activeTimers = new Set();

  function maybeFinish() {
    if (finished || !topLevelDone || pendingTimers > 0) return;
    finished = true;
    const runMs = Math.max(1, Math.round(performance.now() - t0));
    const peakMemMb = (self.performance && self.performance.memory)
      ? Math.round((self.performance.memory.usedJSHeapSize / (1024 * 1024)) * 10) / 10
      : null;
    self.postMessage({
      type: 'done',
      result: {
        ok,
        stage: 'run',
        engine: 'browser-js-worker',
        engineLabel: 'Browser Worker · JavaScript',
        language: 'javascript',
        mainClass: file,
        stdout: stdout.join('\n') + (stdout.length ? '\n' : ''),
        stderr: stderr.join('\n') + (stderr.length ? '\n' : ''),
        exitCode,
        compileMs: 0,
        runMs,
        peakMemMb,
        diagnostics: [],
      },
    });
  }

  const trackedSetTimeout = (cb, ms, ...args) => {
    pendingTimers++;
    let id;
    id = origSetTimeout(() => {
      activeTimers.delete(id);
      try { if (typeof cb === 'function') cb(...args); }
      catch (err) {
        ok = false; exitCode = 1;
        const msg = err?.stack || err?.message || String(err);
        stderr.push(msg);
        self.postMessage({ type: 'stream', stream: 'stderr', text: msg + '\n' });
      } finally {
        pendingTimers = Math.max(0, pendingTimers - 1);
        maybeFinish();
      }
    }, Math.min(ms || 0, 8000));
    activeTimers.add(id);
    return id;
  };

  const trackedClearTimeout = (id) => {
    if (activeTimers.has(id)) {
      activeTimers.delete(id);
      pendingTimers = Math.max(0, pendingTimers - 1);
    }
    origClearTimeout(id);
    maybeFinish();
  };

  const customConsole = {
    log: (...args) => { const line = args.map(formatArg).join(' '); stdout.push(line); self.postMessage({ type: 'stream', stream: 'stdout', text: line + '\n' }); },
    info: (...args) => customConsole.log(...args),
    warn: (...args) => { const line = '[warn] ' + args.map(formatArg).join(' '); stderr.push(line); self.postMessage({ type: 'stream', stream: 'stderr', text: line + '\n' }); },
    error: (...args) => { const line = args.map(formatArg).join(' '); stderr.push(line); self.postMessage({ type: 'stream', stream: 'stderr', text: line + '\n' }); },
    table: (d) => customConsole.log(d),
    clear: () => {},
  };

  const readLine = () => (stdinIdx < stdinLines.length ? stdinLines[stdinIdx++] : '');
  const promptShim = (msg) => { if (msg) customConsole.log(String(msg)); return readLine(); };
  const requireShim = (mod) => {
    if (mod === 'fs') return { readFileSync: (fd) => (fd === 0 || fd === '/dev/stdin' ? String(stdin || '') : '') };
    throw new Error(`Browser JS Worker does not support require('${mod}'). Switch Engine to Cloud Sandbox for Node modules.`);
  };

  try {
    const AsyncFn = Object.getPrototypeOf(async function () {}).constructor;
    const fn = new AsyncFn('console', 'prompt', 'readLine', 'require', 'alert', 'setTimeout', 'clearTimeout', code);
    await fn(customConsole, promptShim, readLine, requireShim, (x) => customConsole.log(x), trackedSetTimeout, trackedClearTimeout);
  } catch (err) {
    ok = false; exitCode = 1;
    const msg = err?.stack || err?.message || String(err);
    stderr.push(msg);
    self.postMessage({ type: 'stream', stream: 'stderr', text: msg + '\n' });
  } finally {
    topLevelDone = true;
    maybeFinish();
  }
};
