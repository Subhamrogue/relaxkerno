(() => {
  'use strict';

  // ===== LANGUAGE METADATA & TEMPLATES =====
  const LANG_META = {
    java: { label: 'Java 21', ext: '.java', badge: 'J', badgeCls: '', monaco: 'java', entry: 'Main.java' },
    python: { label: 'Python 3', ext: '.py', badge: 'Py', badgeCls: 'py', monaco: 'python', entry: 'main.py' },
    cpp: { label: 'C++17', ext: '.cpp', badge: 'C+', badgeCls: 'c', monaco: 'cpp', entry: 'main.cpp' },
    c: { label: 'C17', ext: '.c', badge: 'C', badgeCls: 'c', monaco: 'c', entry: 'main.c' },
    javascript: { label: 'JavaScript', ext: '.js', badge: 'JS', badgeCls: 'js', monaco: 'javascript', entry: 'main.js' },
    typescript: { label: 'TypeScript', ext: '.ts', badge: 'TS', badgeCls: 'ts', monaco: 'typescript', entry: 'main.ts' },
    go: { label: 'Go 1.23', ext: '.go', badge: 'Go', badgeCls: 'go', monaco: 'go', entry: 'main.go' },
    rust: { label: 'Rust 1.85', ext: '.rs', badge: 'Rs', badgeCls: 'rs', monaco: 'rust', entry: 'main.rs' },
    kotlin: { label: 'Kotlin 2.1', ext: '.kt', badge: 'Kt', badgeCls: 'kt', monaco: 'kotlin', entry: 'Main.kt' },
    csharp: { label: 'C# (Mono)', ext: '.cs', badge: 'C#', badgeCls: 'cs', monaco: 'csharp', entry: 'Main.cs' },
    sql: { label: 'SQL (SQLite)', ext: '.sql', badge: 'DB', badgeCls: 'sql', monaco: 'sql', entry: 'query.sql' },
    web: { label: 'HTML/CSS/JS', ext: '.html', badge: 'UI', badgeCls: 'web', monaco: 'html', entry: 'index.html' },
  };

  const TEMPLATES = {
    java: {
      'Hello World': {
        entry: 'Main.java',
        stdin: 'Subham',
        files: {
          'Main.java': `import java.util.Arrays;
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String name = sc.hasNextLine() ? sc.nextLine().trim() : "World";
        if (name.isEmpty()) name = "World";

        int[] nums = {42, 7, 19, 3, 88, 15};
        Arrays.sort(nums);
        int sum = Arrays.stream(nums).sum();

        System.out.println("Hello, " + name + " from RelaxKerno!");
        System.out.println("Java Version: " + System.getProperty("java.version"));
        System.out.println("Sorted: " + Arrays.toString(nums));
        System.out.println("Sum:    " + sum);
    }
}
`,
        },
      },
      'Packages & OOP': {
        entry: 'Main.java',
        stdin: '',
        files: {
          'Main.java': `import com.relaxkerno.Greeter;
import com.relaxkerno.Student;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        var students = List.of(
            new Student("Aarav", 95),
            new Student("Diya", 98),
            new Student("Rohan", 84)
        );
        System.out.println(Greeter.banner("RelaxKerno OOP"));
        students.forEach(s -> System.out.println("  " + s));
    }
}
`,
          'com/relaxkerno/Greeter.java': `package com.relaxkerno;

public class Greeter {
    public static String banner(String title) {
        return "=== " + title + " ===";
    }
}
`,
          'com/relaxkerno/Student.java': `package com.relaxkerno;

public record Student(String name, int score) {
    public String grade() {
        return score >= 90 ? "A+" : (score >= 80 ? "A" : "B");
    }
    @Override
    public String toString() {
        return name + " -> " + score + "% (" + grade() + ")";
    }
}
`,
        },
      },
      'Virtual Threads': {
        entry: 'Main.java',
        stdin: '',
        files: {
          'Main.java': `import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    public static void main(String[] args) throws Exception {
        AtomicInteger count = new AtomicInteger();
        try (var exec = Executors.newVirtualThreadPerTaskExecutor()) {
            for (int i = 0; i < 100; i++) {
                exec.submit(count::incrementAndGet);
            }
        }
        System.out.println("Completed " + count.get() + " virtual threads on Java " + System.getProperty("java.version"));
    }
}
`,
        },
      },
      'File I/O + Reflect': {
        entry: 'Main.java',
        stdin: '',
        files: {
          'Main.java': `import java.lang.reflect.Method;
import java.nio.file.Files;
import java.nio.file.Path;

public class Main {
    public static String secretMessage(String who) {
        return "Reflected hello, " + who + "!";
    }

    public static void main(String[] args) throws Exception {
        Path p = Path.of("note.txt");
        Files.writeString(p, "Sandbox file write/read works!");
        System.out.println("File: " + Files.readString(p));

        Method m = Main.class.getMethod("secretMessage", String.class);
        System.out.println("Reflect: " + m.invoke(null, "Developer"));
    }
}
`,
        },
      },
      'DSA Sum': {
        entry: 'Main.java',
        stdin: '10',
        files: {
          'Main.java': `import java.util.Scanner;

// Open the "Tests" tab to run multiple input/expected pairs!
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        long n = sc.hasNextLong() ? sc.nextLong() : 0;
        System.out.println(n * (n + 1) / 2);
    }
}
`,
        },
      },
      'Unit Tests': {
        entry: 'Main.java',
        stdin: '',
        files: {
          'MathUtils.java': `public class MathUtils {
    public static int add(int a, int b) { return a + b; }
    public static boolean isPrime(int n) {
        if (n < 2) return false;
        for (int i = 2; i * i <= n; i++) if (n % i == 0) return false;
        return true;
    }
}
`,
          'Main.java': `// Pure-Java test runner — executes real assertions on OpenJDK 21
public class Main {
    static int passed = 0, failed = 0;
    static void check(String name, boolean ok) {
        if (ok) { passed++; System.out.println("[PASS] " + name); }
        else { failed++; System.out.println("[FAIL] " + name); }
    }
    public static void main(String[] args) {
        check("add(3, 4) == 7", MathUtils.add(3, 4) == 7);
        check("isPrime(17)", MathUtils.isPrime(17));
        check("!isPrime(15)", !MathUtils.isPrime(15));
        System.out.printf("Summary: %d passed, %d failed%n", passed, failed);
        if (failed > 0) System.exit(1);
    }
}
`,
        },
      },
      'Memory Check': {
        entry: 'Main.java',
        stdin: '',
        files: {
          'Main.java': `import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        Runtime rt = Runtime.getRuntime();
        System.out.printf("Max JVM Heap: %d MB%n", rt.maxMemory() / (1024 * 1024));
        List<byte[]> blocks = new ArrayList<>();
        for (int i = 1; i <= 4; i++) {
            blocks.add(new byte[8 * 1024 * 1024]);
            long used = (rt.totalMemory() - rt.freeMemory()) / (1024 * 1024);
            System.out.printf("Allocated %d MB | Used: %d MB%n", i * 8, used);
        }
        blocks.clear();
        System.out.println("Memory test complete.");
    }
}
`,
        },
      },
    },
    python: {
      'Hello Python': {
        entry: 'main.py',
        stdin: 'Subham',
        files: {
          'main.py': `import sys

try:
    name = input().strip() or "World"
except EOFError:
    name = "World"

nums = sorted([42, 7, 19, 3, 88, 15])
print(f"Hello, {name} from Python {sys.version.split()[0]}!")
print("Sorted:", nums, "Sum:", sum(nums))
`,
        },
      },
      'DSA Sum': {
        entry: 'main.py',
        stdin: '10',
        files: { 'main.py': `n = int(input().strip())\nprint(n * (n + 1) // 2)\n` },
      },
    },
    cpp: {
      'Hello C++17': {
        entry: 'main.cpp',
        stdin: 'Subham',
        files: {
          'main.cpp': `#include <iostream>
#include <vector>
#include <algorithm>
#include <numeric>
using namespace std;

int main() {
    string name;
    getline(cin, name);
    if (name.empty()) name = "World";
    vector<int> nums = {42, 7, 19, 3, 88, 15};
    sort(nums.begin(), nums.end());
    cout << "Hello, " << name << " from C++17!\\nSorted: ";
    for (int x : nums) cout << x << " ";
    cout << "\\nSum: " << accumulate(nums.begin(), nums.end(), 0) << "\\n";
    return 0;
}
`,
        },
      },
    },
    c: {
      'Hello C17': {
        entry: 'main.c',
        stdin: 'Subham',
        files: {
          'main.c': `#include <stdio.h>

int main(void) {
    char name[64] = "World";
    if (scanf("%63s", name) != 1) {
        snprintf(name, sizeof(name), "World");
    }
    printf("Hello, %s from C17!\\n", name);
    return 0;
}
`,
        },
      },
    },
    javascript: {
      'Hello JS': {
        entry: 'main.js',
        stdin: 'Subham',
        files: {
          'main.js': `const name = (typeof readLine === 'function' ? readLine().trim() : '') || 'World';
const nums = [42, 7, 19, 3, 88, 15].sort((a, b) => a - b);
console.log(\`Hello, \${name} from JavaScript!\`);
console.log('Sorted:', nums);
console.log('Sum:', nums.reduce((a, b) => a + b, 0));
`,
        },
      },
      'Async/Await': {
        entry: 'main.js',
        stdin: '',
        files: {
          'main.js': `const wait = (ms) => new Promise((r) => setTimeout(r, ms));
console.log('Starting async task...');
await wait(120);
console.log('Done after 120ms inside isolated Web Worker!');
`,
        },
      },
    },
    typescript: {
      'Hello TS': {
        entry: 'main.ts',
        stdin: 'Subham',
        files: {
          'main.ts': `interface Student {
  name: string;
  score: number;
}

const greet = (s: Student): string => \`\${s.name}: \${s.score}% (\${s.score >= 90 ? 'A+' : 'A'})\`;
const team: Student[] = [
  { name: 'Aarav', score: 95 },
  { name: 'Diya', score: 98 },
];

console.log('Hello from TypeScript!');
team.forEach((s) => console.log(greet(s)));
`,
        },
      },
    },
    go: {
      'Hello Go': {
        entry: 'main.go',
        stdin: 'Subham',
        files: {
          'main.go': `package main

import (
    "bufio"
    "fmt"
    "os"
    "sort"
    "strings"
)

func main() {
    reader := bufio.NewReader(os.Stdin)
    name, _ := reader.ReadString('\\n')
    name = strings.TrimSpace(name)
    if name == "" {
        name = "World"
    }
    nums := []int{42, 7, 19, 3, 88, 15}
    sort.Ints(nums)
    fmt.Printf("Hello, %s from Go 1.23!\\n", name)
    fmt.Println("Sorted:", nums)
}
`,
        },
      },
    },
    rust: {
      'Hello Rust': {
        entry: 'main.rs',
        stdin: 'Subham',
        files: {
          'main.rs': `use std::io::{self, Read};

fn main() {
    let mut input = String::new();
    let _ = io::stdin().read_to_string(&mut input);
    let name = input.trim();
    let name = if name.is_empty() { "World" } else { name };

    let mut nums = vec![42, 7, 19, 3, 88, 15];
    nums.sort();
    let sum: i32 = nums.iter().sum();

    println!("Hello, {} from Rust 1.85!", name);
    println!("Sorted: {:?} | Sum: {}", nums, sum);
}
`,
        },
      },
    },
    kotlin: {
      'Hello Kotlin': {
        entry: 'Main.kt',
        stdin: 'Subham',
        files: {
          'Main.kt': `fun main() {
    val name = readlnOrNull()?.trim().takeUnless { it.isNullOrEmpty() } ?: "World"
    val nums = listOf(42, 7, 19, 3, 88, 15).sorted()
    println("Hello, $name from Kotlin 2.1!")
    println("Sorted: $nums | Sum: \${nums.sum()}")
}
`,
        },
      },
    },
    csharp: {
      'Hello C#': {
        entry: 'Main.cs',
        stdin: 'Subham',
        files: {
          'Main.cs': `using System;
using System.Linq;

public class Program {
    public static void Main() {
        var name = Console.ReadLine()?.Trim();
        if (string.IsNullOrEmpty(name)) name = "World";
        int[] nums = { 42, 7, 19, 3, 88, 15 };
        Array.Sort(nums);
        Console.WriteLine($"Hello, {name} from C#!");
        Console.WriteLine("Sorted: " + string.Join(", ", nums) + " | Sum: " + nums.Sum());
    }
}
`,
        },
      },
    },
    sql: {
      'Students Query': {
        entry: 'query.sql',
        stdin: '',
        files: {
          'query.sql': `CREATE TABLE students (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    score INTEGER NOT NULL
);

INSERT INTO students (name, score) VALUES
    ('Aarav', 95),
    ('Diya', 98),
    ('Rohan', 84),
    ('Meera', 91);

SELECT name, score,
       CASE WHEN score >= 90 THEN 'A+' ELSE 'A' END AS grade
FROM students
ORDER BY score DESC;
`,
        },
      },
    },
    web: {
      'Counter App': {
        entry: 'index.html',
        stdin: '',
        files: {
          'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>RelaxKerno Live Preview</title>
</head>
<body>
  <main class="card">
    <h1>Hello, RelaxKerno!</h1>
    <p>Edit HTML, CSS, or JS and hit <strong>Run</strong> to update instantly.</p>
    <div class="count" id="count">0</div>
    <div class="row">
      <button id="dec">− 1</button>
      <button id="reset">Reset</button>
      <button id="inc" class="primary">+ 1</button>
    </div>
  </main>
</body>
</html>
`,
          'styles.css': `body {
  margin: 0; min-height: 100vh; display: grid; place-items: center;
  font-family: system-ui, sans-serif;
  background: linear-gradient(135deg, #0f172a, #1e293b);
  color: #f8fafc;
}
.card {
  background: rgba(15, 23, 42, 0.85); padding: 28px 32px; border-radius: 16px;
  border: 1px solid rgba(148, 163, 184, 0.25); text-align: center;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
}
h1 { margin: 0 0 8px; color: #fb923c; }
p { margin: 0 0 18px; color: #cbd5e1; font-size: 14px; }
.count { font-size: 52px; font-weight: 800; margin: 8px 0 18px; color: #34d399; }
.row { display: flex; gap: 10px; justify-content: center; }
button {
  padding: 9px 18px; border-radius: 10px; border: 1px solid #334155;
  background: #1e293b; color: #fff; font-weight: 600; cursor: pointer;
}
button.primary { background: #10b981; color: #052e1e; border-color: #10b981; }
button:hover { filter: brightness(1.1); }
`,
          'script.js': `let n = 0;
const countEl = document.getElementById('count');
const render = () => { countEl.textContent = n; };
document.getElementById('inc').addEventListener('click', () => { n++; render(); });
document.getElementById('dec').addEventListener('click', () => { n--; render(); });
document.getElementById('reset').addEventListener('click', () => { n = 0; render(); });
`,
        },
      },
    },
  };

  // ===== INDEXEDDB STORAGE (Guest Mode + Multi-Project + Recovery) =====
  const DB_NAME = 'JavaForgeOnlineDB';
  const DB_VER = 1;
  const SETTINGS_KEY = 'jfo_settings_v1';

  function openIDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('IndexedDB unavailable'));
      const req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('projects')) db.createObjectStore('projects', { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbGetAllProjects() {
    try {
      const db = await openIDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction('projects', 'readonly');
        const req = tx.objectStore('projects').getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
    } catch {
      try { return JSON.parse(localStorage.getItem('jfo_projects_fallback') || '[]'); } catch { return []; }
    }
  }

  async function idbPutProject(proj) {
    try {
      const db = await openIDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction('projects', 'readwrite');
        tx.objectStore('projects').put(proj);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      try {
        const list = JSON.parse(localStorage.getItem('jfo_projects_fallback') || '[]').filter((p) => p.id !== proj.id);
        list.unshift(proj);
        localStorage.setItem('jfo_projects_fallback', JSON.stringify(list.slice(0, 12)));
      } catch {}
    }
  }

  async function idbDeleteProject(id) {
    try {
      const db = await openIDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction('projects', 'readwrite');
        tx.objectStore('projects').delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {}
  }

  function decodeShareHash() {
    try {
      const m = location.hash.match(/#share=([^&]+)/);
      if (!m) return null;
      const b64 = m[1].replace(/-/g, '+').replace(/_/g, '/');
      const bin = atob(b64);
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      const data = JSON.parse(new TextDecoder().decode(bytes));
      if (data && data.files && Object.keys(data.files).length) return data;
    } catch {}
    return null;
  }

  function encodeShareHash(payload) {
    const bytes = new TextEncoder().encode(JSON.stringify(payload));
    let bin = '';
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return '#share=' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function detectLanguageFromFile(name) {
    const lower = String(name || '').toLowerCase();
    if (lower.endsWith('.java')) return 'java';
    if (lower.endsWith('.py')) return 'python';
    if (lower.endsWith('.cpp') || lower.endsWith('.cc') || lower.endsWith('.hpp')) return 'cpp';
    if (lower.endsWith('.c') || lower.endsWith('.h')) return 'c';
    if (lower.endsWith('.ts') || lower.endsWith('.tsx')) return 'typescript';
    if (lower.endsWith('.js') || lower.endsWith('.mjs')) return 'javascript';
    if (lower.endsWith('.go')) return 'go';
    if (lower.endsWith('.rs')) return 'rust';
    if (lower.endsWith('.kt') || lower.endsWith('.kts')) return 'kotlin';
    if (lower.endsWith('.cs')) return 'csharp';
    if (lower.endsWith('.sql')) return 'sql';
    if (lower.endsWith('.html') || lower.endsWith('.htm')) return 'web';
    return null;
  }

  function badgeInfo(name) {
    const lower = String(name || '').toLowerCase();
    if (lower.endsWith('.css')) return { badge: 'CS', cls: 'web' };
    const lang = detectLanguageFromFile(name);
    if (!lang) return { badge: 'T', cls: '' };
    return { badge: LANG_META[lang].badge, cls: LANG_META[lang].badgeCls };
  }

  function monacoLang(name) {
    const lower = String(name || '').toLowerCase();
    if (lower.endsWith('.css')) return 'css';
    const lang = detectLanguageFromFile(name);
    return lang ? LANG_META[lang].monaco : 'plaintext';
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function loadSettings() {
    const base = {
      theme: 'dark',
      fontSize: 13.5,
      wordWrap: false,
      minimap: false,
      timeoutSec: 20,
      engineMode: 'auto',
      sidebarWidth: 230,
      consoleWidth: 460,
      panelHeight: 260,
      sidebarOpen: true,
      panelOpen: true,
      panelDock: 'bottom',
      activeProjectId: 'default-javaforge',
    };
    try { return { ...base, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') }; } catch { return base; }
  }

  function saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch {}
  }

  // ===== RUNTIME STATE =====
  const settings = loadSettings();
  let projects = [];
  let project = {
    id: 'default-javaforge',
    name: 'Starter Workspace',
    language: 'java',
    files: { ...TEMPLATES.java['Hello World'].files },
    activeFile: 'Main.java',
    stdin: 'Subham',
    cases: [
      { id: '1', stdin: '5', expected: '15', result: null },
      { id: '2', stdin: '10', expected: '55', result: null },
    ],
    history: [],
    snapshots: [],
    updatedAt: Date.now(),
  };

  let editor = null;
  let editor2 = null;
  let useFallback = false;
  let fallbackEl = null;
  let models = {};
  let splitOpen = false;
  let secondaryFile = null;
  let consoleTab = 'output';
  let lastResult = null;
  let explainCache = {};
  let errorFiles = new Set();
  let panelMaximized = false;
  let activeWorker = null;
  let activeAbort = null;
  let activeTimer = null;
  let liveStreamText = '';
  let aiChat = [];
  let paletteIdx = 0;
  let paletteFiltered = [];
  let saveTimer = null;
  let healthCache = null;
  let runSeq = 0;
  let elapsedTicker = null;
  let traceState = { loading: false, result: null, stepIdx: 0, timer: null };
  let activeTraceWorker = null;
  let previewHtml = '';
  let cloudConfig = null;
  let sbClient = null;
  let sbUser = null;
  let sbSession = null;

  const $ = (id) => document.getElementById(id);
  const el = {
    btnProjects: $('btn-projects'),
    activeProjectName: $('active-project-name'),
    langSelect: $('lang-select'),
    engineSelect: $('engine-select'),
    enginePill: $('engine-pill'),
    enginePillText: $('engine-pill-text'),
    crumbFile: $('crumb-file'),
    savedDot: $('saved-dot'),
    btnRun: $('btn-run'),
    btnRunLabel: $('btn-run-label'),
    btnStop: $('btn-stop'),
    btnRestart: $('btn-restart'),
    btnShareLink: $('btn-share-link'),
    btnExportZip: $('btn-export-zip'),
    btnCmdPalette: $('btn-cmd-palette'),
    btnToggleSidebar: $('btn-toggle-sidebar'),
    btnTogglePanel: $('btn-toggle-panel'),
    btnFullscreen: $('btn-fullscreen'),
    railFiles: $('rail-files'),
    sidebar: $('sidebar'),
    resizerLeft: $('resizer-left'),
    resizerPanel: $('resizer-panel'),
    mainStack: $('main-stack'),
    consolePanel: $('console-panel'),
    fileList: $('file-list'),
    templateGrid: $('template-grid'),
    fileImportInput: $('file-import-input'),
    btnNewFile: $('btn-new-file'),
    runtimeCard: $('runtime-card'),
    runtimeLabel: $('runtime-label'),
    runtimeDot: $('runtime-dot'),
    runtimeSpecs: $('runtime-specs'),
    runtimeLimit: $('runtime-limit'),
    runtimePing: $('runtime-ping'),
    tabsLeft: $('tabs-left'),
    btnSplitEditor: $('btn-split-editor'),
    btnUndo: $('btn-undo'),
    btnRedo: $('btn-redo'),
    btnFind: $('btn-find'),
    btnFormat: $('btn-format'),
    btnCopyInline: $('btn-copy-inline'),
    btnDownload: $('btn-download'),
    editorHost: $('editor-host'),
    monacoContainer: $('monaco-container'),
    secondaryPane: $('secondary-pane'),
    secondarySelect: $('secondary-file-select'),
    btnCloseSplit: $('btn-close-split'),
    dropOverlay: $('drop-overlay'),
    tabProblems: $('tab-problems'),
    btnClearOut: $('btn-clear-out'),
    btnDockPanel: $('btn-dock-panel'),
    btnMaxPanel: $('btn-max-panel'),
    btnClosePanel: $('btn-close-panel'),
    runSummary: $('run-summary'),
    runSummaryText: $('run-summary-text'),
    runSummaryMetrics: $('run-summary-metrics'),
    consoleContent: $('console-content'),
    stdinSection: $('stdin-section'),
    stdinInput: $('stdin-input'),
    sbStatus: $('sb-status'),
    sbEngine: $('sb-engine'),
    sbMemory: $('sb-memory'),
    sbStorage: $('sb-storage'),
    sbCursor: $('sb-cursor'),
    projectsModal: $('projects-modal'),
    projectsList: $('projects-list'),
    newProjectName: $('new-project-name'),
    settingsModal: $('settings-modal'),
    fontSlider: $('setting-font-size'),
    fontVal: $('setting-font-val'),
    timeoutSelect: $('setting-timeout'),
    wrapChk: $('setting-word-wrap'),
    minimapChk: $('setting-minimap'),
    limitsModal: $('limits-modal'),
    limitsBody: $('limits-body'),
    paletteModal: $('palette-modal'),
    paletteInput: $('palette-input'),
    paletteList: $('palette-list'),
    searchModal: $('search-modal'),
    searchInput: $('search-input'),
    searchResults: $('search-results'),
    snapshotsModal: $('snapshots-modal'),
    snapshotsList: $('snapshots-list'),
    practiceModal: $('practice-modal'),
    practiceBody: $('practice-body'),
    shareModal: $('share-modal'),
    shareUrlBox: $('share-url-box'),
    shareEmbedBox: $('share-embed-box'),
    shareStatusTag: $('share-status-tag'),
    accountModal: $('account-modal'),
    accountBody: $('account-body'),
    toast: $('toast'),
  };

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.toast.classList.add('hidden'), 2200);
  }

  function scheduleSaveProject() {
    project.updatedAt = Date.now();
    el.sbStorage.textContent = 'Saving…';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      await idbPutProject({ ...project });
      el.sbStorage.textContent = 'IndexedDB Saved';
    }, 220);
  }

  // ===== ENGINE ROUTING =====
  function resolveEngine(language = project.language) {
    const meta = LANG_META[language] || LANG_META.java;
    if (language === 'web') {
      return { kind: 'preview', label: 'Browser · Live HTML/CSS/JS', short: 'Live Preview' };
    }
    const mode = settings.engineMode || 'auto';
    const cloudLabel = language === 'java' ? 'Cloud · Java' : `Cloud · ${meta.label}`;
    if (mode === 'browser') {
      if (language === 'javascript') return { kind: 'browser', worker: 'js', label: 'Browser Worker · JS', short: 'Browser · JS' };
      if (language === 'typescript') return { kind: 'browser', worker: 'ts', label: 'Browser Worker · TS 5.7', short: 'Browser · TS 5.7' };
      if (language === 'python') return { kind: 'browser', worker: 'py', label: 'Browser WASM · Pyodide', short: 'Browser · Pyodide' };
      return { kind: 'cloud', label: cloudLabel, short: cloudLabel, fallbackNote: `${meta.label} uses isolated Cloud Sandbox.` };
    }
    if (mode === 'cloud') {
      return { kind: 'cloud', label: cloudLabel, short: cloudLabel };
    }
    if (language === 'javascript') return { kind: 'browser', worker: 'js', label: 'Browser Worker · JS', short: 'Browser · JS' };
    if (language === 'typescript') return { kind: 'browser', worker: 'ts', label: 'Browser Worker · TS 5.7', short: 'Browser · TS 5.7' };
    return { kind: 'cloud', label: cloudLabel, short: cloudLabel };
  }

  function buildWebPreviewDoc() {
    const htmlKey = Object.keys(project.files).find((k) => /\.html?$/i.test(k)) || 'index.html';
    let doc = project.files[htmlKey] || '<h1>Add index.html</h1>';
    const cssParts = Object.entries(project.files).filter(([k]) => k.endsWith('.css')).map(([, v]) => v).join('\n');
    const jsParts = Object.entries(project.files).filter(([k]) => k.endsWith('.js')).map(([, v]) => v).join('\n');
    if (cssParts) {
      const styleTag = `<style>\n${cssParts}\n</style>`;
      doc = /<\/head>/i.test(doc) ? doc.replace(/<\/head>/i, `${styleTag}\n</head>`) : `${styleTag}\n${doc}`;
    }
    if (jsParts) {
      const scriptTag = `<script>\n${jsParts.replace(/<\/script/gi, '<\\/script')}\n</script>`;
      doc = /<\/body>/i.test(doc) ? doc.replace(/<\/body>/i, `${scriptTag}\n</body>`) : `${doc}\n${scriptTag}`;
    }
    return doc;
  }

  function detectStdinNeed(language, code) {
    const src = String(code || '');
    if (language === 'java') return /\b(Scanner\s*\([^)]*System\.in|BufferedReader\s*\([^)]*System\.in|System\.console\s*\()/.test(src);
    if (language === 'python') return /\b(input\s*\(|sys\.stdin\b)/.test(src);
    if (language === 'cpp') return /\b(cin\s*>>|getline\s*\(\s*cin)/.test(src);
    if (language === 'c') return /\b(scanf\s*\(|fgets\s*\([^)]*stdin|getchar\s*\()/.test(src);
    if (language === 'go') return /\b(fmt\.Scan|bufio\.NewReader\s*\(\s*os\.Stdin|bufio\.NewScanner\s*\(\s*os\.Stdin)/.test(src);
    if (language === 'rust') return /\b(io::stdin\s*\()/.test(src);
    if (language === 'kotlin') return /\b(readln\s*\(|readlnOrNull\s*\(|readLine\s*\(|Scanner\s*\(\s*System\.in)/.test(src);
    if (language === 'csharp') return /\b(Console\.ReadLine\s*\(|Console\.Read\s*\()/.test(src);
    if (language === 'javascript' || language === 'typescript') return /\b(readLine\s*\(|prompt\s*\()/.test(src);
    return false;
  }

  // ===== STEP-BY-STEP VISUALIZER (JS & PYTHON) =====
  function stopTraceTimer() {
    if (traceState.timer) { clearInterval(traceState.timer); traceState.timer = null; }
  }

  function runVisualizerTrace() {
    persistActiveBuffer();
    if (project.language !== 'javascript' && project.language !== 'python') {
      showToast('Visualizer supports JavaScript & Python right now');
      return;
    }
    stopTraceTimer();
    if (activeTraceWorker) { activeTraceWorker.terminate(); activeTraceWorker = null; }
    traceState = { loading: true, result: null, stepIdx: 0, timer: null };
    consoleTab = 'viz';
    renderConsole();

    const worker = new Worker('./workers/trace-worker.js');
    activeTraceWorker = worker;
    const guard = setTimeout(() => {
      if (activeTraceWorker === worker) {
        worker.terminate();
        activeTraceWorker = null;
        traceState = { loading: false, result: { ok: false, error: 'Trace timed out (4s limit).', steps: [], stdout: '' }, stepIdx: 0, timer: null };
        renderConsole();
      }
    }, project.language === 'python' ? 25000 : 4000);

    worker.onmessage = (ev) => {
      const msg = ev.data || {};
      if (msg.type === 'status') {
        el.runSummaryText.textContent = msg.text;
      } else if (msg.type === 'done') {
        clearTimeout(guard);
        worker.terminate();
        activeTraceWorker = null;
        traceState = { loading: false, result: msg.result, stepIdx: 0, timer: null };
        el.runSummary.className = msg.result.ok ? 'run-summary ok' : 'run-summary err';
        el.runSummaryText.textContent = `Trace: ${msg.result.steps.length} step(s)${msg.result.truncated ? ' (capped)' : ''}`;
        renderConsole();
      }
    };
    worker.onerror = (err) => {
      clearTimeout(guard);
      worker.terminate();
      activeTraceWorker = null;
      traceState = { loading: false, result: { ok: false, error: err.message || 'Tracer failed', steps: [], stdout: '' }, stepIdx: 0, timer: null };
      renderConsole();
    };
    worker.postMessage({
      language: project.language,
      code: project.files[project.activeFile] || '',
      stdin: el.stdinInput.value,
    });
  }

  // ===== DSA PRACTICE PACK MODAL =====
  function openPracticeModal() {
    const pack = window.RELAXK_DSA_PACK || [];
    el.practiceBody.innerHTML = pack.length ? '' : '<div class="empty-hint">Practice pack failed to load.</div>';
    pack.forEach((prob) => {
      const card = document.createElement('div');
      card.className = 'dsa-card';
      const diffCls = prob.difficulty.toLowerCase();
      const langs = Object.keys(prob.starters);
      card.innerHTML = `
        <div class="dsa-card-top">
          <span class="dsa-title">${escapeHtml(prob.title)}</span>
          <span class="dsa-diff ${diffCls}">${escapeHtml(prob.difficulty)}</span>
        </div>
        <div class="dsa-tags">${prob.tags.map((t) => `<span class="dsa-tag">${escapeHtml(t)}</span>`).join('')}</div>
        <div class="dsa-prompt">${escapeHtml(prob.prompt)}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;">
          ${langs.map((l) => `<button class="btn-ghost btn-load-prob" data-lang="${l}">Solve in ${escapeHtml(LANG_META[l]?.label || l)}</button>`).join('')}
        </div>
      `;
      card.querySelectorAll('.btn-load-prob').forEach((btn) => {
        btn.addEventListener('click', () => {
          const lang = btn.dataset.lang;
          const entry = LANG_META[lang].entry;
          disposeModels();
          project.language = lang;
          project.files = { [entry]: prob.starters[lang] };
          project.activeFile = entry;
          project.stdin = prob.cases[0]?.stdin || '';
          project.cases = prob.cases.map((c) => ({ ...c, result: null }));
          el.stdinInput.value = project.stdin;
          syncEditorToActiveFile();
          renderFileList();
          renderTabs();
          renderTemplates();
          updateEngineUI();
          scheduleSaveProject();
          el.practiceModal.classList.add('hidden');
          consoleTab = 'tests';
          settings.panelOpen = true;
          applyLayout();
          renderConsole();
          showToast(`Loaded "${prob.title}" (${prob.cases.length} test cases)`);
        });
      });
      el.practiceBody.appendChild(card);
    });
    el.practiceModal.classList.remove('hidden');
  }

  function updateEngineUI() {
    const info = resolveEngine();
    const isBrowser = info.kind === 'browser' || info.kind === 'preview';
    el.enginePill.className = 'status-pill' + (isBrowser ? ' browser' : '');
    el.enginePillText.textContent = info.short;
    el.runtimeLabel.textContent = info.kind === 'preview' ? 'LIVE WEB PREVIEW' : (isBrowser ? 'BROWSER SANDBOX' : 'CLOUD SANDBOX');
    el.runtimeDot.style.color = isBrowser ? 'var(--accent-run)' : 'var(--accent-info)';
    el.runtimeSpecs.textContent = info.label;
    el.runtimeLimit.textContent = info.kind === 'preview' ? 'Sandboxed iframe · Instant' : (isBrowser ? 'Off-thread Worker · 10s' : `Timeout ${settings.timeoutSec}s · 400 KB`);
    el.sbEngine.textContent = info.short;
    el.engineSelect.value = settings.engineMode;
  }

  // ===== THEMES & EDITOR OPTIONS =====
  function applyTheme(name) {
    settings.theme = name;
    document.documentElement.setAttribute('data-theme', name);
    document.querySelectorAll('.theme-chip').forEach((b) => b.classList.toggle('active', b.dataset.themeChoice === name));
    if (!useFallback && window.monaco) window.monaco.editor.setTheme(`jfo-${name}`);
    saveSettings();
  }

  function applyEditorOptions() {
    el.fontSlider.value = String(settings.fontSize);
    el.fontVal.textContent = `${settings.fontSize}px`;
    el.timeoutSelect.value = String(settings.timeoutSec);
    el.wrapChk.checked = !!settings.wordWrap;
    el.minimapChk.checked = !!settings.minimap;
    if (editor) editor.updateOptions({ fontSize: settings.fontSize, wordWrap: settings.wordWrap ? 'on' : 'off', minimap: { enabled: settings.minimap } });
    if (editor2) editor2.updateOptions({ fontSize: settings.fontSize, wordWrap: settings.wordWrap ? 'on' : 'off' });
    if (fallbackEl) fallbackEl.style.fontSize = `${settings.fontSize}px`;
  }

  // ===== MONACO SETUP =====
  function defineMonacoThemes() {
    const m = window.monaco;
    m.editor.defineTheme('jfo-dark', {
      base: 'vs-dark', inherit: true,
      rules: [
        { token: 'keyword', foreground: 'C084FC' },
        { token: 'type', foreground: '38BDF8' },
        { token: 'string', foreground: '86EFAC' },
        { token: 'number', foreground: 'FDBA74' },
        { token: 'comment', foreground: '5C677D', fontStyle: 'italic' },
      ],
      colors: { 'editor.background': '#0C0F15', 'editor.lineHighlightBackground': '#171C28', 'editorCursor.foreground': '#F97316', 'editorGutter.background': '#0C0F15' },
    });
    m.editor.defineTheme('jfo-dracula', {
      base: 'vs-dark', inherit: true,
      rules: [
        { token: 'keyword', foreground: 'FF79C6' },
        { token: 'type', foreground: '8BE9FD' },
        { token: 'string', foreground: 'F1FA8C' },
        { token: 'number', foreground: 'BD93F9' },
        { token: 'comment', foreground: '6272A4', fontStyle: 'italic' },
      ],
      colors: { 'editor.background': '#21222C', 'editor.lineHighlightBackground': '#2B2D3A', 'editorCursor.foreground': '#FFB86C', 'editorGutter.background': '#21222C' },
    });
    m.editor.defineTheme('jfo-tokyo', {
      base: 'vs-dark', inherit: true,
      rules: [
        { token: 'keyword', foreground: 'BB9AF7' },
        { token: 'type', foreground: '7DCFFF' },
        { token: 'string', foreground: '9ECE6A' },
        { token: 'number', foreground: 'FF9E64' },
        { token: 'comment', foreground: '565F89', fontStyle: 'italic' },
      ],
      colors: { 'editor.background': '#16161E', 'editor.lineHighlightBackground': '#1F2335', 'editorCursor.foreground': '#7AA2F7', 'editorGutter.background': '#16161E' },
    });
    m.editor.defineTheme('jfo-light', {
      base: 'vs', inherit: true, rules: [],
      colors: { 'editor.background': '#FFFFFF', 'editor.lineHighlightBackground': '#F1F5F9', 'editorCursor.foreground': '#EA580C', 'editorGutter.background': '#FFFFFF' },
    });
  }

  function registerSnippets() {
    if (!window.monaco) return;
    const mk = (label, insertText, detail, range) => ({
      label, kind: window.monaco.languages.CompletionItemKind.Snippet,
      insertText, insertTextRules: window.monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
      detail, range,
    });
    window.monaco.languages.registerCompletionItemProvider('java', {
      provideCompletionItems: (model, pos) => {
        const w = model.getWordUntilPosition(pos);
        const r = { startLineNumber: pos.lineNumber, endLineNumber: pos.lineNumber, startColumn: w.startColumn, endColumn: w.endColumn };
        return {
          suggestions: [
            mk('sout', 'System.out.println(${1});', 'Print line', r),
            mk('souf', 'System.out.printf("${1:%s}%n", ${2});', 'Formatted print', r),
            mk('psvm', 'public static void main(String[] args) {\n\t${1}\n}', 'Main method', r),
            mk('fori', 'for (int ${1:i} = 0; ${1:i} < ${2:n}; ${1:i}++) {\n\t${3}\n}', 'Indexed for loop', r),
            mk('foreach', 'for (${1:var} ${2:item} : ${3:list}) {\n\t${4}\n}', 'Enhanced for loop', r),
            mk('sc', 'Scanner sc = new Scanner(System.in);', 'Scanner stdin', r),
            mk('record', 'public record ${1:Item}(${2:String name}) {}', 'Java record', r),
            mk('vt', 'Thread.startVirtualThread(() -> {\n\t${1}\n}).join();', 'Java 21 virtual thread', r),
          ],
        };
      },
    });
  }

  function initFallbackEditor() {
    useFallback = true;
    el.monacoContainer.innerHTML = '';
    fallbackEl = document.createElement('textarea');
    fallbackEl.className = 'fallback-editor';
    fallbackEl.spellcheck = false;
    fallbackEl.value = project.files[project.activeFile] || '';
    fallbackEl.addEventListener('input', () => {
      project.files[project.activeFile] = fallbackEl.value;
      scheduleSaveProject();
    });
    el.monacoContainer.appendChild(fallbackEl);
    applyEditorOptions();
  }

  function initMonaco() {
    if (typeof window.require !== 'function') { initFallbackEditor(); return; }
    try {
      window.require.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs' } });
      window.require(['vs/editor/editor.main'], () => {
        defineMonacoThemes();
        registerSnippets();
        editor = window.monaco.editor.create(el.monacoContainer, {
          value: project.files[project.activeFile] || '',
          language: monacoLang(project.activeFile),
          theme: `jfo-${settings.theme}`,
          fontFamily: "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace",
          fontSize: settings.fontSize,
          lineHeight: 22,
          minimap: { enabled: settings.minimap },
          wordWrap: settings.wordWrap ? 'on' : 'off',
          automaticLayout: true,
          scrollBeyondLastLine: false,
          smoothScrolling: true,
          cursorSmoothCaretAnimation: 'on',
          renderLineHighlight: 'all',
          bracketPairColorization: { enabled: true },
          autoClosingBrackets: 'always',
          padding: { top: 12, bottom: 12 },
          tabSize: 4,
        });
        syncEditorToActiveFile();
        editor.onDidChangeCursorPosition((e) => { el.sbCursor.textContent = `Ln ${e.position.lineNumber}, Col ${e.position.column}`; });
        editor.addCommand(window.monaco.KeyMod.CtrlCmd | window.monaco.KeyCode.Enter, () => runCode());
        editor.addCommand(window.monaco.KeyMod.Shift | window.monaco.KeyMod.Alt | window.monaco.KeyCode.KeyF, () => formatActiveFile());
        editor.addCommand(window.monaco.KeyMod.CtrlCmd | window.monaco.KeyMod.Shift | window.monaco.KeyCode.KeyP, () => openPalette());
        editor.addCommand(window.monaco.KeyMod.CtrlCmd | window.monaco.KeyMod.Shift | window.monaco.KeyCode.KeyF, () => openSearch());
      }, () => initFallbackEditor());
    } catch { initFallbackEditor(); }
  }

  function disposeModels() {
    Object.values(models).forEach((m) => m.dispose());
    models = {};
  }

  function persistActiveBuffer() {
    if (useFallback && fallbackEl) project.files[project.activeFile] = fallbackEl.value;
    else if (editor && editor.getModel()) project.files[project.activeFile] = editor.getValue();
  }

  function ensureModel(name) {
    if (!models[name] && window.monaco) {
      models[name] = window.monaco.editor.createModel(project.files[name] || '', monacoLang(name));
      models[name].onDidChangeContent(() => {
        project.files[name] = models[name].getValue();
        scheduleSaveProject();
      });
    }
    return models[name];
  }

  function syncEditorToActiveFile() {
    const content = project.files[project.activeFile] || '';
    if (useFallback && fallbackEl) { fallbackEl.value = content; return; }
    if (!editor || !window.monaco) return;
    const model = ensureModel(project.activeFile);
    if (model.getValue() !== content) model.setValue(content);
    editor.setModel(model);
  }

  function switchFile(name) {
    if (!(name in project.files)) return;
    persistActiveBuffer();
    project.activeFile = name;
    syncEditorToActiveFile();
    renderFileList();
    renderTabs();
    scheduleSaveProject();
  }

  // ===== EXPLORER (FOLDER-AWARE) & TABS =====
  function renderFileList() {
    el.fileList.innerHTML = '';
    const names = Object.keys(project.files).sort();
    const seenFolders = new Set();

    for (const fullPath of names) {
      const parts = fullPath.split('/');
      const isNested = parts.length > 1;
      if (isNested) {
        const folder = parts.slice(0, -1).join('/');
        if (!seenFolders.has(folder)) {
          seenFolders.add(folder);
          const fhdr = document.createElement('div');
          fhdr.className = 'folder-hdr';
          fhdr.textContent = '▾ ' + folder;
          el.fileList.appendChild(fhdr);
        }
      }
      const base = parts[parts.length - 1];
      const bi = badgeInfo(base);
      const row = document.createElement('div');
      row.className = 'file-row' + (isNested ? ' nested' : '') + (fullPath === project.activeFile ? ' active' : '');
      row.innerHTML = `
        <div class="file-row-left">
          <span class="file-badge ${bi.cls}">${bi.badge}</span>
          <span class="file-row-name" title="${escapeHtml(fullPath)}">${escapeHtml(base)}</span>
        </div>
        <div class="file-actions">
          <button class="file-act btn-ren" title="Rename / move">✎</button>
          <button class="file-act btn-dup" title="Duplicate">⧉</button>
          ${names.length > 1 ? '<button class="file-del" title="Delete">×</button>' : ''}
        </div>
      `;
      row.querySelector('.btn-ren').addEventListener('click', (e) => { e.stopPropagation(); renameFile(fullPath); });
      row.querySelector('.btn-dup').addEventListener('click', (e) => { e.stopPropagation(); duplicateFile(fullPath); });
      const delBtn = row.querySelector('.file-del');
      if (delBtn) delBtn.addEventListener('click', (e) => { e.stopPropagation(); deleteFile(fullPath); });
      row.addEventListener('click', () => switchFile(fullPath));
      el.fileList.appendChild(row);
    }
    syncSecondarySelect();
  }

  function renderTabs() {
    el.tabsLeft.innerHTML = '';
    el.crumbFile.textContent = project.activeFile;
    el.activeProjectName.textContent = project.name;
    el.langSelect.value = project.language;
    const names = Object.keys(project.files);
    for (const name of names) {
      const base = name.split('/').pop();
      const bi = badgeInfo(base);
      const btn = document.createElement('button');
      btn.className = 'editor-tab' + (name === project.activeFile ? ' active' : '') + (errorFiles.has(name) ? ' has-error' : '');
      btn.innerHTML = `<span class="file-badge ${bi.cls}" style="width:15px;height:14px;font-size:8px;">${bi.badge}</span><span>${escapeHtml(base)}</span>${names.length > 1 ? '<span class="tab-close" title="Delete tab">×</span>' : ''}`;
      const c = btn.querySelector('.tab-close');
      if (c) c.addEventListener('click', (e) => { e.stopPropagation(); deleteFile(name); });
      btn.addEventListener('click', () => switchFile(name));
      el.tabsLeft.appendChild(btn);
    }
  }

  function renderTemplates() {
    el.templateGrid.innerHTML = '';
    const map = TEMPLATES[project.language] || TEMPLATES.java;
    for (const label of Object.keys(map)) {
      const chip = document.createElement('button');
      chip.className = 'tpl-chip';
      chip.textContent = label;
      chip.addEventListener('click', () => loadTemplate(map[label]));
      el.templateGrid.appendChild(chip);
    }
  }

  function loadTemplate(tpl) {
    disposeModels();
    project.files = { ...tpl.files };
    project.activeFile = tpl.entry;
    project.stdin = tpl.stdin;
    el.stdinInput.value = tpl.stdin;
    errorFiles.clear();
    explainCache = {};
    syncEditorToActiveFile();
    renderFileList();
    renderTabs();
    scheduleSaveProject();
  }

  function deleteFile(name) {
    if (Object.keys(project.files).length <= 1) return;
    delete project.files[name];
    if (models[name]) { models[name].dispose(); delete models[name]; }
    if (project.activeFile === name) project.activeFile = Object.keys(project.files)[0];
    if (secondaryFile === name) secondaryFile = Object.keys(project.files)[0];
    syncEditorToActiveFile();
    renderFileList();
    renderTabs();
    scheduleSaveProject();
  }

  function renameFile(oldName) {
    const raw = prompt(`Rename/move ${oldName} (supports folders like com/demo/Util.java):`, oldName);
    if (!raw) return;
    const next = raw.trim().replace(/\\/g, '/').replace(/^\/+/, '').replace(/\.\./g, '');
    if (!next || next === oldName || next in project.files) return;
    persistActiveBuffer();
    const out = {};
    for (const [k, v] of Object.entries(project.files)) out[k === oldName ? next : k] = v;
    project.files = out;
    if (models[oldName]) { models[oldName].dispose(); delete models[oldName]; }
    if (project.activeFile === oldName) project.activeFile = next;
    syncEditorToActiveFile();
    renderFileList();
    renderTabs();
    scheduleSaveProject();
  }

  function duplicateFile(name) {
    const dot = name.lastIndexOf('.');
    const base = dot > 0 ? name.slice(0, dot) : name;
    const ext = dot > 0 ? name.slice(dot) : '';
    let i = 2;
    while (`${base}_${i}${ext}` in project.files) i++;
    const next = `${base}_${i}${ext}`;
    project.files[next] = project.files[name];
    switchFile(next);
    renderFileList();
    renderTabs();
  }

  // ===== SPLIT EDITOR =====
  function syncSecondarySelect() {
    const names = Object.keys(project.files);
    if (!secondaryFile || !(secondaryFile in project.files)) {
      secondaryFile = names.find((n) => n !== project.activeFile) || names[0];
    }
    el.secondarySelect.innerHTML = names.map((n) => `<option value="${escapeHtml(n)}" ${n === secondaryFile ? 'selected' : ''}>${escapeHtml(n)}</option>`).join('');
  }

  function toggleSplitEditor(force) {
    if (useFallback || !window.monaco) return;
    splitOpen = typeof force === 'boolean' ? force : !splitOpen;
    el.secondaryPane.classList.toggle('hidden', !splitOpen);
    if (splitOpen) {
      syncSecondarySelect();
      if (!editor2) {
        editor2 = window.monaco.editor.create($('monaco-container-2'), {
          model: ensureModel(secondaryFile),
          theme: `jfo-${settings.theme}`,
          fontFamily: "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace",
          fontSize: settings.fontSize,
          lineHeight: 22,
          minimap: { enabled: false },
          wordWrap: settings.wordWrap ? 'on' : 'off',
          automaticLayout: true,
          scrollBeyondLastLine: false,
          padding: { top: 10, bottom: 10 },
          tabSize: 4,
        });
      } else {
        editor2.setModel(ensureModel(secondaryFile));
      }
    }
    setTimeout(() => { editor?.layout(); editor2?.layout(); }, 25);
  }

  function jumpToLocation(file, line, col) {
    if (file && (file in project.files) && file !== project.activeFile) switchFile(file);
    if (!useFallback && editor && line > 0) {
      editor.focus();
      editor.revealLineInCenter(line);
      editor.setPosition({ lineNumber: line, column: Math.max(1, col || 1) });
    }
  }

  function clearMarkers() {
    errorFiles.clear();
    if (!useFallback && window.monaco) {
      Object.values(models).forEach((m) => window.monaco.editor.setModelMarkers(m, 'jfo', []));
    }
    renderTabs();
  }

  function applyMarkers(diagnostics) {
    clearMarkers();
    if (!diagnostics || !diagnostics.length) return;
    const byFile = {};
    for (const d of diagnostics) {
      errorFiles.add(d.file);
      if (!byFile[d.file]) byFile[d.file] = [];
      byFile[d.file].push({
        startLineNumber: d.line, startColumn: Math.max(1, d.column || 1),
        endLineNumber: d.line, endColumn: Math.max(2, (d.column || 1) + 6),
        message: d.message, severity: 8,
      });
    }
    if (!useFallback && window.monaco) {
      for (const [f, markers] of Object.entries(byFile)) {
        if (models[f]) window.monaco.editor.setModelMarkers(models[f], 'jfo', markers);
      }
    }
    renderTabs();
  }

  // ===== EXECUTION ENGINE (HYBRID BROWSER + CLOUD) =====
  const JAVA_MAIN_RE = /\b(?:public\s+)?(?:static\s+)?void\s+main\s*\(\s*(?:String(?:\s*\[\s*\]|\s*\.\.\.)\s+\w+)?\s*\)/;
  function detectEntryFile() {
    if (project.language === 'java') {
      if (JAVA_MAIN_RE.test(project.files[project.activeFile] || '')) return project.activeFile;
      if ('Main.java' in project.files && JAVA_MAIN_RE.test(project.files['Main.java'] || '')) return 'Main.java';
      const anyMain = Object.keys(project.files).find((k) => k.endsWith('.java') && JAVA_MAIN_RE.test(project.files[k] || ''));
      if (anyMain) return anyMain;
      if ('Main.java' in project.files) return 'Main.java';
    }
    return project.activeFile;
  }

  function stopExecution() {
    runSeq++;
    clearTimeout(activeTimer);
    clearInterval(elapsedTicker);
    elapsedTicker = null;
    if (activeWorker) {
      activeWorker.terminate();
      activeWorker = null;
    }
    if (activeAbort) {
      activeAbort.abort();
      activeAbort = null;
    }
    setRunningState(false);
    el.runSummary.className = 'run-summary';
    el.runSummaryText.textContent = 'Execution stopped';
    el.runSummaryMetrics.textContent = 'Terminated';
    el.sbStatus.textContent = '● Stopped';
    el.sbStatus.className = '';
  }

  function setRunningState(running, label = 'Running…') {
    el.btnRun.disabled = running;
    el.btnRunLabel.textContent = running ? 'Running…' : 'Run';
    el.btnStop.classList.toggle('hidden', !running);
    el.sbStatus.textContent = running ? `● ${label}` : '● Ready';
    el.sbStatus.className = running ? '' : 'sb-ok';
  }

  function runInBrowserWorker(workerKind, entryFile, stdin, timeoutSec) {
    return new Promise((resolve) => {
      const workerFile = workerKind === 'py' ? './workers/py-worker.js' : workerKind === 'ts' ? './workers/ts-worker.js' : './workers/js-worker.js';
      const worker = new Worker(workerFile);
      activeWorker = worker;
      liveStreamText = '';
      let settled = false;

      activeTimer = setTimeout(() => {
        if (settled) return;
        settled = true;
        worker.terminate();
        activeWorker = null;
        resolve({
          ok: false,
          stage: 'timeout',
          engine: `browser-${workerKind}-worker`,
          engineLabel: `Browser Worker (${workerKind.toUpperCase()})`,
          language: project.language,
          mainClass: entryFile,
          stdout: liveStreamText,
          stderr: `Terminated: exceeded ${timeoutSec}s execution timeout (infinite loop protection).`,
          exitCode: 124,
          compileMs: 0,
          runMs: timeoutSec * 1000,
          diagnostics: [],
        });
      }, timeoutSec * 1000);

      worker.onmessage = (ev) => {
        const msg = ev.data || {};
        if (msg.type === 'status') {
          el.runSummaryText.textContent = msg.text;
          el.enginePill.className = 'status-pill loading';
          el.enginePillText.textContent = 'Loading WASM…';
        } else if (msg.type === 'stream') {
          liveStreamText += msg.text;
          if (consoleTab === 'output') {
            el.consoleContent.innerHTML = `<div class="stdout-cmd">$ Running in Browser Worker…</div><pre class="stdout-pre">${escapeHtml(liveStreamText)}</pre>`;
          }
        } else if (msg.type === 'done' && !settled) {
          settled = true;
          clearTimeout(activeTimer);
          worker.terminate();
          activeWorker = null;
          resolve(msg.result);
        }
      };

      worker.onerror = (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(activeTimer);
        worker.terminate();
        activeWorker = null;
        resolve({
          ok: false,
          stage: 'run',
          engine: `browser-${workerKind}-worker`,
          engineLabel: `Browser Worker (${workerKind.toUpperCase()})`,
          language: project.language,
          mainClass: entryFile,
          stdout: liveStreamText,
          stderr: err.message || 'Worker crashed.',
          exitCode: 1,
          compileMs: 0,
          runMs: 0,
          diagnostics: [],
        });
      };

      worker.postMessage({
        files: project.files,
        entryFile,
        file: entryFile,
        code: project.files[entryFile] || '',
        stdin,
      });
    });
  }

  async function runInCloud(entryFile, stdin, timeoutSec) {
    activeAbort = new AbortController();
    const res = await fetch('/api/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: activeAbort.signal,
      body: JSON.stringify({
        files: project.files,
        entryFile,
        language: project.language,
        stdin,
        timeoutSec,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || data.stderr || `HTTP ${res.status}`);
    return data;
  }

  async function runCode() {
    persistActiveBuffer();
    if (activeAbort) activeAbort.abort();
    if (activeWorker) { activeWorker.terminate(); activeWorker = null; }
    clearTimeout(activeTimer);
    clearInterval(elapsedTicker);

    const myRun = ++runSeq;
    const tStart = performance.now();
    if (!settings.panelOpen) { settings.panelOpen = true; applyLayout(); saveSettings(); }
    saveSnapshot('Auto (before run)', true);
    clearMarkers();

    const engine = resolveEngine();
    if (engine.kind === 'preview') {
      previewHtml = buildWebPreviewDoc();
      consoleTab = 'preview';
      el.runSummary.className = 'run-summary ok';
      el.runSummaryText.textContent = 'Live preview updated';
      el.runSummaryMetrics.textContent = 'Instant';
      el.sbStatus.textContent = '● Live Preview';
      el.sbStatus.className = 'sb-ok';
      renderConsole();
      return;
    }
    const entryFile = detectEntryFile();
    const stdin = el.stdinInput.value;
    const timeoutSec = Math.min(25, Math.max(3, Number(settings.timeoutSec) || 20));
    const missingStdinHint = !stdin.trim() && detectStdinNeed(project.language, project.files[entryFile] || '');

    setRunningState(true, engine.short);
    el.runSummary.className = 'run-summary';
    el.runSummaryText.textContent = `Running on ${engine.label}…`;
    el.runSummaryMetrics.textContent = '0.0s';
    consoleTab = 'output';
    el.consoleContent.innerHTML = `<div class="stdout-cmd">$ Running ${escapeHtml(entryFile)} on ${escapeHtml(engine.label)}…</div>`;
    renderConsoleTabsOnly();

    elapsedTicker = setInterval(() => {
      if (myRun !== runSeq) return;
      el.runSummaryMetrics.textContent = `${((performance.now() - tStart) / 1000).toFixed(1)}s`;
    }, 100);

    try {
      const data = engine.kind === 'browser'
        ? await runInBrowserWorker(engine.worker, entryFile, stdin, Math.min(timeoutSec, 15))
        : await runInCloud(entryFile, stdin, timeoutSec);

      if (myRun !== runSeq) return;
      clearInterval(elapsedTicker);
      elapsedTicker = null;

      lastResult = data;
      lastResult._missingStdinHint = missingStdinHint;
      explainCache = {};
      applyMarkers(data.diagnostics || []);
      updateEngineUI();

      const totalMs = (data.compileMs || 0) + (data.runMs || 0);
      const memStr = data.peakMemMb ? ` · ${data.peakMemMb} MB` : '';
      const cpuStr = data.cpuTimeSec !== null && data.cpuTimeSec !== undefined ? ` · CPU ${data.cpuTimeSec}s` : '';
      el.sbMemory.textContent = data.peakMemMb ? `RAM ${data.peakMemMb} MB` : 'RAM —';

      if (data.ok) {
        el.runSummary.className = 'run-summary ok';
        el.runSummaryText.textContent = `Succeeded · ${data.engineLabel || engine.label}`;
        el.runSummaryMetrics.textContent = `${totalMs}ms${memStr}${cpuStr}`;
        el.sbStatus.textContent = `● OK · ${totalMs}ms`;
        el.sbStatus.className = 'sb-ok';
        consoleTab = 'output';
      } else if (data.stage === 'compile') {
        const cnt = (data.diagnostics || []).length || 1;
        el.runSummary.className = 'run-summary err';
        el.runSummaryText.textContent = `Compile failed · ${cnt} error${cnt > 1 ? 's' : ''}`;
        el.runSummaryMetrics.textContent = `${data.compileMs || 0}ms build`;
        el.sbStatus.textContent = '● Compile Error';
        el.sbStatus.className = 'sb-err';
        consoleTab = (data.diagnostics && data.diagnostics.length) ? 'problems' : 'output';
      } else {
        el.runSummary.className = 'run-summary err';
        el.runSummaryText.textContent = data.stage === 'timeout' ? `Timed out (${timeoutSec}s)` : `Runtime error · Exit ${data.exitCode}`;
        el.runSummaryMetrics.textContent = `${totalMs}ms${memStr}`;
        el.sbStatus.textContent = '● Runtime Error';
        el.sbStatus.className = 'sb-err';
        consoleTab = 'output';
      }

      project.history.unshift({
        ok: data.ok,
        engine: data.engineLabel || engine.short,
        lang: project.language,
        entry: entryFile,
        totalMs,
        peakMemMb: data.peakMemMb ?? null,
        exitCode: data.exitCode,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      });
      project.history = project.history.slice(0, 30);
      scheduleSaveProject();
      renderConsole();
    } catch (err) {
      if (myRun !== runSeq || err.name === 'AbortError') return;
      clearInterval(elapsedTicker);
      elapsedTicker = null;
      lastResult = { ok: false, stage: 'network', engineLabel: engine.label, stdout: '', stderr: err.message, exitCode: -1, compileMs: 0, runMs: 0, diagnostics: [] };
      el.runSummary.className = 'run-summary err';
      el.runSummaryText.textContent = 'Execution service error';
      el.runSummaryMetrics.textContent = 'Retry';
      consoleTab = 'output';
      renderConsole();
    } finally {
      if (myRun === runSeq) {
        activeAbort = null;
        activeWorker = null;
        clearTimeout(activeTimer);
        clearInterval(elapsedTicker);
        elapsedTicker = null;
        el.btnRun.disabled = false;
        el.btnRunLabel.textContent = 'Run';
        el.btnStop.classList.add('hidden');
        updateEngineUI();
      }
    }
  }

  function renderConsoleTabsOnly() {
    document.querySelectorAll('.console-tab').forEach((btn) => {
      const t = btn.dataset.tab;
      btn.className = 'console-tab';
      if (t === consoleTab) btn.classList.add((t === 'problems' && lastResult?.diagnostics?.length) ? 'error-active' : 'active');
    });
    el.tabProblems.textContent = `Problems (${lastResult?.diagnostics?.length || 0})`;
    el.stdinSection.classList.toggle('hidden', consoleTab === 'tests' || consoleTab === 'problems' || consoleTab === 'ai' || consoleTab === 'preview' || consoleTab === 'viz');
  }

  // ===== FORMAT CODE =====
  async function formatActiveFile() {
    persistActiveBuffer();
    try {
      const r = await fetch('/api/format', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: project.files[project.activeFile] || '', language: project.language }),
      });
      const d = await r.json();
      if (d.ok && d.formatted) {
        project.files[project.activeFile] = d.formatted;
        syncEditorToActiveFile();
        scheduleSaveProject();
        showToast('Formatted code');
      }
    } catch {
      showToast('Format failed');
    }
  }

  // ===== DSA TEST CASE RUNNER =====
  async function runBatchCases() {
    persistActiveBuffer();
    const entryFile = detectEntryFile();
    el.runSummary.className = 'run-summary';
    el.runSummaryText.textContent = `Running ${project.cases.length} test cases…`;

    const engine = resolveEngine();
    if (engine.kind === 'browser' && (engine.worker === 'js' || engine.worker === 'ts')) {
      const results = [];
      for (const tc of project.cases) {
        const r = await runInBrowserWorker(engine.worker, entryFile, tc.stdin, 6);
        const actual = String(r.stdout || '').replace(/\r\n/g, '\n').trim();
        const expected = String(tc.expected || '').replace(/\r\n/g, '\n').trim();
        const passed = r.ok && actual === expected;
        results.push({ id: tc.id, passed, status: passed ? 'pass' : (!r.ok ? 'error' : 'fail'), actual, expected, stderr: r.stderr, runMs: r.runMs });
      }
      results.forEach((res, i) => { if (project.cases[i]) project.cases[i].result = res; });
      const passedCount = results.filter((x) => x.passed).length;
      el.runSummary.className = passedCount === results.length ? 'run-summary ok' : 'run-summary err';
      el.runSummaryText.textContent = `Cases: ${passedCount}/${results.length} passed (${engine.short})`;
      renderConsole();
      return;
    }

    try {
      const r = await fetch('/api/run-cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          files: project.files,
          entryFile,
          language: project.language,
          cases: project.cases.map((c) => ({ id: c.id, stdin: c.stdin, expected: c.expected })),
          timeoutSec: 10,
        }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
      if (data.stage === 'compile') {
        lastResult = data;
        applyMarkers(data.diagnostics || []);
        el.runSummary.className = 'run-summary err';
        el.runSummaryText.textContent = 'Compile failed';
        consoleTab = 'problems';
      } else {
        (data.results || []).forEach((res, i) => { if (project.cases[i]) project.cases[i].result = res; });
        el.runSummary.className = data.ok ? 'run-summary ok' : 'run-summary err';
        el.runSummaryText.textContent = `Cases: ${data.passedCount}/${data.totalCount} passed`;
        el.runSummaryMetrics.textContent = `${data.compileMs || 0}ms build`;
      }
      renderConsole();
    } catch (e) {
      el.runSummary.className = 'run-summary err';
      el.runSummaryText.textContent = e.message;
    }
  }

  // ===== AI ASSISTANT =====
  async function sendAI(mode, promptText) {
    persistActiveBuffer();
    if (!promptText && !project.files[project.activeFile]) return;
    aiChat.push({ role: 'user', text: promptText || `${mode.toUpperCase()} ${project.activeFile}` });
    renderConsole();
    try {
      const r = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          language: project.language,
          prompt: promptText,
          code: project.files[project.activeFile] || '',
          stderr: lastResult?.stderr || '',
        }),
      });
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || 'AI unavailable');
      aiChat.push({ role: 'bot', text: d.reply, provider: d.provider });
    } catch (e) {
      aiChat.push({ role: 'bot', text: `Error: ${e.message}` });
    }
    renderConsole();
  }

  function extractCodeBlock(text) {
    const m = String(text || '').match(/```[a-zA-Z0-9+#]*\n([\s\S]*?)```/);
    return m ? m[1] : null;
  }

  function formatAiText(text) {
    return escapeHtml(text).replace(/```[a-zA-Z0-9+#]*\n([\s\S]*?)```/g, '<pre>$1</pre>');
  }

  // ===== CONSOLE TABS RENDERER =====
  function renderConsole() {
    document.querySelectorAll('.console-tab').forEach((btn) => {
      const t = btn.dataset.tab;
      btn.className = 'console-tab';
      if (t === consoleTab) {
        if (t === 'problems' && lastResult?.diagnostics?.length) btn.classList.add('error-active');
        else btn.classList.add('active');
      }
    });
    const diagCount = lastResult?.diagnostics?.length || 0;
    el.tabProblems.textContent = `Problems (${diagCount})`;
    el.stdinSection.classList.toggle('hidden', consoleTab === 'tests' || consoleTab === 'problems' || consoleTab === 'ai' || consoleTab === 'preview' || consoleTab === 'viz');

    if (consoleTab === 'preview') {
      if (!previewHtml) previewHtml = buildWebPreviewDoc();
      el.consoleContent.innerHTML = `
        <div class="web-preview-wrap">
          <div class="web-preview-bar">
            <span>Sandboxed Live Preview (${Object.keys(project.files).length} file(s))</span>
            <button class="btn-ghost" id="btn-reload-preview" style="padding:3px 9px;font-size:11px;">↻ Reload</button>
          </div>
          <iframe class="web-preview-frame" id="web-preview-frame" sandbox="allow-scripts" title="Live HTML/CSS/JS Preview"></iframe>
        </div>
      `;
      const frame = $('web-preview-frame');
      frame.srcdoc = previewHtml;
      $('btn-reload-preview').addEventListener('click', () => {
        persistActiveBuffer();
        previewHtml = buildWebPreviewDoc();
        frame.srcdoc = previewHtml;
      });
      return;
    }

    if (consoleTab === 'viz') {
      const canViz = project.language === 'javascript' || project.language === 'python';
      const st = traceState;
      if (st.loading) {
        el.consoleContent.innerHTML = `<div class="empty-hint">Tracing ${escapeHtml(project.language)} execution step-by-step…${project.language === 'python' ? ' (First Python load downloads Pyodide WASM once.)' : ''}</div>`;
        return;
      }
      if (!canViz) {
        el.consoleContent.innerHTML = '<div class="empty-hint">Step-by-step visualizer runs live for <strong>JavaScript</strong> and <strong>Python</strong>. Switch language to JS or Python, or open the <strong>Practice Pack</strong> trophy icon.</div>';
        return;
      }
      if (!st.result || !st.result.steps.length) {
        el.consoleContent.innerHTML = `
          <div class="viz-wrap">
            <div class="viz-toolbar">
              <button class="btn-primary" id="btn-run-viz">▶ Trace Execution</button>
              <span style="font-size:11.5px;color:var(--text-secondary);">Step line-by-line &amp; inspect live variables (${escapeHtml(LANG_META[project.language].label)}).</span>
            </div>
            ${st.result?.error ? `<pre class="stderr-pre">${escapeHtml(st.result.error)}</pre>` : '<div class="empty-hint">Click <strong>Trace Execution</strong> to capture every real line step and variable value in an isolated Web Worker.</div>'}
          </div>
        `;
        $('btn-run-viz').addEventListener('click', runVisualizerTrace);
        return;
      }
      const steps = st.result.steps;
      const idx = Math.max(0, Math.min(steps.length - 1, st.stepIdx));
      const cur = steps[idx];
      const srcLines = (project.files[project.activeFile] || '').replace(/\r\n/g, '\n').split('\n');
      const vars = Object.entries(cur.vars || {});
      el.consoleContent.innerHTML = `
        <div class="viz-wrap">
          <div class="viz-toolbar">
            <button class="btn-primary" id="btn-run-viz">↻ Re-trace</button>
            <button class="btn-ghost" id="btn-viz-prev">◀ Prev</button>
            <button class="btn-ghost" id="btn-viz-play">${st.timer ? '⏸ Pause' : '▶ Play'}</button>
            <button class="btn-ghost" id="btn-viz-next">Next ▶</button>
            <input type="range" class="viz-slider" id="viz-slider" min="0" max="${steps.length - 1}" value="${idx}" />
            <span style="font-family:var(--font-mono);font-size:11px;color:var(--text-secondary);">Step ${idx + 1}/${steps.length} · Ln ${cur.line}</span>
          </div>
          ${st.result.error ? `<pre class="stderr-pre">${escapeHtml(st.result.error)}</pre>` : ''}
          <div class="viz-grid">
            <div class="viz-card">${srcLines.map((ln, i) => `<div class="viz-line ${i + 1 === cur.line ? 'active' : ''}"><span class="viz-ln">${i + 1}</span><span>${escapeHtml(ln || ' ')}</span></div>`).join('')}</div>
            <div class="viz-card">
              <div class="field-label" style="margin-bottom:4px;">VARIABLES</div>
              ${vars.length ? vars.map(([k, v]) => `<div class="viz-var-row"><span class="viz-var-k">${escapeHtml(k)}</span><span class="viz-var-v">${escapeHtml(v)}</span></div>`).join('') : '<div class="empty-hint">No local variables yet.</div>'}
              <div class="field-label" style="margin:10px 0 4px;">STDOUT SO FAR</div>
              <pre class="stdout-pre" style="margin:0;">${escapeHtml(cur.stdout || '(empty)')}</pre>
            </div>
          </div>
        </div>
      `;
      $('btn-run-viz').addEventListener('click', runVisualizerTrace);
      $('btn-viz-prev').addEventListener('click', () => { stopTraceTimer(); traceState.stepIdx = Math.max(0, idx - 1); renderConsole(); });
      $('btn-viz-next').addEventListener('click', () => { stopTraceTimer(); traceState.stepIdx = Math.min(steps.length - 1, idx + 1); renderConsole(); });
      $('viz-slider').addEventListener('input', (e) => { stopTraceTimer(); traceState.stepIdx = Number(e.target.value); renderConsole(); });
      $('btn-viz-play').addEventListener('click', () => {
        if (traceState.timer) { stopTraceTimer(); renderConsole(); return; }
        if (traceState.stepIdx >= steps.length - 1) traceState.stepIdx = 0;
        traceState.timer = setInterval(() => {
          if (traceState.stepIdx >= steps.length - 1) { stopTraceTimer(); renderConsole(); return; }
          traceState.stepIdx++;
          renderConsole();
        }, 420);
        renderConsole();
      });
      return;
    }

    if (consoleTab === 'ai') {
      el.consoleContent.innerHTML = `
        <div class="ai-wrap">
          <div class="ai-chips">
            <button class="ai-chip" data-mode="explain">Explain Code</button>
            <button class="ai-chip" data-mode="debug">Find Bugs</button>
            <button class="ai-chip" data-mode="fix">Fix Last Error</button>
            <button class="ai-chip" data-mode="generate">Generate Solution</button>
          </div>
          <div class="ai-log" id="ai-log">
            ${aiChat.length ? '' : '<div class="empty-hint">Free built-in AI assistant (no API key needed). Click a quick action or ask any coding question below.</div>'}
          </div>
          <div class="ai-input-row">
            <input class="field-input" id="ai-prompt" placeholder="Ask RelaxKerno AI (e.g. Write binary search in Java)…" />
            <button class="btn-primary" id="btn-ai-send">Ask</button>
          </div>
        </div>
      `;
      const logEl = $('ai-log');
      aiChat.forEach((m) => {
        const div = document.createElement('div');
        div.className = `ai-msg ${m.role}`;
        div.innerHTML = formatAiText(m.text);
        if (m.role === 'bot') {
          const code = extractCodeBlock(m.text);
          if (code) {
            const btn = document.createElement('button');
            btn.className = 'btn-primary';
            btn.style.marginTop = '6px';
            btn.style.fontSize = '11px';
            btn.style.padding = '4px 9px';
            btn.textContent = `Apply to ${project.activeFile}`;
            btn.addEventListener('click', () => {
              project.files[project.activeFile] = code;
              syncEditorToActiveFile();
              scheduleSaveProject();
              showToast(`Applied AI code to ${project.activeFile}`);
            });
            div.appendChild(document.createElement('br'));
            div.appendChild(btn);
          }
        }
        logEl.appendChild(div);
      });
      logEl.scrollTop = logEl.scrollHeight;
      el.consoleContent.querySelectorAll('.ai-chip').forEach((c) => {
        c.addEventListener('click', () => {
          const mode = c.dataset.mode;
          if (mode === 'generate') {
            const req = prompt('What should RelaxKerno AI generate?');
            if (req) sendAI('generate', req);
          } else {
            sendAI(mode, '');
          }
        });
      });
      const go = () => {
        const inp = $('ai-prompt');
        const q = inp?.value.trim();
        if (!q) return;
        inp.value = '';
        sendAI('chat', q);
      };
      $('btn-ai-send').addEventListener('click', go);
      $('ai-prompt').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      return;
    }

    if (consoleTab === 'tests') {
      const wrap = document.createElement('div');
      wrap.className = 'tests-wrap';
      wrap.innerHTML = `
        <div class="tests-toolbar">
          <button class="btn-primary" id="btn-run-cases">▶ Run All Cases</button>
          <button class="btn-ghost" id="btn-add-case">+ Add Case</button>
        </div>
      `;
      project.cases.forEach((tc, idx) => {
        const r = tc.result;
        const card = document.createElement('div');
        card.className = 'case-card' + (r ? (r.passed ? ' pass' : ' fail') : '');
        card.innerHTML = `
          <div class="case-hdr">
            <span>Case #${idx + 1}</span>
            <div style="display:flex;gap:6px;align-items:center;">
              ${r ? `<span class="case-badge ${r.passed ? 'pass' : 'fail'}">${r.passed ? 'PASS' : r.status.toUpperCase()} · ${r.runMs || 0}ms</span>` : ''}
              <button class="link-btn" data-del="${idx}" style="color:var(--text-muted)">×</button>
            </div>
          </div>
          <div class="case-grid">
            <div><div class="field-label" style="margin-bottom:3px;">STDIN</div><textarea class="case-box" data-field="stdin" data-idx="${idx}">${escapeHtml(tc.stdin)}</textarea></div>
            <div><div class="field-label" style="margin-bottom:3px;">EXPECTED</div><textarea class="case-box" data-field="expected" data-idx="${idx}">${escapeHtml(tc.expected)}</textarea></div>
          </div>
          ${r ? `<div class="field-label">ACTUAL</div><div class="case-actual">${escapeHtml(r.actual || r.stderr || '(empty)')}</div>` : ''}
        `;
        wrap.appendChild(card);
      });
      el.consoleContent.innerHTML = '';
      el.consoleContent.appendChild(wrap);
      wrap.querySelectorAll('textarea').forEach((ta) => {
        ta.addEventListener('input', () => {
          project.cases[Number(ta.dataset.idx)][ta.dataset.field] = ta.value;
          scheduleSaveProject();
        });
      });
      wrap.querySelectorAll('[data-del]').forEach((b) => {
        b.addEventListener('click', () => { project.cases.splice(Number(b.dataset.del), 1); scheduleSaveProject(); renderConsole(); });
      });
      $('btn-add-case').addEventListener('click', () => { project.cases.push({ id: String(Date.now()), stdin: '', expected: '', result: null }); scheduleSaveProject(); renderConsole(); });
      $('btn-run-cases').addEventListener('click', runBatchCases);
      return;
    }

    if (consoleTab === 'history') {
      if (!project.history.length) { el.consoleContent.innerHTML = '<div class="empty-hint">No runs yet.</div>'; return; }
      el.consoleContent.innerHTML = project.history.map((h) => `
        <div class="history-item">
          <div><strong style="color:${h.ok ? 'var(--accent-run)' : 'var(--accent-error-soft)'}">${h.ok ? '✓' : '✕'} ${escapeHtml(h.entry)}</strong> <span style="color:var(--text-muted);">${escapeHtml(h.lang)} · ${escapeHtml(h.engine || '')}</span></div>
          <span style="font-family:var(--font-mono);color:var(--text-secondary)">${h.totalMs}ms${h.peakMemMb ? ` · ${h.peakMemMb}MB` : ''} · ${escapeHtml(h.time)}</span>
        </div>
      `).join('');
      return;
    }

    if (consoleTab === 'problems') {
      const diags = lastResult?.diagnostics || [];
      if (!diags.length) { el.consoleContent.innerHTML = '<div class="empty-hint" style="color:var(--accent-run)">No errors detected.</div>'; return; }
      el.consoleContent.innerHTML = '<div style="display:flex;justify-content:flex-end;margin-bottom:4px;"><button class="tab-action-btn" id="btn-view-raw-err">View Raw Compiler Output →</button></div>';
      $('btn-view-raw-err')?.addEventListener('click', () => { consoleTab = 'output'; renderConsole(); });
      diags.forEach((d, idx) => {
        const exp = explainCache[idx];
        const card = document.createElement('div');
        card.className = 'error-card';
        card.innerHTML = `
          <div class="error-card-hdr">
            <span class="error-msg">${escapeHtml(d.message)}</span>
            <span class="error-loc">${escapeHtml(d.file)}:${d.line}:${d.column || 1}</span>
          </div>
          ${d.snippet ? `<div class="error-snippet">${escapeHtml(d.snippet)}</div>` : ''}
          <div class="error-actions">
            <button class="btn-err-jump">Jump to line ${d.line}</button>
            <button class="btn-explain">Explain &amp; Fix</button>
            <button class="btn-ghost btn-ask-ai">Ask AI</button>
          </div>
          ${exp ? `
            <div class="explain-box">
              <div><strong>Why:</strong> ${escapeHtml(exp.explanation)}</div>
              <div><strong>Tip:</strong> ${escapeHtml(exp.tip)}</div>
              ${exp.patch ? '<button class="btn-primary btn-apply-fix" style="align-self:flex-start;">Apply 1-Click Fix</button>' : ''}
            </div>` : ''}
        `;
        card.querySelector('.btn-err-jump').addEventListener('click', () => jumpToLocation(d.file, d.line, d.column));
        card.querySelector('.btn-ask-ai').addEventListener('click', () => {
          consoleTab = 'ai';
          renderConsole();
          sendAI('fix', `Fix this error on line ${d.line}: ${d.message}`);
        });
        card.querySelector('.btn-explain').addEventListener('click', async () => {
          const r = await fetch('/api/explain', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: d.message, file: d.file, line: d.line, code: project.files[d.file] || '', language: project.language }),
          });
          if (r.ok) { explainCache[idx] = await r.json(); renderConsole(); }
        });
        const fixBtn = card.querySelector('.btn-apply-fix');
        if (fixBtn && exp?.patch) {
          fixBtn.addEventListener('click', () => {
            const lines = (project.files[d.file] || '').split('\n');
            if (lines[exp.patch.line - 1] !== undefined) {
              lines[exp.patch.line - 1] = exp.patch.replacement;
              project.files[d.file] = lines.join('\n');
              switchFile(d.file);
              syncEditorToActiveFile();
              scheduleSaveProject();
              showToast(`Fixed line ${exp.patch.line}`);
            }
          });
        }
        el.consoleContent.appendChild(card);
      });
      return;
    }

    // Output tab
    if (!lastResult) {
      el.consoleContent.innerHTML = `<div class="empty-hint">Ready to run! Click <strong>Run</strong> (<code>Ctrl+Enter</code>).<br>• JavaScript &amp; TypeScript run instantly in <strong>Browser Workers</strong>.<br>• Java 21 (multi-file, packages, virtual threads), C17, C++17 &amp; Python 3 run in isolated <strong>Cloud Sandboxes</strong> (or switch Python to <strong>Browser WASM Pyodide</strong>).</div>`;
      return;
    }
    const parts = [`<div class="stdout-cmd">$ ${escapeHtml(lastResult.engineLabel || project.language)} · ${escapeHtml(lastResult.mainClass || project.activeFile)}</div>`];
    if (lastResult._missingStdinHint) {
      parts.push(`<div class="stdin-hint-banner"><span>Heads up: this program reads from <strong>stdin</strong>, and your stdin box was empty.</span><button class="btn-ghost" id="btn-focus-stdin" style="padding:3px 9px;font-size:11px;">Fill stdin</button></div>`);
    }
    if (lastResult.notice) parts.push(`<div class="notice-banner">${escapeHtml(lastResult.notice)}</div>`);
    if (lastResult.stdout) parts.push(`<pre class="stdout-pre">${escapeHtml(lastResult.stdout)}</pre>`);
    if (lastResult.stderr) parts.push(`<pre class="stderr-pre">${escapeHtml(lastResult.stderr)}</pre>`);
    if (lastResult.stderr && /NoSuchElementException|EOFError|InputMismatchException/.test(lastResult.stderr)) {
      parts.push('<div class="notice-banner">Tip: Your program tried to read input from <strong>Standard Input (stdin)</strong>. Enter the expected input lines in the stdin box on the right and click Run again.</div>');
    }
    if (!lastResult.stdout && !lastResult.stderr) {
      parts.push('<div class="empty-hint">Program finished (exit 0) and produced no output.<br>Add <code>System.out.println(...)</code> / <code>print(...)</code> / <code>console.log(...)</code> to see output here.</div>');
    }
    const totalMs = (lastResult.compileMs || 0) + (lastResult.runMs || 0);
    parts.push(`<div class="stdout-footer">[Exit ${lastResult.exitCode ?? '?'} · ${totalMs}ms${lastResult.peakMemMb ? ` · Peak ${lastResult.peakMemMb} MB` : ''}]</div>`);
    el.consoleContent.innerHTML = parts.join('');
    $('btn-focus-stdin')?.addEventListener('click', () => el.stdinInput.focus());
  }

  // ===== LAYOUT, RESIZERS & MODALS =====
  function applyLayout() {
    el.sidebar.classList.toggle('hidden', !settings.sidebarOpen);
    el.resizerLeft.classList.toggle('hidden', !settings.sidebarOpen);
    el.railFiles.classList.toggle('active', settings.sidebarOpen);
    el.sidebar.style.width = `${settings.sidebarWidth}px`;

    const isRight = settings.panelDock === 'right';
    el.mainStack.classList.toggle('dock-right', isRight);
    el.mainStack.classList.toggle('panel-maximized', panelMaximized && settings.panelOpen);
    el.consolePanel.classList.toggle('hidden', !settings.panelOpen);
    el.resizerPanel.classList.toggle('hidden', !settings.panelOpen || panelMaximized);

    if (isRight) {
      el.consolePanel.style.width = `${settings.consoleWidth}px`;
      el.consolePanel.style.height = '';
      el.btnDockPanel.textContent = '⬓';
    } else {
      el.consolePanel.style.height = `${settings.panelHeight}px`;
      el.consolePanel.style.width = '';
      el.btnDockPanel.textContent = '◨';
    }
    el.btnMaxPanel.textContent = panelMaximized ? '⌄' : '⌃';
    if (editor) setTimeout(() => editor.layout(), 20);
  }

  function setupResizers() {
    el.resizerLeft.addEventListener('mousedown', (e) => {
      e.preventDefault();
      const sx = e.clientX, sw = el.sidebar.getBoundingClientRect().width;
      const move = (ev) => { settings.sidebarWidth = Math.max(155, Math.min(390, sw + (ev.clientX - sx))); el.sidebar.style.width = `${settings.sidebarWidth}px`; editor?.layout(); };
      const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); saveSettings(); };
      window.addEventListener('mousemove', move);
      window.addEventListener('mouseup', up);
    });
    el.resizerPanel.addEventListener('mousedown', (e) => {
      e.preventDefault();
      const isRight = settings.panelDock === 'right';
      const sp = isRight ? e.clientX : e.clientY;
      const rect = el.consolePanel.getBoundingClientRect();
      const ss = isRight ? rect.width : rect.height;
      const move = (ev) => {
        const d = sp - (isRight ? ev.clientX : ev.clientY);
        if (isRight) { settings.consoleWidth = Math.max(280, Math.min(760, ss + d)); el.consolePanel.style.width = `${settings.consoleWidth}px`; }
        else { settings.panelHeight = Math.max(130, Math.min(window.innerHeight - 160, ss + d)); el.consolePanel.style.height = `${settings.panelHeight}px`; }
        editor?.layout();
      };
      const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); saveSettings(); };
      window.addEventListener('mousemove', move);
      window.addEventListener('mouseup', up);
    });
  }

  // ===== SNAPSHOTS =====
  function saveSnapshot(label = 'Manual', silent = false) {
    const prev = project.snapshots[0];
    if (silent && prev && JSON.stringify(prev.files) === JSON.stringify(project.files)) return;
    project.snapshots.unshift({
      id: Date.now(), label, language: project.language, activeFile: project.activeFile,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      files: { ...project.files },
    });
    project.snapshots = project.snapshots.slice(0, 15);
    scheduleSaveProject();
    if (!silent) renderSnapshots();
  }

  function renderSnapshots() {
    if (!project.snapshots.length) { el.snapshotsList.innerHTML = '<div class="empty-hint">No snapshots yet.</div>'; return; }
    el.snapshotsList.innerHTML = '';
    for (const s of project.snapshots) {
      const row = document.createElement('div');
      row.className = 'snap-row';
      row.innerHTML = `<div><strong>${escapeHtml(s.label)}</strong><div style="color:var(--text-muted);font-size:10.5px;">${escapeHtml(s.time)} · ${Object.keys(s.files).length} file(s)</div></div><button class="btn-ghost">Restore</button>`;
      row.querySelector('button').addEventListener('click', () => {
        disposeModels();
        project.files = { ...s.files };
        project.activeFile = s.activeFile in project.files ? s.activeFile : Object.keys(project.files)[0];
        syncEditorToActiveFile();
        renderFileList();
        renderTabs();
        scheduleSaveProject();
        el.snapshotsModal.classList.add('hidden');
        showToast('Snapshot restored');
      });
      el.snapshotsList.appendChild(row);
    }
  }

  // ===== MULTI-PROJECT MANAGEMENT (IndexedDB) =====
  async function refreshProjectsModal() {
    projects = await idbGetAllProjects();
    if (!projects.some((p) => p.id === project.id)) projects.unshift(project);
    projects.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    el.projectsList.innerHTML = '';
    for (const p of projects) {
      const row = document.createElement('div');
      row.className = 'snap-row' + (p.id === project.id ? ' active-proj' : '');
      row.innerHTML = `
        <div><strong>${escapeHtml(p.name)}</strong><div style="color:var(--text-muted);font-size:10.5px;">${escapeHtml(LANG_META[p.language]?.label || p.language)} · ${Object.keys(p.files || {}).length} file(s)</div></div>
        <div class="snap-actions">
          ${p.id !== project.id ? '<button class="btn-primary btn-open">Open</button>' : '<span style="font-size:10.5px;color:var(--accent-run);align-self:center;padding-right:4px;">Active</span>'}
          <button class="btn-ghost btn-fork">Fork</button>
          ${projects.length > 1 ? '<button class="btn-ghost btn-del" style="color:var(--accent-error-soft);">Del</button>' : ''}
        </div>
      `;
      row.querySelector('.btn-open')?.addEventListener('click', () => switchProject(p));
      row.querySelector('.btn-fork').addEventListener('click', async () => {
        const copy = { ...JSON.parse(JSON.stringify(p)), id: 'proj-' + Date.now(), name: `${p.name} (Fork)`, updatedAt: Date.now() };
        await idbPutProject(copy);
        switchProject(copy);
        refreshProjectsModal();
      });
      row.querySelector('.btn-del')?.addEventListener('click', async () => {
        await idbDeleteProject(p.id);
        if (project.id === p.id) {
          const next = projects.find((x) => x.id !== p.id);
          if (next) switchProject(next);
        }
        refreshProjectsModal();
      });
      el.projectsList.appendChild(row);
    }
  }

  function switchProject(next) {
    disposeModels();
    project = { ...next, cases: next.cases || [], history: next.history || [], snapshots: next.snapshots || [] };
    settings.activeProjectId = project.id;
    saveSettings();
    el.stdinInput.value = project.stdin || '';
    syncEditorToActiveFile();
    renderFileList();
    renderTabs();
    renderTemplates();
    updateEngineUI();
    renderConsole();
    el.projectsModal.classList.add('hidden');
  }

  // ===== LIMITS & HEALTH MODAL =====
  async function openLimitsModal() {
    el.limitsModal.classList.remove('hidden');
    try {
      const r = await fetch('/api/health');
      healthCache = await r.json();
    } catch {}
    const h = healthCache;
    el.limitsBody.innerHTML = `
      <div class="limit-grid">
        <div class="limit-box"><strong>Browser Engines (Free, Instant)</strong>JS Worker (ES2023) + Step Visualizer<br>TypeScript 5.7.3 Compiler<br>Python WASM (Pyodide v0.27.4) + Tracer<br>Live HTML/CSS/JS Preview (iframe)</div>
        <div class="limit-box"><strong>Cloud Sandboxes (11 Languages)</strong>Java: JDK 17 (Judge0) + OpenJDK 21 (Wandbox)<br>C / C++17: GCC 14.1 · Python 3.13 · Node 22 · TS 5.6<br>Go 1.23 · Rust 1.85 · Kotlin 2.1 · C# · SQLite 3</div>
        <div class="limit-box"><strong>Real Resource Limits</strong>Max files: ${h?.limits?.maxFiles ?? 30} per run<br>Max source: ${h?.limits?.maxTotalSourceKb ?? 400} KB total<br>Cloud timeout: ${h?.limits?.maxCloudTimeoutSec ?? 25}s (Rate: ${h?.limits?.rateLimitPerMin ?? 30}/min)</div>
        <div class="limit-box"><strong>Storage, PWA &amp; AI</strong>Projects: Browser IndexedDB + Offline PWA<br>AI: ${escapeHtml(h?.ai?.provider || 'Pollinations Free AI + Built-in Rules')}<br>Zero user API keys required</div>
      </div>
      <div class="notice-banner">
        <strong>Honest Free-Tier Note:</strong> External Maven JARs (Gson, Jackson, Apache Commons, JUnit 5) are not preinstalled on free public execution sandboxes. Deploy the included <code>self-host/Dockerfile</code> if you ever need persistent custom JARs or interactive PTY WebSockets.
      </div>
    `;
  }

  // ===== SEARCH & COMMAND PALETTE =====
  function openSearch() {
    el.searchModal.classList.remove('hidden');
    el.searchInput.value = '';
    el.searchInput.focus();
    runGlobalSearch('');
  }

  function runGlobalSearch(q) {
    const query = q.trim().toLowerCase();
    if (!query) { el.searchResults.innerHTML = `<div class="empty-hint" style="padding:12px;">Type to search across ${Object.keys(project.files).length} file(s)…</div>`; return; }
    const hits = [];
    for (const [f, c] of Object.entries(project.files)) {
      c.split(/\r?\n/).forEach((ln, i) => {
        const col = ln.toLowerCase().indexOf(query);
        if (col >= 0) hits.push({ f, line: i + 1, col: col + 1, text: ln.trim().slice(0, 90) });
      });
    }
    el.searchResults.innerHTML = hits.length ? '' : '<div class="empty-hint" style="padding:12px;">No matches found.</div>';
    hits.slice(0, 50).forEach((h) => {
      const btn = document.createElement('button');
      btn.className = 'palette-item';
      btn.innerHTML = `<span>${escapeHtml(h.text)}</span><span class="palette-kbd">${escapeHtml(h.f)}:${h.line}</span>`;
      btn.addEventListener('click', () => { el.searchModal.classList.add('hidden'); jumpToLocation(h.f, h.line, h.col); });
      el.searchResults.appendChild(btn);
    });
  }

  function getCommands() {
    return [
      { label: 'Run Program', kbd: 'Ctrl+Enter', act: () => runCode() },
      { label: 'Stop Execution', kbd: '', act: () => stopExecution() },
      { label: 'Open DSA Practice Pack', kbd: '', act: () => openPracticeModal() },
      { label: 'Open Step-by-Step Visualizer (JS/Python)', kbd: '', act: () => { consoleTab = 'viz'; settings.panelOpen = true; applyLayout(); renderConsole(); } },
      { label: 'Open Live Web Preview (HTML/CSS/JS)', kbd: '', act: () => { previewHtml = buildWebPreviewDoc(); consoleTab = 'preview'; settings.panelOpen = true; applyLayout(); renderConsole(); } },
      { label: 'Format Active File', kbd: 'Shift+Alt+F', act: () => formatActiveFile() },
      { label: 'Open AI Assistant', kbd: '', act: () => { consoleTab = 'ai'; settings.panelOpen = true; applyLayout(); renderConsole(); } },
      { label: 'Open DSA Test Cases', kbd: '', act: () => { consoleTab = 'tests'; settings.panelOpen = true; applyLayout(); renderConsole(); } },
      { label: 'Toggle Split Editor', kbd: '', act: () => toggleSplitEditor() },
      { label: 'Toggle Explorer Sidebar', kbd: 'Ctrl+B', act: () => { settings.sidebarOpen = !settings.sidebarOpen; applyLayout(); saveSettings(); } },
      { label: 'Toggle Output Panel', kbd: 'Ctrl+J', act: () => { settings.panelOpen = !settings.panelOpen; applyLayout(); saveSettings(); } },
      { label: 'Move Panel Bottom / Right', kbd: '', act: () => el.btnDockPanel.click() },
      { label: 'Toggle Fullscreen', kbd: '', act: () => el.btnFullscreen.click() },
      { label: 'Manage Saved Projects', kbd: '', act: () => { refreshProjectsModal(); el.projectsModal.classList.remove('hidden'); } },
      { label: 'Search Across Files', kbd: 'Ctrl+Shift+F', act: () => openSearch() },
      { label: 'Runtime Engines & Sandbox Limits', kbd: '', act: () => openLimitsModal() },
      { label: 'Share Link', kbd: '', act: () => el.btnShareLink.click() },
      { label: 'Export Project .zip', kbd: '', act: () => el.btnExportZip.click() },
      { label: 'Theme: Obsidian Dark', kbd: '', act: () => applyTheme('dark') },
      { label: 'Theme: Dracula', kbd: '', act: () => applyTheme('dracula') },
      { label: 'Theme: Tokyo Night', kbd: '', act: () => applyTheme('tokyo') },
      { label: 'Theme: Crisp Light', kbd: '', act: () => applyTheme('light') },
    ];
  }

  function openPalette() {
    el.paletteModal.classList.remove('hidden');
    el.paletteInput.value = '';
    paletteIdx = 0;
    renderPalette('');
    el.paletteInput.focus();
  }

  function renderPalette(q) {
    const query = q.trim().toLowerCase();
    paletteFiltered = getCommands().filter((c) => c.label.toLowerCase().includes(query));
    paletteIdx = Math.min(paletteIdx, Math.max(0, paletteFiltered.length - 1));
    el.paletteList.innerHTML = '';
    paletteFiltered.forEach((cmd, idx) => {
      const btn = document.createElement('button');
      btn.className = 'palette-item' + (idx === paletteIdx ? ' selected' : '');
      btn.innerHTML = `<span>${escapeHtml(cmd.label)}</span>${cmd.kbd ? `<span class="palette-kbd">${cmd.kbd}</span>` : ''}`;
      btn.addEventListener('click', () => { el.paletteModal.classList.add('hidden'); cmd.act(); });
      el.paletteList.appendChild(btn);
    });
  }

  // ===== IMPORT / EXPORT =====
  async function exportZip() {
    persistActiveBuffer();
    if (window.JSZip) {
      const zip = new window.JSZip();
      for (const [k, v] of Object.entries(project.files)) zip.file(k, v);
      const blob = await zip.generateAsync({ type: 'blob' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${project.name.replace(/[^a-zA-Z0-9_-]/g, '_') || 'relaxkerno'}.zip`;
      a.click();
      URL.revokeObjectURL(a.href);
    } else downloadActiveFile();
  }

  function downloadActiveFile() {
    persistActiveBuffer();
    const blob = new Blob([project.files[project.activeFile] || ''], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = project.activeFile.split('/').pop();
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function importFiles(fileList) {
    for (const file of fileList) {
      if (file.name.toLowerCase().endsWith('.zip') && window.JSZip) {
        const zip = await window.JSZip.loadAsync(file);
        for (const entry of Object.values(zip.files)) {
          if (!entry.dir) project.files[entry.name.replace(/^\/+/, '')] = await entry.async('string');
        }
      } else {
        project.files[file.name] = await file.text();
        project.activeFile = file.name;
        const detected = detectLanguageFromFile(file.name);
        if (detected) project.language = detected;
      }
    }
    syncEditorToActiveFile();
    renderFileList();
    renderTabs();
    renderTemplates();
    updateEngineUI();
    scheduleSaveProject();
    showToast('Imported files');
  }

  // ===== EVENT WIRING =====
  el.btnRun.addEventListener('click', runCode);
  el.btnStop.addEventListener('click', stopExecution);
  el.btnRestart.addEventListener('click', () => { stopExecution(); setTimeout(runCode, 60); });
  el.btnFormat.addEventListener('click', formatActiveFile);
  el.btnDownload.addEventListener('click', downloadActiveFile);
  el.btnExportZip.addEventListener('click', exportZip);
  el.btnUndo.addEventListener('click', () => editor?.trigger('toolbar', 'undo', null));
  el.btnRedo.addEventListener('click', () => editor?.trigger('toolbar', 'redo', null));
  el.btnFind.addEventListener('click', () => editor?.trigger('toolbar', 'editor.action.startFindReplaceAction', null));
  el.btnCopyInline.addEventListener('click', () => { persistActiveBuffer(); navigator.clipboard?.writeText(project.files[project.activeFile] || ''); showToast('Copied file'); });
  // ===== OPTIONAL SUPABASE CLOUD SYNC & SHORT LINKS =====
  async function loadCloudConfig() {
    if (cloudConfig) return cloudConfig;
    try {
      const r = await fetch('/api/config');
      cloudConfig = await r.json();
    } catch {
      cloudConfig = { ok: false, cloudEnabled: false };
    }
    return cloudConfig;
  }

  function loadSupabaseScript() {
    if (window.supabase?.createClient) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.1/dist/umd/supabase.min.js';
      s.onload = resolve;
      s.onerror = () => reject(new Error('Failed to load Supabase client'));
      document.head.appendChild(s);
    });
  }

  async function ensureSupabase() {
    if (sbClient) return sbClient;
    const cfg = await loadCloudConfig();
    if (!cfg.cloudEnabled || !cfg.supabaseUrl || !cfg.supabaseKey) return null;
    await loadSupabaseScript();
    sbClient = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey);
    const { data } = await sbClient.auth.getSession();
    sbSession = data?.session || null;
    sbUser = sbSession?.user || null;
    sbClient.auth.onAuthStateChange((_ev, session) => {
      sbSession = session || null;
      sbUser = session?.user || null;
    });
    return sbClient;
  }

  async function pushProjectToCloud(proj = project) {
    const sb = await ensureSupabase();
    if (!sb || !sbUser) throw new Error('Sign in first to sync projects.');
    const { error } = await sb.from('rk_projects').upsert({
      id: proj.id,
      user_id: sbUser.id,
      name: proj.name || 'Untitled Project',
      language: proj.language,
      active_file: proj.activeFile,
      files: proj.files,
      stdin: proj.stdin || '',
      cases: Array.isArray(proj.cases) ? proj.cases.map(({ id, stdin, expected }) => ({ id, stdin, expected })) : [],
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id,id' });
    if (error) throw error;
  }

  async function pullProjectsFromCloud() {
    const sb = await ensureSupabase();
    if (!sb || !sbUser) throw new Error('Sign in first to pull cloud projects.');
    const { data, error } = await sb.from('rk_projects')
      .select('id,name,language,active_file,files,stdin,cases,updated_at')
      .order('updated_at', { ascending: false })
      .limit(50);
    if (error) throw error;
    for (const row of data || []) {
      const merged = {
        id: row.id,
        name: row.name,
        language: LANG_META[row.language] ? row.language : 'java',
        activeFile: row.active_file && row.files?.[row.active_file] !== undefined ? row.active_file : Object.keys(row.files || {})[0],
        files: row.files || {},
        stdin: row.stdin || '',
        cases: Array.isArray(row.cases) ? row.cases.map((c) => ({ ...c, result: null })) : [],
        history: [],
        snapshots: [],
        updatedAt: new Date(row.updated_at).getTime() || Date.now(),
      };
      await idbPutProject(merged);
    }
    return (data || []).length;
  }

  async function openAccountModal(statusMsg = '') {
    el.accountModal.classList.remove('hidden');
    el.accountBody.innerHTML = '<div class="empty-hint">Connecting to cloud sync…</div>';
    let sb = null;
    try {
      sb = await ensureSupabase();
    } catch (e) {
      el.accountBody.innerHTML = `<div class="notice-banner">Cloud sync unavailable: ${escapeHtml(e.message)}. Local IndexedDB saving still works offline.</div>`;
      return;
    }
    if (!sb) {
      el.accountBody.innerHTML = '<div class="notice-banner">Cloud sync is not configured yet on this deployment. Guest IndexedDB mode works normally.</div>';
      return;
    }
    if (sbUser) {
      el.accountBody.innerHTML = `
        <div class="snap-row active-proj">
          <div>
            <strong>${escapeHtml(sbUser.email || 'Signed in')}</strong>
            <div style="color:var(--text-muted);font-size:10.5px;">Cloud Sync connected (Supabase Postgres + RLS)</div>
          </div>
          <button class="btn-ghost" id="btn-acc-signout">Sign Out</button>
        </div>
        ${statusMsg ? `<div class="notice-banner">${escapeHtml(statusMsg)}</div>` : ''}
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn-primary" id="btn-acc-push">↑ Push Current Project</button>
          <button class="btn-ghost" id="btn-acc-pull">↓ Pull Cloud Projects</button>
        </div>
        <div class="empty-hint">Only you can read or modify your synced projects (enforced by Row-Level Security). Short <code>/s/</code> share links are public only to people who have the random link.</div>
      `;
      $('btn-acc-signout').addEventListener('click', async () => {
        await sb.auth.signOut();
        sbUser = null; sbSession = null;
        openAccountModal('Signed out.');
      });
      $('btn-acc-push').addEventListener('click', async () => {
        try {
          persistActiveBuffer();
          await pushProjectToCloud(project);
          openAccountModal(`Synced "${project.name}" to cloud!`);
        } catch (e) { openAccountModal(`Push failed: ${e.message}`); }
      });
      $('btn-acc-pull').addEventListener('click', async () => {
        try {
          const cnt = await pullProjectsFromCloud();
          openAccountModal(`Pulled ${cnt} cloud project(s) into Saved Projects!`);
        } catch (e) { openAccountModal(`Pull failed: ${e.message}`); }
      });
      return;
    }

    el.accountBody.innerHTML = `
      ${statusMsg ? `<div class="notice-banner">${escapeHtml(statusMsg)}</div>` : ''}
      <div class="field-group">
        <label class="field-label" for="acc-email">EMAIL</label>
        <input class="field-input" id="acc-email" type="email" placeholder="you@example.com" />
      </div>
      <div class="field-group">
        <label class="field-label" for="acc-pass">PASSWORD (leave blank for Magic Link)</label>
        <input class="field-input" id="acc-pass" type="password" placeholder="••••••••" />
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn-primary" id="btn-acc-signin">Sign In</button>
        <button class="btn-ghost" id="btn-acc-signup">Create Account</button>
        <button class="btn-ghost" id="btn-acc-magic">Send Magic Link</button>
      </div>
      <div class="empty-hint">Free optional sync across devices. You can keep coding as a guest anytime — IndexedDB saves automatically.</div>
    `;
    const getVals = () => ({ email: $('acc-email').value.trim(), password: $('acc-pass').value });
    $('btn-acc-signin').addEventListener('click', async () => {
      const { email, password } = getVals();
      if (!email || !password) return openAccountModal('Enter both email and password (or click Send Magic Link).');
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) return openAccountModal(error.message);
      sbSession = data.session; sbUser = data.user;
      openAccountModal('Signed in! Click Push or Pull to sync.');
    });
    $('btn-acc-signup').addEventListener('click', async () => {
      const { email, password } = getVals();
      if (!email || password.length < 6) return openAccountModal('Use a valid email and password (6+ characters).');
      const { data, error } = await sb.auth.signUp({ email, password });
      if (error) return openAccountModal(error.message);
      if (data.session) { sbSession = data.session; sbUser = data.user; openAccountModal('Account created & signed in!'); }
      else openAccountModal('Account created! Check your email to confirm, then sign in.');
    });
    $('btn-acc-magic').addEventListener('click', async () => {
      const { email } = getVals();
      if (!email) return openAccountModal('Enter your email address first.');
      const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
      if (error) return openAccountModal(error.message);
      openAccountModal('Magic link sent! Check your inbox.');
    });
  }

  el.btnShareLink.addEventListener('click', async () => {
    persistActiveBuffer();
    const hash = encodeShareHash({ language: project.language, files: project.files, activeFile: project.activeFile, stdin: project.stdin });
    const fallbackUrl = location.origin + location.pathname + hash;
    el.shareUrlBox.value = fallbackUrl;
    el.shareEmbedBox.value = `<iframe src="${fallbackUrl}" width="100%" height="560" style="border:1px solid #262e40;border-radius:10px;" allow="clipboard-write" title="RelaxKerno IDE"></iframe>`;
    el.shareStatusTag.textContent = 'Creating short link…';
    el.shareModal.classList.remove('hidden');

    try {
      const headers = { 'Content-Type': 'application/json' };
      if (sbSession?.access_token) headers.Authorization = `Bearer ${sbSession.access_token}`;
      const r = await fetch('/api/share', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: project.name,
          language: project.language,
          entryFile: project.activeFile,
          files: project.files,
          stdin: project.stdin,
        }),
      });
      const d = await r.json();
      if (r.ok && d.ok && d.url) {
        el.shareUrlBox.value = d.url;
        el.shareEmbedBox.value = `<iframe src="${d.url}" width="100%" height="560" style="border:1px solid #262e40;border-radius:10px;" allow="clipboard-write" title="RelaxKerno IDE"></iframe>`;
        el.shareStatusTag.textContent = 'Short link ready!';
        history.replaceState(null, '', `/s/${d.id}`);
        return;
      }
      el.shareStatusTag.textContent = 'Offline hash link';
    } catch {
      el.shareStatusTag.textContent = 'Offline hash link';
    }
  });
  $('account-close').addEventListener('click', () => el.accountModal.classList.add('hidden'));
  el.accountModal.addEventListener('click', (e) => { if (e.target === el.accountModal) el.accountModal.classList.add('hidden'); });
  $('rail-account').addEventListener('click', () => openAccountModal());
  $('share-close').addEventListener('click', () => el.shareModal.classList.add('hidden'));
  el.shareModal.addEventListener('click', (e) => { if (e.target === el.shareModal) el.shareModal.classList.add('hidden'); });
  $('btn-copy-share-url').addEventListener('click', () => { navigator.clipboard?.writeText(el.shareUrlBox.value); showToast('Share link copied!'); });
  $('btn-copy-embed').addEventListener('click', () => { navigator.clipboard?.writeText(el.shareEmbedBox.value); showToast('Embed iframe copied!'); });
  $('practice-close').addEventListener('click', () => el.practiceModal.classList.add('hidden'));
  el.practiceModal.addEventListener('click', (e) => { if (e.target === el.practiceModal) el.practiceModal.classList.add('hidden'); });

  el.langSelect.addEventListener('change', () => {
    project.language = el.langSelect.value;
    const tpls = TEMPLATES[project.language];
    if (tpls) loadTemplate(Object.values(tpls)[0]);
    renderTemplates();
    updateEngineUI();
    renderConsole();
  });

  el.engineSelect.addEventListener('change', () => {
    settings.engineMode = el.engineSelect.value;
    saveSettings();
    updateEngineUI();
    showToast(`Engine: ${resolveEngine().label}`);
  });

  el.stdinInput.addEventListener('input', () => { project.stdin = el.stdinInput.value; scheduleSaveProject(); });

  el.btnNewFile.addEventListener('click', () => {
    const ext = LANG_META[project.language]?.ext || '.java';
    const raw = prompt(`New file path (e.g. com/demo/Util${ext}):`, `Helper${ext}`);
    if (!raw) return;
    let name = raw.trim().replace(/\\/g, '/').replace(/^\/+/, '').replace(/\.\./g, '');
    if (!name.includes('.')) name += ext;
    if (!(name in project.files)) {
      const cls = name.split('/').pop().replace(/\.[^.]+$/, '');
      const pkg = name.includes('/') ? `package ${name.split('/').slice(0, -1).join('.')};\n\n` : '';
      project.files[name] = name.endsWith('.java') ? `${pkg}public class ${cls} {\n    public static String hello() { return "Hello from ${cls}!"; }\n}\n` : '';
    }
    switchFile(name);
  });

  el.fileImportInput.addEventListener('change', (e) => { if (e.target.files?.length) importFiles(e.target.files); e.target.value = ''; });
  el.editorHost.addEventListener('dragover', (e) => { e.preventDefault(); el.dropOverlay.classList.remove('hidden'); });
  el.editorHost.addEventListener('dragleave', () => el.dropOverlay.classList.add('hidden'));
  el.editorHost.addEventListener('drop', (e) => { e.preventDefault(); el.dropOverlay.classList.add('hidden'); if (e.dataTransfer?.files?.length) importFiles(e.dataTransfer.files); });

  el.btnClearOut.addEventListener('click', () => { lastResult = null; explainCache = {}; clearMarkers(); el.runSummary.className = 'run-summary'; el.runSummaryText.textContent = 'Ready'; el.runSummaryMetrics.textContent = '—'; renderConsole(); });
  document.querySelectorAll('.console-tab').forEach((btn) => btn.addEventListener('click', () => { consoleTab = btn.dataset.tab; renderConsole(); }));

  el.railFiles.addEventListener('click', () => { settings.sidebarOpen = !settings.sidebarOpen; applyLayout(); saveSettings(); });
  $('rail-search').addEventListener('click', openSearch);
  $('rail-ai').addEventListener('click', () => { consoleTab = 'ai'; settings.panelOpen = true; applyLayout(); renderConsole(); saveSettings(); });
  $('rail-tests').addEventListener('click', () => { consoleTab = 'tests'; settings.panelOpen = true; applyLayout(); renderConsole(); saveSettings(); });
  $('rail-practice').addEventListener('click', openPracticeModal);
  $('rail-history').addEventListener('click', () => { consoleTab = 'history'; settings.panelOpen = true; applyLayout(); renderConsole(); saveSettings(); });
  $('rail-snapshots').addEventListener('click', () => { renderSnapshots(); el.snapshotsModal.classList.remove('hidden'); });
  $('rail-limits').addEventListener('click', openLimitsModal);
  $('rail-settings').addEventListener('click', () => el.settingsModal.classList.remove('hidden'));
  el.enginePill.addEventListener('click', openLimitsModal);
  el.runtimeCard.addEventListener('click', openLimitsModal);

  el.btnToggleSidebar.addEventListener('click', () => { settings.sidebarOpen = !settings.sidebarOpen; applyLayout(); saveSettings(); });
  el.btnTogglePanel.addEventListener('click', () => { settings.panelOpen = !settings.panelOpen; if (!settings.panelOpen) panelMaximized = false; applyLayout(); saveSettings(); });
  el.btnClosePanel.addEventListener('click', () => { settings.panelOpen = false; panelMaximized = false; applyLayout(); saveSettings(); });
  el.btnDockPanel.addEventListener('click', () => { panelMaximized = false; settings.panelDock = settings.panelDock === 'right' ? 'bottom' : 'right'; settings.panelOpen = true; applyLayout(); saveSettings(); });
  el.btnMaxPanel.addEventListener('click', () => { panelMaximized = !panelMaximized; applyLayout(); });
  el.btnFullscreen.addEventListener('click', () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  });

  el.btnSplitEditor.addEventListener('click', () => toggleSplitEditor());
  el.btnCloseSplit.addEventListener('click', () => toggleSplitEditor(false));
  el.secondarySelect.addEventListener('change', () => { secondaryFile = el.secondarySelect.value; if (editor2 && window.monaco) editor2.setModel(ensureModel(secondaryFile)); });

  el.btnProjects.addEventListener('click', () => { refreshProjectsModal(); el.projectsModal.classList.remove('hidden'); });
  $('projects-close').addEventListener('click', () => el.projectsModal.classList.add('hidden'));
  el.projectsModal.addEventListener('click', (e) => { if (e.target === el.projectsModal) el.projectsModal.classList.add('hidden'); });
  $('btn-create-project').addEventListener('click', async () => {
    const name = el.newProjectName.value.trim() || `Project ${projects.length + 1}`;
    const lang = project.language;
    const tpl = Object.values(TEMPLATES[lang] || TEMPLATES.java)[0];
    const next = { id: 'proj-' + Date.now(), name, language: lang, files: { ...tpl.files }, activeFile: tpl.entry, stdin: tpl.stdin, cases: [], history: [], snapshots: [], updatedAt: Date.now() };
    await idbPutProject(next);
    el.newProjectName.value = '';
    switchProject(next);
  });

  $('settings-close').addEventListener('click', () => el.settingsModal.classList.add('hidden'));
  $('settings-done').addEventListener('click', () => el.settingsModal.classList.add('hidden'));
  el.settingsModal.addEventListener('click', (e) => { if (e.target === el.settingsModal) el.settingsModal.classList.add('hidden'); });
  document.querySelectorAll('.theme-chip').forEach((b) => b.addEventListener('click', () => applyTheme(b.dataset.themeChoice)));
  el.fontSlider.addEventListener('input', () => { settings.fontSize = Number(el.fontSlider.value); applyEditorOptions(); saveSettings(); });
  el.timeoutSelect.addEventListener('change', () => { settings.timeoutSec = Number(el.timeoutSelect.value) || 20; saveSettings(); updateEngineUI(); });
  el.wrapChk.addEventListener('change', () => { settings.wordWrap = el.wrapChk.checked; applyEditorOptions(); saveSettings(); });
  el.minimapChk.addEventListener('change', () => { settings.minimap = el.minimapChk.checked; applyEditorOptions(); saveSettings(); });

  $('limits-close').addEventListener('click', () => el.limitsModal.classList.add('hidden'));
  el.limitsModal.addEventListener('click', (e) => { if (e.target === el.limitsModal) el.limitsModal.classList.add('hidden'); });

  el.btnCmdPalette.addEventListener('click', openPalette);
  el.paletteModal.addEventListener('click', (e) => { if (e.target === el.paletteModal) el.paletteModal.classList.add('hidden'); });
  el.paletteInput.addEventListener('input', () => { paletteIdx = 0; renderPalette(el.paletteInput.value); });
  el.paletteInput.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); paletteIdx = Math.min(paletteFiltered.length - 1, paletteIdx + 1); renderPalette(el.paletteInput.value); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); paletteIdx = Math.max(0, paletteIdx - 1); renderPalette(el.paletteInput.value); }
    else if (e.key === 'Enter' && paletteFiltered[paletteIdx]) { e.preventDefault(); el.paletteModal.classList.add('hidden'); paletteFiltered[paletteIdx].act(); }
    else if (e.key === 'Escape') el.paletteModal.classList.add('hidden');
  });

  el.searchModal.addEventListener('click', (e) => { if (e.target === el.searchModal) el.searchModal.classList.add('hidden'); });
  $('search-close').addEventListener('click', () => el.searchModal.classList.add('hidden'));
  el.searchInput.addEventListener('input', () => runGlobalSearch(el.searchInput.value));

  el.snapshotsModal.addEventListener('click', (e) => { if (e.target === el.snapshotsModal) el.snapshotsModal.classList.add('hidden'); });
  $('snapshots-close').addEventListener('click', () => el.snapshotsModal.classList.add('hidden'));
  $('btn-save-snapshot').addEventListener('click', () => saveSnapshot('Manual Snapshot', false));
  $('btn-clear-snapshots').addEventListener('click', () => { project.snapshots = []; scheduleSaveProject(); renderSnapshots(); });

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runCode(); }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'p') { e.preventDefault(); openPalette(); }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'f') { e.preventDefault(); openSearch(); }
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'b') { e.preventDefault(); settings.sidebarOpen = !settings.sidebarOpen; applyLayout(); saveSettings(); }
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key.toLowerCase() === 'j' || e.key === '`')) { e.preventDefault(); settings.panelOpen = !settings.panelOpen; applyLayout(); saveSettings(); }
    if (e.shiftKey && e.altKey && e.key.toLowerCase() === 'f') { e.preventDefault(); formatActiveFile(); }
    if (e.key === 'Escape') {
      el.paletteModal.classList.add('hidden');
      el.searchModal.classList.add('hidden');
    }
  });

  // ===== BOOT =====
  async function boot() {
    applyTheme(settings.theme);
    applyEditorOptions();
    applyLayout();
    setupResizers();

    const shortMatch = new URLSearchParams(location.search).get('s') || (location.pathname.match(/^\/s\/([A-Za-z0-9]{6,16})$/) || [])[1];
    let loadedShort = null;
    if (shortMatch) {
      try {
        const sr = await fetch(`/api/share?id=${encodeURIComponent(shortMatch)}`);
        const sd = await sr.json();
        if (sr.ok && sd.ok && sd.snippet?.files) loadedShort = sd.snippet;
      } catch {}
    }

    const shared = loadedShort || decodeShareHash();
    if (shared) {
      project = {
        ...project,
        id: 'shared-' + (shared.id || Date.now()),
        name: shared.title || 'Shared Snippet',
        language: LANG_META[shared.language] ? shared.language : 'java',
        files: shared.files,
        activeFile: shared.activeFile && (shared.activeFile in shared.files) ? shared.activeFile : Object.keys(shared.files)[0],
        stdin: typeof shared.stdin === 'string' ? shared.stdin : '',
        updatedAt: Date.now(),
      };
      await idbPutProject(project);
    } else {
      projects = await idbGetAllProjects();
      const found = projects.find((p) => p.id === settings.activeProjectId) || projects[0];
      if (found && found.files && Object.keys(found.files).length) {
        project = { ...project, ...found };
      } else {
        await idbPutProject(project);
      }
    }

    if (window.innerWidth <= 760) settings.sidebarOpen = false;
    el.stdinInput.value = project.stdin || '';
    renderFileList();
    renderTabs();
    renderTemplates();
    updateEngineUI();
    renderConsole();
    applyLayout();
    initMonaco();

    // Non-blocking health check + PWA service worker registration
    fetch('/api/health').then((r) => r.json()).then((d) => { healthCache = d; }).catch(() => {});
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  boot();
})();
