/* MYRA Python worker: Pyodide WebAssembly runtime, isolated from the UI thread. */
"use strict";
let pyodidePromise;
let stdout = [];
let stderr = [];
const BLOCKED = new Set(["js", "subprocess", "multiprocessing", "socket", "ssl", "ctypes", "signal", "webbrowser"]);
const PACKAGES = new Set(["numpy", "pandas", "matplotlib", "scipy", "sympy", "scikit-learn"]);

function emit(type, data = {}) { self.postMessage({ type, ...data }); }
async function runtime() {
  if (!pyodidePromise) {
    importScripts("vendor/pyodide/pyodide.js");
    pyodidePromise = loadPyodide({
      indexURL: new URL("vendor/pyodide/", self.location.href).href,
      stdout: line => stdout.push(String(line)),
      stderr: line => stderr.push(String(line))
    }).then(async py => {
      await py.runPythonAsync(`
import builtins
_myra_original_import = builtins.__import__
_myra_blocked = {"js","subprocess","multiprocessing","socket","ssl","ctypes","signal","webbrowser"}
def _myra_safe_import(name, *args, **kwargs):
    if name.split(".")[0] in _myra_blocked:
        raise ImportError("MYRA Python নিরাপত্তার জন্য এই মডিউলটি বন্ধ রেখেছে: " + name)
    return _myra_original_import(name, *args, **kwargs)
builtins.__import__ = _myra_safe_import
`);
      return py;
    });
  }
  return pyodidePromise;
}
self.onmessage = async event => {
  const { id, action, code, packageName } = event.data || {};
  stdout = []; stderr = [];
  try {
    const py = await runtime();
    if (action === "install") {
      if (!PACKAGES.has(packageName)) throw new Error("এই লাইব্রেরিটি এখন অনুমোদিত তালিকায় নেই।");
      await py.loadPackage(packageName);
      emit("result", { id, ok: true, output: packageName + " লাইব্রেরি প্রস্তুত।", stdout: [], stderr: [] });
      return;
    }
    if (action !== "run") throw new Error("অজানা Python action");
    const result = await py.runPythonAsync(String(code || ""));
    let rendered = "";
    if (result !== undefined && result !== null) {
      try { rendered = result.toJs ? JSON.stringify(result.toJs(), null, 2) : String(result); }
      catch (_) { rendered = String(result); }
      result.destroy?.();
    }
    emit("result", { id, ok: true, output: rendered, stdout, stderr });
  } catch (error) {
    emit("result", { id, ok: false, error: String(error?.message || error), stdout, stderr });
  }
};
