// Built-in deterministic error explainer + 1-click patcher, plus optional free Pollinations AI gateway.

export function ruleBasedExplain({ message = '', file = 'Main.java', line = 1, code = '', language = 'java' }) {
  const msg = String(message);
  const lines = String(code || '').split(/\r?\n/);
  const srcLine = lines[Math.max(0, line - 1)] || '';

  if (/';' expected/.test(msg)) {
    return {
      source: 'built-in',
      explanation: `Missing semicolon at the end of line ${line}. Java requires ';' to terminate statements.`,
      tip: 'Add a semicolon at the end of the statement.',
      patch: srcLine.trim() && !srcLine.trim().endsWith(';') ? { line, replacement: srcLine.replace(/\s*$/, ';') } : null,
    };
  }
  if (/cannot find symbol/.test(msg)) {
    const sym = (msg.match(/variable|method|class\s+(\w+)/) || [])[1] || 'symbol';
    return {
      source: 'built-in',
      explanation: `The compiler could not find "${sym}" on line ${line}. Either it is misspelled, out of scope, or missing an import.`,
      tip: 'Check spelling/capitalization, declare the variable before use, or add the required import statement.',
      patch: null,
    };
  }
  if (/class .* is public, should be declared in a file named/.test(msg)) {
    return {
      source: 'built-in',
      explanation: 'In Java, a public top-level class name must match its filename exactly (case-sensitive).',
      tip: 'Rename the file to match the class name, or remove the "public" modifier from the class.',
      patch: { line, replacement: srcLine.replace(/\bpublic\s+(class|record|interface|enum)\b/, '$1') },
    };
  }
  if (/incompatible types/.test(msg)) {
    return {
      source: 'built-in',
      explanation: `Type mismatch on line ${line}: the expression value cannot be assigned to the target type without conversion or casting.`,
      tip: 'Verify variable types, use Integer.parseInt()/String.valueOf() for String conversions, or add an explicit cast if intentional.',
      patch: null,
    };
  }
  if (/NullPointerException/.test(msg)) {
    return {
      source: 'built-in',
      explanation: `Your code called a method or read a field on a null reference around line ${line}.`,
      tip: 'Check that objects are initialized before use, or guard with `if (obj != null)`.',
      patch: null,
    };
  }
  if (/ArrayIndexOutOfBoundsException|IndexOutOfBoundsException/.test(msg)) {
    return {
      source: 'built-in',
      explanation: 'An array or List index was outside the valid range [0, length - 1].',
      tip: 'Check loop conditions (use `< arr.length`, not `<= arr.length`).',
      patch: /<=\s*[\w.]+\.length/.test(srcLine)
        ? { line, replacement: srcLine.replace(/<=\s*([\w.]+\.length)/, '< $1') }
        : null,
    };
  }
  if (/NoSuchElementException/.test(msg)) {
    return {
      source: 'built-in',
      explanation: 'Scanner tried to read input from stdin, but no more lines/tokens were provided.',
      tip: 'Provide enough lines in Standard Input (stdin) or check `sc.hasNextLine()` before reading.',
      patch: null,
    };
  }
  if (/package (com\.google\.gson|com\.fasterxml\.jackson|org\.apache\.commons|org\.junit) does not exist/.test(msg)) {
    return {
      source: 'built-in',
      explanation: 'External Maven JARs (Gson, Jackson, Apache Commons, JUnit 5) are not preinstalled on the public free cloud sandbox.',
      tip: 'Use JDK standard library equivalents on the free tier, or deploy the included `self-host/Dockerfile` container with all JARs bundled.',
      patch: null,
    };
  }
  if (language === 'python' && /IndentationError/.test(msg)) {
    return {
      source: 'built-in',
      explanation: 'Python uses indentation to define code blocks. A line has inconsistent spaces or tabs.',
      tip: 'Use 4 spaces consistently for each indentation level.',
      patch: null,
    };
  }
  if (language === 'python' && /EOFError/.test(msg)) {
    return {
      source: 'built-in',
      explanation: '`input()` reached the end of stdin because no input was supplied.',
      tip: 'Add lines in Standard Input (stdin) or wrap `input()` in `try/except EOFError`.',
      patch: null,
    };
  }
  if ((language === 'c' || language === 'cpp') && /expected ';'/.test(msg)) {
    return {
      source: 'built-in',
      explanation: `Missing semicolon around line ${line}.`,
      tip: 'Add `;` at the end of the preceding statement.',
      patch: srcLine.trim() && !srcLine.trim().endsWith(';') ? { line, replacement: srcLine.replace(/\s*$/, ';') } : null,
    };
  }
  if (/SyntaxError|TypeError|ReferenceError/.test(msg)) {
    return {
      source: 'built-in',
      explanation: `${msg} on line ${line} of ${file}.`,
      tip: 'Inspect the highlighted line and verify variable names, brackets, quotes, and types.',
      patch: null,
    };
  }
  return {
    source: 'built-in',
    explanation: `Error in ${file} at line ${line}: ${msg}`,
    tip: 'Click "Ask AI Assistant" for a deeper explanation and corrected code suggestion.',
    patch: null,
  };
}

export async function askFreeAI(messages, { timeoutMs = 18_000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch('https://text.pollinations.ai/openai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: 'openai',
        messages,
        temperature: 0.25,
      }),
    });
    if (!res.ok) throw new Error(`AI service HTTP ${res.status}`);
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) throw new Error('AI service returned an empty response.');
    return String(content);
  } finally {
    clearTimeout(timer);
  }
}
