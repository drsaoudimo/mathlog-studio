// Loads Pyodide (CPython in WASM) and the REAL AMPL compiler (pure Python, stdlib-only)
// into the browser, then compiles + runs AMPL source in-browser. No JS/Python simulation.
import { loadPyodide } from "pyodide";
import files from "./ampl-files.json";

let ready: Promise<any> | null = null;

async function installAmpl(py: any) {
  // write the vendored AMPL package into Pyodide's virtual filesystem
  for (const rel of files as string[]) {
    const res = await fetch(`/ampl/${rel}`);
    if (!res.ok) continue;
    const text = await res.text();
    const dest = `/ampl/${rel}`;
    try { py.FS.mkdirTree(dest.substring(0, dest.lastIndexOf("/"))); } catch {}
    py.FS.writeFile(dest, text);
  }
  // ensure the package root is importable
  await py.runPythonAsync("import sys, os; os.makedirs('/ampl', exist_ok=True); sys.path.insert(0, '/'); import ampl; print('AMPL', ampl.__version__)");
}

async function boot() {
  const py = await loadPyodide({ indexURL: "/pyodide/" });
  await installAmpl(py);
  // the real runner: compile + run via the genuine bootstrap compiler/VM
  await py.runPythonAsync(`
import time, json
import ampl
def _run_source(source):
    t0 = time.perf_counter()
    try:
        r = ampl.compile_program(source, run=True)
        findings = []
        for f in r.findings:
            findings.append({
                "severity": str(getattr(f, "severity", "")),
                "message": str(getattr(f, "message", str(f))),
                "line": getattr(f, "line", None),
                "col": getattr(f, "col", None),
            })
        return {
            "ok": bool(r.success),
            "output": list(r.output),
            "findings": findings,
            "error": None,
            "elapsed_ms": round((time.perf_counter() - t0) * 1000, 2),
        }
    except Exception as e:
        return {
            "ok": False,
            "output": [],
            "findings": [],
            "error": f"{type(e).__name__}: {e}",
            "elapsed_ms": round((time.perf_counter() - t0) * 1000, 2),
        }
`);
  return py;
}

export function getPy(): Promise<any> {
  if (!ready) ready = boot();
  return ready;
}

export async function runAmpl(source: string): Promise<any> {
  const py = await getPy();
  py.globals.set("SRC", source);
  const res = py.runPython("_run_source(SRC)");
  return res;
}