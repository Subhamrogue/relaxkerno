// End-to-end test suite for JavaForge Online live deployment (or local server).
// Usage: node tests/run_tests.mjs https://javaforge-online.vercel.app

const BASE = (process.argv[2] || 'https://javaforge-online.vercel.app').replace(/\/+$/, '');
let passed = 0;
let failed = 0;

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function test(name, fn) {
  const t0 = Date.now();
  try {
    await fn();
    passed++;
    console.log(`[PASS] ${name} (${Date.now() - t0}ms)`);
  } catch (err) {
    failed++;
    console.error(`[FAIL] ${name}: ${err.message}`);
  }
}

async function post(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
}

await test('GET /api/health', async () => {
  const res = await fetch(`${BASE}/api/health`);
  assert(res.status === 200, `status ${res.status}`);
  const d = await res.json();
  assert(d.ok && d.mode === 'hybrid', 'unexpected health payload');
});

await test('Static frontend serves JavaForge Online HTML + Workers', async () => {
  for (const p of ['/', '/styles.css', '/app.js', '/workers/js-worker.js', '/workers/ts-worker.js', '/workers/py-worker.js']) {
    const res = await fetch(`${BASE}${p}`);
    assert(res.status === 200, `${p} -> ${res.status}`);
  }
  const html = await (await fetch(`${BASE}/`)).text();
  assert(html.includes('JavaForge') && !html.includes('127.0.0.1:8000') && !html.includes('ngrok'), 'HTML contains legacy config');
});

await test('Java 21 Hello World + stdin', async () => {
  const { status, data } = await post('/api/execute', {
    language: 'java',
    entryFile: 'Main.java',
    stdin: 'Subham',
    files: {
      'Main.java': `import java.util.Scanner; public class Main { public static void main(String[] args) { Scanner sc = new Scanner(System.in); System.out.println("JAVA_OK " + sc.nextLine() + " " + System.getProperty("java.version")); } }`,
    },
  });
  assert(status === 200 && data.ok, `failed: ${JSON.stringify(data)}`);
  assert(data.stdout.includes('JAVA_OK Subham'), `stdout=${data.stdout}`);
});

await test('Java 21 Multi-file + Package + Virtual Thread + Reflection + File I/O', async () => {
  const { status, data } = await post('/api/execute', {
    language: 'java',
    entryFile: 'Main.java',
    files: {
      'Main.java': `import com.jf.Greeter; import java.nio.file.*; import java.lang.reflect.*; public class Main { public static void main(String[] args) throws Exception { System.out.println(Greeter.hi("Pkg")); var vt = Thread.startVirtualThread(() -> System.out.println("VT_OK")); vt.join(); Path p = Path.of("t.txt"); Files.writeString(p, "IO_OK"); System.out.println(Files.readString(p)); Method m = Greeter.class.getMethod("hi", String.class); System.out.println("REF_" + m.invoke(null, "OK")); } }`,
      'com/jf/Greeter.java': `package com.jf; public class Greeter { public static String hi(String s) { return "HI_" + s; } }`,
    },
  });
  assert(status === 200 && data.ok, `failed: ${JSON.stringify(data)}`);
  assert(data.stdout.includes('HI_Pkg') && data.stdout.includes('VT_OK') && data.stdout.includes('IO_OK') && data.stdout.includes('REF_HI_OK'), `stdout=${data.stdout}`);
});

await test('Java memory allocation test (16 MB)', async () => {
  const { data } = await post('/api/execute', {
    language: 'java',
    entryFile: 'Main.java',
    files: {
      'Main.java': `public class Main { public static void main(String[] args) { byte[] b = new byte[16*1024*1024]; b[0]=7; System.out.println("MEM_OK " + (Runtime.getRuntime().maxMemory()/1048576)); } }`,
    },
  });
  assert(data.ok && data.stdout.includes('MEM_OK'), JSON.stringify(data));
});

await test('Java compile error diagnostics + line mapping', async () => {
  const { data } = await post('/api/execute', {
    language: 'java',
    entryFile: 'Main.java',
    files: { 'Main.java': `public class Main {\n  public static void main(String[] args) {\n    System.out.println("missing semi")\n  }\n}` },
  });
  assert(!data.ok && data.stage === 'compile', `expected compile error: ${JSON.stringify(data)}`);
  assert(data.diagnostics.length > 0 && data.diagnostics[0].file === 'Main.java', `bad diags: ${JSON.stringify(data.diagnostics)}`);
});

await test('Java external JAR honest notice (Gson)', async () => {
  const { data } = await post('/api/execute', {
    language: 'java',
    entryFile: 'Main.java',
    files: { 'Main.java': `import com.google.gson.Gson; public class Main { public static void main(String[] args) { System.out.println(new Gson().toJson("hi")); } }` },
  });
  assert(!data.ok && data.notice && data.notice.includes('Gson'), `expected Gson notice: ${JSON.stringify(data)}`);
});

await test('Python 3 cloud execution', async () => {
  const { data } = await post('/api/execute', {
    language: 'python', entryFile: 'main.py', stdin: 'Subham',
    files: { 'main.py': `print("PY_OK", input().strip())` },
  });
  assert(data.ok && data.stdout.includes('PY_OK Subham'), JSON.stringify(data));
});

await test('C17 cloud execution', async () => {
  const { data } = await post('/api/execute', {
    language: 'c', entryFile: 'main.c',
    files: { 'main.c': `#include <stdio.h>\nint main(){ printf("C_OK\\n"); return 0; }` },
  });
  assert(data.ok && data.stdout.includes('C_OK'), JSON.stringify(data));
});

await test('C++17 cloud execution', async () => {
  const { data } = await post('/api/execute', {
    language: 'cpp', entryFile: 'main.cpp',
    files: { 'main.cpp': `#include <iostream>\n#include <vector>\nint main(){ std::vector<int> v={1,2,3}; std::cout << "CPP_OK " << v.size() << std::endl; }` },
  });
  assert(data.ok && data.stdout.includes('CPP_OK 3'), JSON.stringify(data));
});

await test('JavaScript cloud Node execution', async () => {
  const { data } = await post('/api/execute', {
    language: 'javascript', entryFile: 'main.js',
    files: { 'main.js': `console.log("JS_OK " + process.version);` },
  });
  assert(data.ok && data.stdout.includes('JS_OK'), JSON.stringify(data));
});

await test('TypeScript cloud execution', async () => {
  const { data } = await post('/api/execute', {
    language: 'typescript', entryFile: 'main.ts',
    files: { 'main.ts': `const add = (a: number, b: number): number => a + b; console.log("TS_OK", add(20, 22));` },
  });
  assert(data.ok && data.stdout.includes('TS_OK 42'), JSON.stringify(data));
});

await test('DSA Batch Test Cases (/api/run-cases)', async () => {
  const { data } = await post('/api/run-cases', {
    language: 'python', entryFile: 'main.py',
    files: { 'main.py': `n = int(input())\nprint(n*(n+1)//2)` },
    cases: [{ id: '1', stdin: '5', expected: '15' }, { id: '2', stdin: '10', expected: '55' }],
  });
  assert(data.ok && data.passedCount === 2, JSON.stringify(data));
});

await test('Format & Explain APIs', async () => {
  const f = await post('/api/format', { language: 'java', code: 'public class Main{\npublic static void main(String[] a){\nSystem.out.println(1);\n}\n}' });
  assert(f.data.ok && f.data.formatted.includes('    public static void main'), JSON.stringify(f.data));
  const e = await post('/api/explain', { language: 'java', file: 'Main.java', line: 3, message: "';' expected", code: 'class Main {\nvoid x() {\nint a = 5\n}\n}' });
  assert(e.data.patch && e.data.patch.replacement.includes('5;'), JSON.stringify(e.data));
});

await test('Security: reject path traversal', async () => {
  const { status } = await post('/api/execute', {
    language: 'java', entryFile: '../etc/passwd',
    files: { '../etc/passwd': 'hack' },
  });
  assert(status === 400, `expected 400, got ${status}`);
});

await test('Concurrent multi-user execution (3 simultaneous)', async () => {
  const results = await Promise.all([
    post('/api/execute', { language: 'python', entryFile: 'main.py', files: { 'main.py': 'print("C1")' } }),
    post('/api/execute', { language: 'c', entryFile: 'main.c', files: { 'main.c': '#include <stdio.h>\nint main(){printf("C2\\n");return 0;}' } }),
    post('/api/execute', { language: 'javascript', entryFile: 'main.js', files: { 'main.js': 'console.log("C3");' } }),
  ]);
  assert(results.every((r) => r.status === 200 && r.data.ok), JSON.stringify(results));
});

console.log(`\nDone: ${passed} passed, ${failed} failed against ${BASE}`);
process.exit(failed > 0 ? 1 : 0);
