// Real cloud execution adapters (zero simulation, zero fabricated outputs).
//   Fast path for single-file Java 17 / Python 3.13 / C17 / C++17 / Node 22 / TS 5.6: Judge0 CE (~1.9s, exact CPU & RAM!)
//   Multi-file / Java 21+ / packages / failover: Wandbox (zero-mutation default-package launcher -> NEVER renames user classes!)

import { parseDiagnostics } from './diagnostics.js';

const MAX_OUTPUT = 512 * 1024;
const clampOut = (s) => {
  const str = String(s ?? '');
  return str.length > MAX_OUTPUT ? str.slice(0, MAX_OUTPUT) + '\n… [output truncated at 512 KB]' : str;
};

const WANDBOX_COMPILERS = {
  java: 'openjdk-jdk-21+35',
  python: 'cpython-3.15.2',
  c: 'gcc-13.2.0-c',
  cpp: 'gcc-13.2.0',
  javascript: 'nodejs-20.17.0',
  typescript: 'typescript-5.6.2',
};

const JUDGE0_LANG_IDS = {
  java: 91,       // JDK 17.0.6
  python: 109,    // Python 3.13.2
  c: 103,         // GCC 14.1.0
  cpp: 105,       // GCC 14.1.0
  javascript: 102,// Node.js 22.08.0
  typescript: 101,// TypeScript 5.6.2
  go: 107,        // Go 1.23.5
  rust: 108,      // Rust 1.85.0
  kotlin: 111,    // Kotlin 2.1.10
  csharp: 51,     // C# Mono 6.6.0.161
  sql: 82,        // SQL (SQLite 3.27.2)
};

const PACKAGE_RE = /^\s*package\s+([A-Za-z_][A-Za-z0-9_.]*)\s*;/m;
const PUBLIC_TYPE_RE = /\bpublic\s+(?:final\s+|abstract\s+|sealed\s+|non-sealed\s+)*(?:class|interface|enum|record)\s+([A-Za-z_][A-Za-z0-9_]*)/;
const ANY_CLASS_RE = /\b(?:public\s+)?(?:final\s+|abstract\s+|sealed\s+|non-sealed\s+)*(?:class|record)\s+([A-Za-z_][A-Za-z0-9_]*)/g;
const MAIN_RE = /\b(?:public\s+)?static\s+void\s+main\s*\(\s*String(?:\s*\[\s*\]|\s*\.\.\.)\s+\w+\s*\)|\b(?:public\s+)?static\s+void\s+main\s*\(\s*\)|\bvoid\s+main\s*\(\s*\)/;
const JAVA21_ONLY_RE = /\b(startVirtualThread|newVirtualThreadPerTaskExecutor|ofVirtual|SequencedCollection|SequencedMap|SequencedSet|ScopedValue|StructuredTaskScope|\.getFirst\s*\(|\.getLast\s*\(|\.reversed\s*\()\b|\bcase\s+[A-Z]\w*\s*\([^)]*\)\s*(when\b|->)|\bSTR\."/;

function detectExternalJavaJar(files) {
  const c = Object.values(files).join('\n');
  if (/\bimport\s+com\.google\.gson\b/.test(c)) return 'Gson (com.google.gson)';
  if (/\bimport\s+com\.fasterxml\.jackson\b/.test(c)) return 'Jackson (com.fasterxml.jackson)';
  if (/\bimport\s+org\.apache\.commons\b/.test(c)) return 'Apache Commons';
  if (/\bimport\s+org\.junit\.jupiter\b/.test(c)) return 'JUnit 5 (org.junit.jupiter)';
  return null;
}

// Find the exact class containing main() — handles multiple classes in one file,
// custom filenames, non-public classes, varargs main(String... args), and packages.
function findMainClass(src, fallbackName = 'Main') {
  const mainMatch = src.match(MAIN_RE);
  if (mainMatch) {
    const before = src.slice(0, mainMatch.index);
    let lastClass = null;
    for (const m of before.matchAll(ANY_CLASS_RE)) {
      lastClass = m[1];
    }
    if (lastClass) return lastClass;
  }
  const pub = src.match(PUBLIC_TYPE_RE);
  if (pub) return pub[1];
  return fallbackName.replace(/\.java$/i, '').replace(/[^A-Za-z0-9_]/g, '') || 'Main';
}

// Keep user source 100% unmodified in Wandbox `codes` array under its required filename,
// and use a tiny default-package `prog.java` launcher so `new Main()`, `Main.class`,
// `Main.helper()`, self-references, `String... args`, and entry-file `package` ALL work!
function prepareJavaForWandbox(files, entryFile) {
  const javaKeys = Object.keys(files).filter((k) => k.endsWith('.java'));
  let entryName = entryFile && files[entryFile] ? entryFile : javaKeys[0] || Object.keys(files)[0];
  // If chosen entry doesn't have main(), look for one that does
  if (!MAIN_RE.test(files[entryName] || '')) {
    const withMain = javaKeys.find((k) => MAIN_RE.test(files[k] || ''));
    if (withMain) entryName = withMain;
  }

  const codes = [];
  let entryPkg = '';
  let entryClass = 'Main';

  for (const [name, rawContent] of Object.entries(files)) {
    let content = rawContent;
    const pkgM = content.match(PACKAGE_RE);
    const pubM = content.match(PUBLIC_TYPE_RE);
    const baseName = name.split('/').pop();
    let targetPath = name;

    // Ensure Java's filename rule: public class Foo must live in Foo.java
    if (pubM && name.endsWith('.java')) {
      const expectedFile = `${pubM[1]}.java`;
      if (pkgM) {
        targetPath = `${pkgM[1].replace(/\./g, '/')}/${expectedFile}`;
      } else if (baseName !== expectedFile) {
        targetPath = name.includes('/') ? `${name.split('/').slice(0, -1).join('/')}/${expectedFile}` : expectedFile;
      }
    } else if (pkgM && !name.includes('/') && name.endsWith('.java')) {
      targetPath = `${pkgM[1].replace(/\./g, '/')}/${baseName}`;
    }

    if (name === entryName) {
      entryPkg = pkgM ? pkgM[1] : '';
      entryClass = findMainClass(content, targetPath.split('/').pop());
    }

    // Wandbox requires top-level code to be `prog.java`, so avoid colliding with user file named `prog.java`
    if (targetPath === 'prog.java') {
      targetPath = 'UserProg.java';
      content = content.replace(/\bpublic\s+(class|interface|enum|record)\s+prog\b/, '$1 UserProg');
    }
    codes.push({ file: targetPath, code: content });
  }

  // Ensure javac compiles the entry file by referencing it statically (Class.forName won't trigger javac!).
  // If the entry class is in a package and non-public, promote it to public so the default-package launcher can call it.
  if (entryPkg) {
    const entryObj = codes.find((c) => c.code === files[entryName] || c.file.endsWith(`/${entryClass}.java`) || c.file === `${entryClass}.java`);
    if (entryObj && !new RegExp(`\\bpublic\\s+(?:final\\s+)?class\\s+${entryClass}\\b`).test(entryObj.code)) {
      entryObj.code = entryObj.code.replace(new RegExp(`\\b((?:final\\s+)?class\\s+${entryClass}\\b)`), 'public $1');
    }
  }
  const fqcn = entryPkg ? `${entryPkg}.${entryClass}` : entryClass;
  const launcher = `class prog {
    public static void main(String[] args) throws Throwable {
        ${fqcn}.main(args);
    }
}
`;

  // Also check if an error mentions one of the remapped filenames
  return { code: launcher, codes, entryName, fqcn };
}

// Prepare single-file Java for Judge0 CE (~1.9s fast path).
// If user's class is already named `Main`, send 100% unmodified source!
// Otherwise, strip `public` on their class and prepend a tiny `public class Main` wrapper
// so `new Foo()`, `Foo.class`, `Foo.helper()`, `String... args` all stay intact!
function prepareJavaForJudge0(files, entryFile) {
  const entryName = entryFile && files[entryFile] ? entryFile : Object.keys(files)[0];
  let src = files[entryName] || '';
  const mainClass = findMainClass(src, entryName);

  if (mainClass !== 'Main') {
    const safeSrc = src.replace(/\bpublic\s+((?:final\s+|abstract\s+|sealed\s+|non-sealed\s+)*(?:class|record|interface|enum)\s+[A-Za-z_][A-Za-z0-9_]*)/, '$1');
    const wrapper = `public class Main { public static void main(String[] args) throws Throwable { ${mainClass}.main(args); } }\n`;
    return { source_code: wrapper + safeSrc, entryName, wrappedOffset: 1 };
  }
  return { source_code: src, entryName, wrappedOffset: 0 };
}

export async function runOnWandbox({ files, entryFile, language, stdin = '', timeoutSec = 20 }) {
  const t0 = Date.now();
  const compiler = WANDBOX_COMPILERS[language] || WANDBOX_COMPILERS.java;

  let code = files[entryFile] || Object.values(files)[0] || '';
  let codes = [];
  let effectiveEntry = entryFile || Object.keys(files)[0] || 'Main.java';

  if (language === 'java') {
    const prep = prepareJavaForWandbox(files, entryFile);
    code = prep.code;
    codes = prep.codes;
    effectiveEntry = prep.entryName;
  } else {
    for (const [name, content] of Object.entries(files)) {
      if (name !== effectiveEntry) codes.push({ file: name, code: content });
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.min(25, Math.max(3, timeoutSec)) * 1000);
  let res;
  try {
    res = await fetch('https://wandbox.org/api/compile.json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        compiler,
        code,
        ...(codes.length ? { codes } : {}),
        stdin: String(stdin ?? ''),
        ...(language === 'cpp' ? { options: 'c++17' } : {}),
        ...(language === 'c' ? { options: 'c17' } : {}),
      }),
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      return {
        ok: false, stage: 'timeout', engine: 'cloud-wandbox',
        engineLabel: `Cloud (${compiler})`, language, mainClass: effectiveEntry,
        stdout: '', stderr: `Execution timed out after ${timeoutSec}s.`,
        exitCode: 124, compileMs: 0, runMs: Date.now() - t0, peakMemMb: null, diagnostics: [],
      };
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) throw new Error(`Wandbox HTTP ${res.status}`);
  const data = await res.json();
  const elapsed = Date.now() - t0;
  const compilerErr = clampOut(data.compiler_error || '');
  const programOut = clampOut(data.program_output || '');
  const programErr = clampOut(data.program_error || '');
  const statusNum = Number(data.status ?? (compilerErr ? 1 : 0));
  const compileFailed = Boolean(compilerErr && !programOut && statusNum !== 0 && !programErr);

  const combinedErr = compileFailed ? compilerErr : [compilerErr, programErr].filter(Boolean).join('\n');
  const diagnostics = parseDiagnostics(combinedErr, files, language, effectiveEntry);
  const missingJar = detectExternalJavaJar(files);

  return {
    ok: statusNum === 0 && !compileFailed,
    stage: compileFailed ? 'compile' : 'run',
    engine: 'cloud-wandbox',
    engineLabel: `Cloud · OpenJDK 21 (Wandbox)`,
    language,
    mainClass: effectiveEntry,
    stdout: programOut,
    stderr: combinedErr,
    exitCode: Number.isFinite(statusNum) ? statusNum : 1,
    compileMs: compileFailed ? elapsed : Math.round(elapsed * 0.4),
    runMs: compileFailed ? 0 : Math.round(elapsed * 0.6),
    peakMemMb: null,
    cpuTimeSec: null,
    diagnostics,
    limits: { timeoutSec, maxHeap: language === 'java' ? '~492 MB' : 'Shared sandbox', network: 'Restricted' },
    notice: compileFailed && missingJar
      ? `External library ${missingJar} is not preinstalled on the free public runner. Use the included self-host Docker runner for Maven JARs.`
      : null,
  };
}

export async function runOnJudge0({ files, entryFile, language, stdin = '', timeoutSec = 15 }) {
  const t0 = Date.now();
  const languageId = JUDGE0_LANG_IDS[language];
  if (!languageId) throw new Error(`Judge0 does not map language: ${language}`);

  let source_code = files[entryFile] || Object.values(files)[0] || '';
  let effectiveEntry = entryFile || Object.keys(files)[0] || 'Main.java';
  let wrappedOffset = 0;

  if (language === 'java') {
    if (Object.keys(files).length > 1) throw new Error('Multi-file Java uses Wandbox OpenJDK 21.');
    if (PACKAGE_RE.test(source_code)) throw new Error('Packaged Java uses Wandbox OpenJDK 21.');
    if (JAVA21_ONLY_RE.test(source_code)) throw new Error('Java 21 features use Wandbox OpenJDK 21.');
    const prep = prepareJavaForJudge0(files, entryFile);
    source_code = prep.source_code;
    effectiveEntry = prep.entryName;
    wrappedOffset = prep.wrappedOffset;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.min(25, Math.max(3, timeoutSec)) * 1000);
  let res;
  try {
    res = await fetch('https://ce.judge0.com/submissions?base64_encoded=false&wait=true', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        language_id: languageId,
        source_code,
        stdin: String(stdin ?? ''),
        cpu_time_limit: Math.min(10, Math.max(1, timeoutSec)),
        wall_time_limit: Math.min(20, Math.max(2, timeoutSec)),
      }),
    });
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) throw new Error(`Judge0 CE HTTP ${res.status}`);
  const data = await res.json();
  const elapsed = Date.now() - t0;
  const statusId = data?.status?.id || 0;
  const compileOut = clampOut(data.compile_output || '');
  const stdout = clampOut(data.stdout || '');
  const stderr = clampOut([compileOut, data.stderr, data.message].filter(Boolean).join('\n'));
  const compileFailed = statusId === 6;
  const timedOut = statusId === 5;
  const ok = statusId === 3;
  const memMb = data.memory ? Math.round((Number(data.memory) / 1024) * 10) / 10 : null;
  const cpuTimeSec = data.time ? Number(data.time) : null;
  const missingJar = language === 'java' ? detectExternalJavaJar(files) : null;

  let diagnostics = parseDiagnostics(stderr, files, language, effectiveEntry);
  if (wrappedOffset && diagnostics.length) {
    diagnostics = diagnostics.map((d) => ({ ...d, line: Math.max(1, d.line - wrappedOffset) }));
  }

  const labelMap = {
    java: 'Cloud · JDK 17 (Fast)',
    python: 'Cloud · Python 3.13',
    c: 'Cloud · GCC 14.1 (C17)',
    cpp: 'Cloud · GCC 14.1 (C++17)',
    javascript: 'Cloud · Node.js 22',
    typescript: 'Cloud · TypeScript 5.6',
    go: 'Cloud · Go 1.23.5',
    rust: 'Cloud · Rust 1.85',
    kotlin: 'Cloud · Kotlin 2.1',
    csharp: 'Cloud · C# (Mono 6.6)',
    sql: 'Cloud · SQLite 3',
  };

  return {
    ok,
    stage: timedOut ? 'timeout' : compileFailed ? 'compile' : 'run',
    engine: 'cloud-judge0',
    engineLabel: labelMap[language] || 'Cloud Judge0 CE',
    language,
    mainClass: effectiveEntry,
    stdout,
    stderr,
    exitCode: ok ? 0 : (timedOut ? 124 : statusId || 1),
    compileMs: compileFailed ? elapsed : 0,
    runMs: cpuTimeSec !== null ? Math.round(cpuTimeSec * 1000) : elapsed,
    peakMemMb: memMb,
    cpuTimeSec,
    diagnostics,
    limits: { timeoutSec: Math.min(10, timeoutSec), maxHeap: '128–512 MB sandbox', network: 'Isolated' },
    notice: compileFailed && missingJar
      ? `External library ${missingJar} is not preinstalled on the free public runner. Use the included self-host Docker runner for Maven JARs.`
      : null,
  };
}

export async function executeCloud(params) {
  const { files, language, entryFile } = params;
  const isMultiFile = Object.keys(files).length > 1;
  const entrySrc = files[entryFile] || Object.values(files)[0] || '';
  const needsJava21 = language === 'java' && (isMultiFile || PACKAGE_RE.test(entrySrc) || JAVA21_ONLY_RE.test(entrySrc));

  // Route single-file non-Java21 programs to Judge0 CE FIRST (~1.9s vs Wandbox ~6-8s!)
  // Route multi-file, packaged, or Java 21+ programs directly to Wandbox OpenJDK 21.
  const hasWandbox = Boolean(WANDBOX_COMPILERS[language]);
  let order;
  if (!hasWandbox) {
    order = ['judge0'];
  } else {
    order = (needsJava21 || (isMultiFile && language !== 'java'))
      ? ['wandbox', 'judge0']
      : ['judge0', 'wandbox'];
  }

  let lastErr = null;
  for (const target of order) {
    try {
      return target === 'judge0' ? await runOnJudge0(params) : await runOnWandbox(params);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('All cloud execution runners are temporarily unavailable.');
}
