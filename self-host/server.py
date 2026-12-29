"""
Kerno — Full Multi-Language Compiler & Interactive Runner Backend

Features:
  - Languages: Java (21/17), Python 3, C++17, C17, Node.js (auto-detected)
  - Unrestricted personal testing (no brittle regex blocklist)
  - Auto public-class rename & full `package` declaration support for Java
  - Pre-installed JAR classpath support (LIBS_DIR: Gson, Jackson, Commons, JUnit 5, google-java-format)
  - Peak RAM profiling (via psutil process monitor / resource fallback)
  - Batch DSA Test Case Runner (POST /run-cases) — compiles once, executes N cases
  - One-click JUnit 5 Test Runner (POST /run-tests)
  - Auto-Formatter (POST /format) — uses google-java-format JAR or smart fallback
  - Smart Error Explainer & 1-click Patcher (POST /explain) — built-in rules + optional LLM key
  - Live Interactive WebSocket Terminal (WS /ws/terminal) — real-time stdin/stdout!

SECURITY NOTE:
  Executes code directly on the host/Colab runtime (protected by optional X-API-Token).
  For public multi-user production hosting, deploy behind Docker + nsjail/gVisor or Judge0/Piston.
"""

from __future__ import annotations

import asyncio
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
from pathlib import Path
from typing import Dict, List, Optional, Tuple

from fastapi import FastAPI, Header, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

try:
    import psutil
except ImportError:
    psutil = None

API_TOKEN = os.environ.get("Kerno_TOKEN", "").strip()
DEFAULT_MAX_HEAP = os.environ.get("Kerno_MAX_HEAP", "512m").strip() or "512m"
LIBS_DIR = os.environ.get(
    "Kerno_LIBS_DIR",
    str(Path(__file__).resolve().parent.parent / "libs"),
).strip()
MAX_OUTPUT_BYTES = 2 * 1024 * 1024  # 2 MB cap
MAX_FILE_BYTES = 512 * 1024         # 512 KB per file
MAX_FILES = 50
DEFAULT_TIMEOUT = 30
MAX_TIMEOUT = 300

SAFE_FILENAME_RE = re.compile(r"^[A-Za-z_][A-Za-z0-9_.\-]*$")
PACKAGE_RE = re.compile(r"^\s*package\s+([A-Za-z_][A-Za-z0-9_.]*)\s*;", re.MULTILINE)
PUBLIC_CLASS_RE = re.compile(
    r"\bpublic\s+(?:final\s+|abstract\s+|sealed\s+|non-sealed\s+)*(?:class|interface|enum|record)\s+([A-Za-z_][A-Za-z0-9_]*)"
)
ANY_CLASS_RE = re.compile(r"\b(?:class|record)\s+([A-Za-z_][A-Za-z0-9_]*)")
MAIN_METHOD_RE = re.compile(r"\b(?:public\s+)?(?:static\s+)?void\s+main\s*\(")
JAVAC_ERROR_RE = re.compile(r"^([^:\n]+):(\d+):\s*(?:error|warning):\s*(.+)$")
GCC_ERROR_RE = re.compile(r"^([^:\n]+):(\d+):(\d+):\s*(?:fatal )?error:\s*(.+)$")

SUPPORTED_LANGS = ("java", "python", "cpp", "c", "javascript")

app = FastAPI(title="Kerno Compiler API", version="3.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

_run_lock = threading.Semaphore(4)
_start_time = time.time()


# ===== MODELS =====
class RunRequest(BaseModel):
    files: Dict[str, str]
    entryFile: str = "Main.java"
    language: str = "java"
    stdin: str = ""
    timeoutSec: int = Field(default=DEFAULT_TIMEOUT, ge=1, le=MAX_TIMEOUT)


class Diagnostic(BaseModel):
    file: str
    line: int
    column: int = 1
    message: str
    snippet: str = ""


class RunResponse(BaseModel):
    ok: bool
    stage: str  # "run" | "compile" | "timeout"
    language: str = "java"
    mainClass: str
    stdout: str
    stderr: str
    exitCode: int
    compileMs: int
    runMs: int
    peakMemMb: Optional[float] = None
    memorySamples: List[float] = []
    diagnostics: List[Diagnostic] = []
    maxHeap: str = DEFAULT_MAX_HEAP


class TestCaseItem(BaseModel):
    id: str = "1"
    stdin: str = ""
    expected: str = ""


class RunCasesRequest(BaseModel):
    files: Dict[str, str]
    entryFile: str = "Main.java"
    language: str = "java"
    cases: List[TestCaseItem]
    timeoutSec: int = Field(default=10, ge=1, le=60)


class FormatRequest(BaseModel):
    code: str
    language: str = "java"


class ExplainRequest(BaseModel):
    message: str
    file: str = "Main.java"
    line: int = 1
    code: str = ""
    language: str = "java"
    aiKey: str = ""
    aiModel: str = "openai/gpt-4o-mini"


class InstallJarRequest(BaseModel):
    coordinate: str = Field(..., description="Maven coordinate: groupId:artifactId:version")


# ===== HELPERS =====
def _check_auth(x_api_token: Optional[str]) -> None:
    if API_TOKEN and x_api_token != API_TOKEN:
        raise HTTPException(status_code=401, detail="Invalid or missing X-API-Token header")


def _truncate(s: str) -> str:
    encoded = s.encode("utf-8", errors="replace")
    if len(encoded) <= MAX_OUTPUT_BYTES:
        return s
    return encoded[:MAX_OUTPUT_BYTES].decode("utf-8", errors="replace") + "\n… [output truncated at 2 MB]"


def _strip_jvm_noise(text: str) -> str:
    return "\n".join(
        ln for ln in text.splitlines()
        if "[warning][os,container]" not in ln
        and "Cgroup memory controller path" not in ln
        and "Cgroup cpu controller path" not in ln
    )


def _discover_libs() -> List[str]:
    if not LIBS_DIR or not os.path.isdir(LIBS_DIR):
        return []
    return sorted(
        os.path.join(LIBS_DIR, f)
        for f in os.listdir(LIBS_DIR)
        if f.lower().endswith(".jar")
    )


def _find_jar(substring: str) -> Optional[str]:
    for jar in _discover_libs():
        if substring in os.path.basename(jar).lower():
            return jar
    return None


def _cmd_exists(cmd: str) -> bool:
    return shutil.which(cmd) is not None


def _detect_languages() -> Dict[str, str]:
    langs: Dict[str, str] = {}
    if _cmd_exists("javac") and _cmd_exists("java"):
        langs["java"] = _get_cmd_version(["javac", "-version"])
    if sys.executable:
        langs["python"] = _get_cmd_version([sys.executable, "--version"])
    if _cmd_exists("g++"):
        langs["cpp"] = _get_cmd_version(["g++", "--version"])
    if _cmd_exists("gcc"):
        langs["c"] = _get_cmd_version(["gcc", "--version"])
    if _cmd_exists("node"):
        langs["javascript"] = "Node " + _get_cmd_version(["node", "--version"])
    return langs


def _get_cmd_version(cmd: List[str]) -> str:
    try:
        out = subprocess.run(cmd, capture_output=True, text=True, timeout=5)
        txt = (out.stdout or out.stderr).strip()
        return txt.splitlines()[0][:48] if txt else cmd[0]
    except Exception:
        return cmd[0]


def _strip_comments_and_strings(src: str) -> str:
    src = re.sub(r"//.*", "", src)
    src = re.sub(r"/\*[\s\S]*?\*/", "", src)
    src = re.sub(r'"(?:\\.|[^"\\])*"', '""', src)
    return src


def _extract_java_meta(filename: str, src: str) -> Tuple[Optional[str], str, bool]:
    clean = _strip_comments_and_strings(src)
    pkg_m = PACKAGE_RE.search(clean)
    pkg = pkg_m.group(1) if pkg_m else None
    pub_m = PUBLIC_CLASS_RE.search(clean)
    if pub_m:
        cls = pub_m.group(1)
    else:
        any_m = ANY_CLASS_RE.search(clean)
        cls = any_m.group(1) if any_m else filename.replace(".java", "")
    has_main = bool(MAIN_METHOD_RE.search(clean))
    return pkg, cls, has_main


def _parse_diagnostics(stderr: str, language: str, reverse_map: Dict[str, str]) -> List[Diagnostic]:
    lines = stderr.splitlines()
    diags: List[Diagnostic] = []
    i = 0
    while i < len(lines):
        if language == "java":
            m = JAVAC_ERROR_RE.match(lines[i].strip())
            if m:
                base = os.path.basename(m.group(1))
                orig_name = reverse_map.get(base, base)
                snippet_lines = []
                col = 1
                if i + 1 < len(lines):
                    snippet_lines.append(lines[i + 1])
                    if i + 2 < len(lines) and "^" in lines[i + 2]:
                        col = lines[i + 2].index("^") + 1
                        snippet_lines.append(lines[i + 2])
                        i += 2
                    else:
                        i += 1
                diags.append(Diagnostic(file=orig_name, line=int(m.group(2)), column=col, message=m.group(3), snippet="\n".join(snippet_lines)))
        elif language in ("c", "cpp"):
            m = GCC_ERROR_RE.match(lines[i].strip())
            if m:
                base = os.path.basename(m.group(1))
                diags.append(Diagnostic(file=reverse_map.get(base, base), line=int(m.group(2)), column=int(m.group(3)), message=m.group(4)))
        i += 1
    return diags


def _validate_files(files: Dict[str, str]) -> None:
    if not files:
        raise HTTPException(status_code=400, detail="No source files provided")
    if len(files) > MAX_FILES:
        raise HTTPException(status_code=400, detail=f"Too many files (max {MAX_FILES})")
    for fname, src in files.items():
        if not SAFE_FILENAME_RE.match(fname) or ".." in fname:
            raise HTTPException(status_code=400, detail=f"Invalid filename: {fname}")
        if len(src.encode("utf-8")) > MAX_FILE_BYTES:
            raise HTTPException(status_code=400, detail=f"File too large: {fname} (max 512 KB)")


def _run_with_peak_mem(
    cmd: List[str],
    cwd: str,
    stdin_text: str,
    timeout_sec: int,
) -> Tuple[int, str, str, int, Optional[float], List[float], bool]:
    """Run subprocess while sampling RSS memory timeline in MB."""
    t0 = time.perf_counter()
    proc = subprocess.Popen(
        cmd,
        cwd=cwd,
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    peak_bytes = 0
    samples: List[float] = []
    stop_event = threading.Event()

    def _monitor():
        nonlocal peak_bytes
        if not psutil:
            return
        try:
            p = psutil.Process(proc.pid)
            while not stop_event.is_set() and proc.poll() is None:
                try:
                    rss = p.memory_info().rss
                    if rss > peak_bytes:
                        peak_bytes = rss
                    samples.append(round(rss / (1024 * 1024), 1))
                except Exception:
                    break
                time.sleep(0.04)
        except Exception:
            pass

    mon = threading.Thread(target=_monitor, daemon=True)
    mon.start()
    timed_out = False
    try:
        stdout, stderr = proc.communicate(input=stdin_text, timeout=timeout_sec)
        rc = proc.returncode
    except subprocess.TimeoutExpired:
        timed_out = True
        proc.kill()
        stdout, stderr = proc.communicate()
        rc = 124
    finally:
        stop_event.set()
        mon.join(timeout=0.3)

    run_ms = int((time.perf_counter() - t0) * 1000)
    peak_mb = round(peak_bytes / (1024 * 1024), 1) if peak_bytes > 0 else None
    # Downsample timeline to at most 40 points
    if len(samples) > 40:
        step = len(samples) / 40.0
        samples = [samples[int(i * step)] for i in range(40)]
    return rc, stdout or "", stderr or "", run_ms, peak_mb, samples, timed_out


def _prepare_and_compile(
    files: Dict[str, str],
    entry_file: str,
    language: str,
    workdir: str,
) -> Tuple[Optional[List[str]], str, Dict[str, str], int, Optional[Tuple[str, str, int]]]:
    """
    Returns (run_cmd, main_label, reverse_map, compile_ms, error_tuple_or_None).
    error_tuple = (stdout, stderr, exit_code)
    """
    lang = (language or "java").lower()
    if lang not in SUPPORTED_LANGS:
        raise HTTPException(status_code=400, detail=f"Unsupported language: {lang}")

    reverse_map: Dict[str, str] = {}
    classes_dir = os.path.join(workdir, "classes")
    os.makedirs(classes_dir, exist_ok=True)

    if lang == "java":
        written: List[str] = []
        file_meta: Dict[str, Tuple[Optional[str], str, bool]] = {}
        used = set()
        for orig_name, src in files.items():
            if not orig_name.endswith(".java"):
                with open(os.path.join(workdir, orig_name), "w", encoding="utf-8") as f:
                    f.write(src)
                continue
            pkg, cls, has_main = _extract_java_meta(orig_name, src)
            target_fname = f"{cls}.java" if PUBLIC_CLASS_RE.search(_strip_comments_and_strings(src)) else orig_name
            if target_fname in used:
                target_fname = orig_name
            used.add(target_fname)
            reverse_map[target_fname] = orig_name
            file_meta[orig_name] = (pkg, cls, has_main)

            if pkg:
                pkg_dir = os.path.join(workdir, *pkg.split("."))
                os.makedirs(pkg_dir, exist_ok=True)
                fpath = os.path.join(pkg_dir, target_fname)
                rel = os.path.join(*pkg.split("."), target_fname)
            else:
                fpath = os.path.join(workdir, target_fname)
                rel = target_fname
            with open(fpath, "w", encoding="utf-8") as f:
                f.write(src)
            written.append(rel)

        entry_orig = entry_file if entry_file in file_meta else next(iter(file_meta.keys()))
        if not file_meta[entry_orig][2]:
            for fn, (_, _, hm) in file_meta.items():
                if hm:
                    entry_orig = fn
                    break
        epkg, ecls, _ = file_meta[entry_orig]
        main_class = f"{epkg}.{ecls}" if epkg else ecls

        lib_jars = _discover_libs()
        javac_cmd = ["javac", "-encoding", "UTF-8", "-d", classes_dir]
        if lib_jars:
            javac_cmd.extend(["-cp", os.pathsep.join(lib_jars)])
        javac_cmd.extend(written)

        t0 = time.perf_counter()
        comp = subprocess.run(javac_cmd, cwd=workdir, capture_output=True, text=True, timeout=30)
        cms = int((time.perf_counter() - t0) * 1000)
        if comp.returncode != 0:
            return None, main_class, reverse_map, cms, (comp.stdout, comp.stderr, comp.returncode)

        run_cp = os.pathsep.join([classes_dir, *lib_jars]) if lib_jars else classes_dir
        run_cmd = ["java", f"-Xmx{DEFAULT_MAX_HEAP}", "-Dfile.encoding=UTF-8", "-cp", run_cp, main_class]
        return run_cmd, main_class, reverse_map, cms, None

    # Non-Java languages: write files verbatim
    for fn, src in files.items():
        reverse_map[fn] = fn
        with open(os.path.join(workdir, fn), "w", encoding="utf-8") as f:
            f.write(src)

    entry = entry_file if entry_file in files else next(iter(files.keys()))

    if lang == "python":
        return [sys.executable, "-u", entry], entry, reverse_map, 0, None

    if lang == "javascript":
        return ["node", entry], entry, reverse_map, 0, None

    if lang in ("cpp", "c"):
        bin_name = "prog.exe" if os.name == "nt" else "prog"
        bin_path = os.path.join(workdir, bin_name)
        compiler = "g++" if lang == "cpp" else "gcc"
        std_flag = "-std=c++17" if lang == "cpp" else "-std=c17"
        src_files = [fn for fn in files.keys() if fn.endswith((".cpp", ".cc", ".c"))] or [entry]
        t0 = time.perf_counter()
        comp = subprocess.run(
            [compiler, "-O2", std_flag, *src_files, "-o", bin_path],
            cwd=workdir, capture_output=True, text=True, timeout=30,
        )
        cms = int((time.perf_counter() - t0) * 1000)
        if comp.returncode != 0:
            return None, entry, reverse_map, cms, (comp.stdout, comp.stderr, comp.returncode)
        return [bin_path], entry, reverse_map, cms, None

    raise HTTPException(status_code=400, detail=f"Unsupported language: {lang}")


def _simple_indent_format(code: str) -> str:
    """Clean fallback brace-based formatter when google-java-format JAR isn't installed."""
    out_lines: List[str] = []
    indent = 0
    for raw in code.splitlines():
        line = raw.strip()
        if not line:
            out_lines.append("")
            continue
        if line.startswith(("}", ")", "]")):
            indent = max(0, indent - 1)
        out_lines.append(("    " * indent) + line)
        # Adjust indent for next line ignoring strings/comments roughly
        cleaned = _strip_comments_and_strings(line)
        opens = cleaned.count("{")
        closes = cleaned.count("}")
        delta = opens - closes
        if line.startswith("}") and closes > 0:
            delta += 1
        indent = max(0, indent + delta)
    return "\n".join(out_lines) + "\n"


def _builtin_explain(msg: str, line: int, file_name: str, code: str) -> dict:
    m = msg.lower()
    src_lines = code.splitlines()
    target_line = src_lines[line - 1] if 0 < line <= len(src_lines) else ""
    patch = None

    if "';' expected" in m:
        if target_line and not target_line.rstrip().endswith((";", "{", "}")):
            patch = {"line": line, "replacement": target_line.rstrip() + ";"}
        return {
            "explanation": f"Java expects a semicolon (`;`) at the end of the statement on line {line}.",
            "tip": "Add `;` right after the expression or method call.",
            "patch": patch,
        }
    if "class " in m and "is public, should be declared in a file named" in m:
        return {
            "explanation": "In standard Java, a `public class Foo` must live in a file named `Foo.java`.",
            "tip": "Kerno automatically renames public classes during compilation, so re-run or rename the tab to match.",
            "patch": None,
        }
    if "cannot find symbol" in m:
        return {
            "explanation": "You referenced a variable, method, or class name that hasn't been declared, imported, or was misspelled.",
            "tip": "Check spelling/capitalization (Java is case-sensitive), or add the missing `import` (e.g. `import java.util.*;`).",
            "patch": None,
        }
    if "incompatible types" in m:
        return {
            "explanation": "A value of one data type is being assigned or returned where a different type is required.",
            "tip": "Cast explicitly (e.g., `(int) x`) or change the variable/return type to match.",
            "patch": None,
        }
    if "non-static" in m and "static context" in m:
        return {
            "explanation": "`main` is `static`, so it cannot directly call instance (non-static) methods or fields without an object.",
            "tip": "Either add `static` to the helper method/field, or create an instance (`new Main().method()`).",
            "patch": None,
        }
    if "reached end of file while parsing" in m:
        return {
            "explanation": "There is an unclosed `{` curly brace somewhere before the end of your file.",
            "tip": "Count your opening `{` and closing `}` braces for each class and method.",
            "patch": None,
        }
    if "missing return statement" in m:
        return {
            "explanation": "A method declared with a non-`void` return type has a code path that exits without returning a value.",
            "tip": "Add a `return ...;` statement covering all branches (including `else` / end of method).",
            "patch": None,
        }
    if "arrayindexoutofboundsexception" in m:
        return {
            "explanation": "Your code tried to access an array index below `0` or `>= array.length`.",
            "tip": "Loop with `i < arr.length` instead of `i <= arr.length`.",
            "patch": None,
        }
    if "nullpointerexception" in m:
        return {
            "explanation": "You called a method or accessed a field on a variable whose value is `null`.",
            "tip": "Check that the object is initialized before using it (or guard with `if (obj != null)`).",
            "patch": None,
        }
    if "nosuchelementexception" in m or "inputmismatchexception" in m:
        return {
            "explanation": "`Scanner` ran out of input lines or received a different data type than expected.",
            "tip": "Provide enough lines in the **Standard Input (stdin)** box (or use the **Live** WebSocket terminal tab!).",
            "patch": None,
        }
    return {
        "explanation": f"Compiler/runtime reported: `{msg}` on `{file_name}:{line}`.",
        "tip": "Check the line highlighted by the caret (`^`) for syntax typos, missing imports, or mismatched types.",
        "patch": None,
    }


# ===== REST ENDPOINTS =====
@app.get("/health")
def health(x_api_token: Optional[str] = Header(default=None)):
    _check_auth(x_api_token)
    ram_total_gb = ram_used_gb = ram_percent = None
    if psutil:
        vm = psutil.virtual_memory()
        ram_total_gb = round(vm.total / (1024 ** 3), 1)
        ram_used_gb = round(vm.used / (1024 ** 3), 1)
        ram_percent = vm.percent

    libs = [os.path.basename(p) for p in _discover_libs()]
    return {
        "status": "ok",
        "version": "3.0.0",
        "javaVersion": _get_cmd_version(["javac", "-version"]) if _cmd_exists("javac") else "missing",
        "languages": _detect_languages(),
        "cpus": os.cpu_count() or 1,
        "ramTotalGb": ram_total_gb,
        "ramUsedGb": ram_used_gb,
        "ramPercent": ram_percent,
        "maxHeap": DEFAULT_MAX_HEAP,
        "maxTimeoutSec": MAX_TIMEOUT,
        "libs": libs,
        "hasFormatterJar": _find_jar("google-java-format") is not None,
        "hasJunitJar": _find_jar("junit-platform-console") is not None,
        "hasLiveTerminal": True,
        "uptimeSec": int(time.time() - _start_time),
        "authRequired": bool(API_TOKEN),
    }


@app.post("/run", response_model=RunResponse)
def run_code(req: RunRequest, x_api_token: Optional[str] = Header(default=None)):
    _check_auth(x_api_token)
    _validate_files(req.files)
    if not _run_lock.acquire(timeout=15):
        raise HTTPException(status_code=429, detail="Runtime is busy. Please retry shortly.")

    workdir = tempfile.mkdtemp(prefix="Kerno_")
    try:
        run_cmd, main_label, rev, cms, err = _prepare_and_compile(req.files, req.entryFile, req.language, workdir)
        if err:
            se = _truncate(_strip_jvm_noise(err[1]))
            return RunResponse(
                ok=False, stage="compile", language=req.language, mainClass=main_label,
                stdout=_truncate(_strip_jvm_noise(err[0])), stderr=se, exitCode=err[2],
                compileMs=cms, runMs=0,
                diagnostics=_parse_diagnostics(se, req.language, rev),
                maxHeap=DEFAULT_MAX_HEAP,
            )

        rc, so, se, rms, peak_mb, mem_samples, timed_out = _run_with_peak_mem(run_cmd, workdir, req.stdin, req.timeoutSec)
        if timed_out:
            return RunResponse(
                ok=False, stage="timeout", language=req.language, mainClass=main_label,
                stdout=_truncate(_strip_jvm_noise(so)),
                stderr=f"Execution timed out after {req.timeoutSec}s. Tip: try the Live tab for interactive input!",
                exitCode=124, compileMs=cms, runMs=rms, peakMemMb=peak_mb, memorySamples=mem_samples, maxHeap=DEFAULT_MAX_HEAP,
            )
        return RunResponse(
            ok=rc == 0, stage="run", language=req.language, mainClass=main_label,
            stdout=_truncate(_strip_jvm_noise(so)), stderr=_truncate(_strip_jvm_noise(se)),
            exitCode=rc, compileMs=cms, runMs=rms, peakMemMb=peak_mb, memorySamples=mem_samples, maxHeap=DEFAULT_MAX_HEAP,
        )
    finally:
        shutil.rmtree(workdir, ignore_errors=True)
        _run_lock.release()


@app.post("/run-cases")
def run_cases(req: RunCasesRequest, x_api_token: Optional[str] = Header(default=None)):
    _check_auth(x_api_token)
    _validate_files(req.files)
    if not req.cases:
        raise HTTPException(status_code=400, detail="Add at least one test case")
    if len(req.cases) > 25:
        raise HTTPException(status_code=400, detail="Maximum 25 test cases per batch")

    if not _run_lock.acquire(timeout=15):
        raise HTTPException(status_code=429, detail="Runtime is busy.")

    workdir = tempfile.mkdtemp(prefix="jf_cases_")
    try:
        run_cmd, main_label, rev, cms, err = _prepare_and_compile(req.files, req.entryFile, req.language, workdir)
        if err:
            se = _truncate(_strip_jvm_noise(err[1]))
            return {
                "ok": False, "stage": "compile", "compileMs": cms,
                "stderr": se, "diagnostics": [d.model_dump() for d in _parse_diagnostics(se, req.language, rev)],
                "results": [],
            }
        results = []
        passed_count = 0
        for tc in req.cases:
            rc, so, se, rms, peak_mb, _samples, timed_out = _run_with_peak_mem(run_cmd, workdir, tc.stdin, req.timeoutSec)
            actual = _strip_jvm_noise(so).strip()
            expected = tc.expected.strip()
            passed = (not timed_out) and rc == 0 and actual == expected
            if passed:
                passed_count += 1
            results.append({
                "id": tc.id,
                "passed": passed,
                "status": "timeout" if timed_out else ("pass" if passed else ("error" if rc != 0 else "fail")),
                "actual": _truncate(actual)[:2000],
                "expected": expected[:2000],
                "stderr": _strip_jvm_noise(se)[:1000],
                "runMs": rms,
                "peakMemMb": peak_mb,
            })
        return {
            "ok": passed_count == len(req.cases),
            "stage": "run",
            "mainClass": main_label,
            "compileMs": cms,
            "passedCount": passed_count,
            "totalCount": len(req.cases),
            "results": results,
        }
    finally:
        shutil.rmtree(workdir, ignore_errors=True)
        _run_lock.release()


@app.post("/run-tests")
def run_junit_tests(req: RunRequest, x_api_token: Optional[str] = Header(default=None)):
    _check_auth(x_api_token)
    _validate_files(req.files)
    junit_jar = _find_jar("junit-platform-console")
    if not junit_jar:
        return {
            "ok": False,
            "stage": "missing_jar",
            "stderr": "JUnit 5 Console Standalone JAR not found in LIBS_DIR (/content/libs). Run on Google Colab v3 or place junit-platform-console-standalone.jar in libs/.",
            "stdout": "",
            "passed": 0, "failed": 0, "compileMs": 0, "runMs": 0,
        }

    workdir = tempfile.mkdtemp(prefix="jf_junit_")
    classes_dir = os.path.join(workdir, "classes")
    os.makedirs(classes_dir, exist_ok=True)
    try:
        written = []
        reverse_map: Dict[str, str] = {}
        for orig_name, src in req.files.items():
            if not orig_name.endswith(".java"):
                continue
            pkg, cls, _ = _extract_java_meta(orig_name, src)
            tfn = f"{cls}.java" if PUBLIC_CLASS_RE.search(_strip_comments_and_strings(src)) else orig_name
            reverse_map[tfn] = orig_name
            if pkg:
                pd = os.path.join(workdir, *pkg.split("."))
                os.makedirs(pd, exist_ok=True)
                fpath = os.path.join(pd, tfn)
                rel = os.path.join(*pkg.split("."), tfn)
            else:
                fpath = os.path.join(workdir, tfn)
                rel = tfn
            open(fpath, "w", encoding="utf-8").write(src)
            written.append(rel)

        jars = _discover_libs()
        t0 = time.perf_counter()
        comp = subprocess.run(
            ["javac", "-encoding", "UTF-8", "-d", classes_dir, "-cp", os.pathsep.join(jars), *written],
            cwd=workdir, capture_output=True, text=True, timeout=30,
        )
        cms = int((time.perf_counter() - t0) * 1000)
        if comp.returncode != 0:
            se = _strip_jvm_noise(comp.stderr)
            return {
                "ok": False, "stage": "compile", "stdout": "", "stderr": se,
                "diagnostics": [d.model_dump() for d in _parse_diagnostics(se, "java", reverse_map)],
                "passed": 0, "failed": 0, "compileMs": cms, "runMs": 0,
            }

        cp = os.pathsep.join([classes_dir, *jars])
        rc, so, se, rms, peak_mb, _samples, timed_out = _run_with_peak_mem(
            ["java", f"-Xmx{DEFAULT_MAX_HEAP}", "-jar", junit_jar, "execute", "--class-path", cp, "--scan-class-path", "--disable-ansi-colors", "--details=summary"],
            workdir, "", min(req.timeoutSec, 60),
        )
        clean_out = _strip_jvm_noise(so)
        passed_m = re.search(r"(\d+)\s+tests?\s+successful", clean_out)
        failed_m = re.search(r"(\d+)\s+tests?\s+failed", clean_out)
        passed = int(passed_m.group(1)) if passed_m else 0
        failed = int(failed_m.group(1)) if failed_m else 0
        return {
            "ok": (not timed_out) and rc == 0 and failed == 0,
            "stage": "timeout" if timed_out else "run",
            "stdout": _truncate(clean_out),
            "stderr": _truncate(_strip_jvm_noise(se)),
            "passed": passed,
            "failed": failed,
            "compileMs": cms,
            "runMs": rms,
            "peakMemMb": peak_mb,
        }
    finally:
        shutil.rmtree(workdir, ignore_errors=True)


@app.post("/format")
def format_code(req: FormatRequest, x_api_token: Optional[str] = Header(default=None)):
    _check_auth(x_api_token)
    if req.language == "java":
        gjf = _find_jar("google-java-format")
        if gjf:
            try:
                p = subprocess.run(
                    ["java", "-jar", gjf, "-"],
                    input=req.code, capture_output=True, text=True, timeout=10,
                )
                if p.returncode == 0 and p.stdout:
                    return {"ok": True, "formatted": p.stdout, "engine": "google-java-format"}
            except Exception:
                pass
        return {"ok": True, "formatted": _simple_indent_format(req.code), "engine": "built-in"}
    return {"ok": True, "formatted": req.code, "engine": "noop"}


@app.post("/install-jar")
def install_jar(req: InstallJarRequest, x_api_token: Optional[str] = Header(default=None)):
    """Download a JAR from Maven Central by coordinate (groupId:artifactId:version)."""
    _check_auth(x_api_token)
    coord = req.coordinate.strip()
    parts = coord.split(":")
    if len(parts) != 3 or not all(re.match(r"^[A-Za-z0-9._\-]+$", p) for p in parts):
        raise HTTPException(status_code=400, detail="Use format groupId:artifactId:version (e.g. org.json:json:20240303)")
    group_id, artifact_id, version = parts
    jar_name = f"{artifact_id}-{version}.jar"
    url = f"https://repo1.maven.org/maven2/{group_id.replace('.', '/')}/{artifact_id}/{version}/{jar_name}"
    os.makedirs(LIBS_DIR, exist_ok=True)
    dest = os.path.join(LIBS_DIR, jar_name)
    try:
        import urllib.request
        with urllib.request.urlopen(url, timeout=25) as resp:
            data = resp.read(60 * 1024 * 1024)
        if len(data) < 256 or data[:2] != b"PK":
            raise HTTPException(status_code=400, detail="Downloaded file is not a valid JAR archive")
        with open(dest, "wb") as f:
            f.write(data)
    except HTTPException:
        raise
    except Exception as ex:
        raise HTTPException(status_code=400, detail=f"Failed to download {jar_name}: {ex}")
    return {
        "ok": True,
        "installed": jar_name,
        "sizeKb": round(len(data) / 1024, 1),
        "libs": [os.path.basename(p) for p in _discover_libs()],
    }


@app.delete("/libs/{filename}")
def delete_jar(filename: str, x_api_token: Optional[str] = Header(default=None)):
    _check_auth(x_api_token)
    if not re.match(r"^[A-Za-z0-9._\-]+\.jar$", filename) or ".." in filename:
        raise HTTPException(status_code=400, detail="Invalid JAR filename")
    path = os.path.join(LIBS_DIR, filename)
    if os.path.isfile(path):
        os.remove(path)
    return {"ok": True, "libs": [os.path.basename(p) for p in _discover_libs()]}


@app.post("/explain")
def explain_error(req: ExplainRequest, x_api_token: Optional[str] = Header(default=None)):
    _check_auth(x_api_token)
    ai_key = (req.aiKey or os.environ.get("Kerno_AI_KEY", "")).strip()
    if ai_key:
        try:
            import json as _json
            import urllib.request
            prompt = (
                f"You are a concise {req.language} compiler assistant. "
                f"Error in {req.file} line {req.line}: {req.message}\n\n"
                f"Code:\n{req.code[:4000]}\n\n"
                "Reply in JSON with keys: explanation (1-2 sentences), tip (1 sentence)."
            )
            payload = _json.dumps({
                "model": req.aiModel or "openai/gpt-4o-mini",
                "messages": [{"role": "user", "content": prompt}],
                "temperature": 0.2,
            }).encode("utf-8")
            url = "https://openrouter.ai/api/v1/chat/completions" if ai_key.startswith("sk-or-") else "https://api.openai.com/v1/chat/completions"
            http_req = urllib.request.Request(
                url, data=payload,
                headers={"Content-Type": "application/json", "Authorization": f"Bearer {ai_key}"},
            )
            with urllib.request.urlopen(http_req, timeout=15) as resp:
                body = _json.loads(resp.read().decode("utf-8"))
            txt = body["choices"][0]["message"]["content"].strip()
            try:
                m = re.search(r"\{[\s\S]*\}", txt)
                parsed = _json.loads(m.group(0) if m else txt)
                return {
                    "ok": True,
                    "engine": f"AI ({req.aiModel})",
                    "explanation": str(parsed.get("explanation", txt)),
                    "tip": str(parsed.get("tip", "")),
                    "patch": None,
                }
            except Exception:
                return {"ok": True, "engine": f"AI ({req.aiModel})", "explanation": txt, "tip": "", "patch": None}
        except Exception:
            pass
    info = _builtin_explain(req.message, req.line, req.file, req.code)
    return {"ok": True, "engine": "Kerno Smart Rules", **info}


# ===== INTERACTIVE WEBSOCKET TERMINAL =====
@app.websocket("/ws/terminal")
async def ws_terminal(ws: WebSocket):
    await ws.accept()
    proc: Optional[subprocess.Popen] = None
    workdir: Optional[str] = None
    try:
        init = await ws.receive_json()
        tok = (init.get("token") or "").strip()
        if API_TOKEN and tok != API_TOKEN:
            await ws.send_json({"type": "stderr", "data": "Unauthorized: invalid X-API-Token.\n"})
            await ws.send_json({"type": "exit", "code": 401})
            await ws.close()
            return

        files = init.get("files") or {}
        entry = init.get("entryFile") or "Main.java"
        language = (init.get("language") or "java").lower()

        _validate_files(files)
        workdir = tempfile.mkdtemp(prefix="jf_live_")

        await ws.send_json({"type": "status", "data": f"Compiling {language}…"})
        run_cmd, main_label, rev, cms, err = await asyncio.to_thread(
            _prepare_and_compile, files, entry, language, workdir
        )
        if err:
            se = _strip_jvm_noise(err[1])
            await ws.send_json({"type": "stderr", "data": se + "\n"})
            await ws.send_json({"type": "exit", "code": err[2]})
            return

        await ws.send_json({"type": "status", "data": f"Running {main_label} (type below and press Enter)"})

        proc = subprocess.Popen(
            run_cmd,
            cwd=workdir,
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            bufsize=0,
        )
        loop = asyncio.get_running_loop()

        def _stream_pipe(pipe, kind: str):
            try:
                while True:
                    chunk = pipe.read(512)
                    if not chunk:
                        break
                    text = chunk.decode("utf-8", errors="replace")
                    text = "\n".join(
                        ln for ln in text.splitlines(keepends=True)
                        if "[warning][os,container]" not in ln and "Cgroup " not in ln
                    )
                    if text:
                        asyncio.run_coroutine_threadsafe(
                            ws.send_json({"type": kind, "data": text}),
                            loop,
                        )
            except Exception:
                pass

        t_out = threading.Thread(target=_stream_pipe, args=(proc.stdout, "stdout"), daemon=True)
        t_err = threading.Thread(target=_stream_pipe, args=(proc.stderr, "stderr"), daemon=True)
        t_out.start()
        t_err.start()

        async def _wait_proc():
            rc = await asyncio.to_thread(proc.wait)
            await asyncio.to_thread(t_out.join, 1.0)
            await asyncio.to_thread(t_err.join, 1.0)
            await ws.send_json({"type": "exit", "code": rc})

        waiter = asyncio.create_task(_wait_proc())

        while not waiter.done():
            try:
                msg = await asyncio.wait_for(ws.receive_json(), timeout=0.25)
            except asyncio.TimeoutError:
                continue
            except WebSocketDisconnect:
                break
            mtype = msg.get("type")
            if mtype == "stdin" and proc.stdin and proc.poll() is None:
                data = str(msg.get("data", ""))
                proc.stdin.write(data.encode("utf-8"))
                proc.stdin.flush()
            elif mtype == "kill":
                break

        if proc.poll() is None:
            proc.kill()
        if not waiter.done():
            waiter.cancel()
    except WebSocketDisconnect:
        pass
    except Exception as ex:
        try:
            await ws.send_json({"type": "stderr", "data": f"Terminal error: {ex}\n"})
            await ws.send_json({"type": "exit", "code": -1})
        except Exception:
            pass
    finally:
        if proc and proc.poll() is None:
            proc.kill()
        if workdir:
            shutil.rmtree(workdir, ignore_errors=True)
        try:
            await ws.close()
        except Exception:
            pass


# Serve static frontend automatically when run locally from D:\Kerno\
FRONTEND_DIR = Path(__file__).resolve().parent.parent
if (FRONTEND_DIR / "index.html").exists():
    @app.get("/")
    def serve_index():
        return FileResponse(FRONTEND_DIR / "index.html")

    app.mount("/", StaticFiles(directory=str(FRONTEND_DIR)), name="static")


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PORT", "8000"))
    print(f"\nKerno running at http://127.0.0.1:{port}")
    print(f"Languages : {', '.join(_detect_languages().keys())}")
    print(f"Max Heap  : {DEFAULT_MAX_HEAP}")
    print(f"Libs Dir  : {LIBS_DIR} ({len(_discover_libs())} JARs)\n")
    uvicorn.run(app, host="127.0.0.1", port=port)
