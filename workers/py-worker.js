// Browser Python 3 WASM Worker powered by Pyodide v0.27.4.
// Executes CPython locally in the user's browser off the main thread.

let pyodide = null;

async function ensurePyodide() {
  if (pyodide) return pyodide;
  self.postMessage({ type: 'status', text: 'Loading Python WASM (Pyodide v0.27.4, cached after 1st run)…' });
  importScripts('https://cdn.jsdelivr.net/pyodide/v0.27.4/full/pyodide.js');
  pyodide = await self.loadPyodide({
    indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.4/full/',
  });
  return pyodide;
}

self.onmessage = async (ev) => {
  const { files = {}, entryFile = 'main.py', stdin = '' } = ev.data || {};
  const t0 = performance.now();
  const stdout = [];
  const stderr = [];

  try {
    const py = await ensurePyodide();
    const stdinLines = String(stdin || '').split(/\r?\n/);
    let stdinIdx = 0;

    py.setStdout({
      batched: (line) => {
        stdout.push(line);
        self.postMessage({ type: 'stream', stream: 'stdout', text: line + '\n' });
      },
    });
    py.setStderr({
      batched: (line) => {
        stderr.push(line);
        self.postMessage({ type: 'stream', stream: 'stderr', text: line + '\n' });
      },
    });
    py.setStdin({
      stdin: () => (stdinIdx < stdinLines.length ? stdinLines[stdinIdx++] : null),
    });

    // Mount all open project files inside Pyodide virtual filesystem
    for (const [name, content] of Object.entries(files)) {
      if (name.includes('/')) {
        const dir = name.split('/').slice(0, -1).join('/');
        py.FS.mkdirTree(dir);
      }
      py.FS.writeFile(name, String(content ?? ''), { encoding: 'utf8' });
    }

    const runStart = performance.now();
    let ok = true;
    let exitCode = 0;
    try {
      await py.runPythonAsync(files[entryFile] || '');
    } catch (err) {
      ok = false;
      exitCode = 1;
      const msg = String(err && err.message ? err.message : err);
      stderr.push(msg);
      self.postMessage({ type: 'stream', stream: 'stderr', text: msg + '\n' });
    }

    const runMs = Math.max(1, Math.round(performance.now() - runStart));
    const compileMs = Math.max(0, Math.round(runStart - t0));
    self.postMessage({
      type: 'done',
      result: {
        ok,
        stage: 'run',
        engine: 'browser-pyodide',
        engineLabel: 'Browser WASM · Pyodide 0.27',
        language: 'python',
        mainClass: entryFile,
        stdout: stdout.join('\n') + (stdout.length ? '\n' : ''),
        stderr: stderr.join('\n') + (stderr.length ? '\n' : ''),
        exitCode,
        compileMs,
        runMs,
        peakMemMb: null,
        diagnostics: [],
        limits: { timeoutSec: 20, maxHeap: 'Browser WASM memory', network: 'Browser sandbox' },
      },
    });
  } catch (err) {
    self.postMessage({
      type: 'done',
      result: {
        ok: false,
        stage: 'network',
        engine: 'browser-pyodide',
        engineLabel: 'Browser WASM · Pyodide 0.27',
        language: 'python',
        mainClass: entryFile,
        stdout: '',
        stderr: err.message || String(err),
        exitCode: -1,
        compileMs: 0,
        runMs: 0,
        diagnostics: [],
      },
    });
  }
};
