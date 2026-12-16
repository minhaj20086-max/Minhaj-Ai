const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const out = path.join(root, "www");
const htmlPath = path.join(root, "index.html");
if (!fs.existsSync(htmlPath)) throw new Error("index.html is missing");

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const html = fs.readFileSync(htmlPath, "utf8");
// Include only assets actually used by the current app entry point. Optional auth pages
// must not be hard-coded here: this repository does not ship a standalone login.html.
const refs = new Set(["index.html"]);
for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/g)) {
  const value = match[1].split(/[?#]/)[0];
  if (!value || /^(?:[a-z]+:|\/\/|#|data:)/i.test(value)) continue;
  if (value.startsWith("/")) continue;
  refs.add(value);
}
for (const ref of refs) {
  const source = path.resolve(root, ref);
  if (!source.startsWith(root + path.sep) || !fs.existsSync(source) || !fs.statSync(source).isFile()) {
    throw new Error("Missing local app asset: " + ref);
  }
  const destination = path.join(out, ref);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination);
}
const pyodideSource = path.join(root, "node_modules", "pyodide");
if (!fs.existsSync(pyodideSource)) throw new Error("Pyodide package is missing. Run npm install first.");
fs.cpSync(pyodideSource, path.join(out, "vendor", "pyodide"), { recursive: true });
const assets = path.join(root, "assets");
if (fs.existsSync(assets)) fs.cpSync(assets, path.join(out, "assets"), { recursive: true });
console.log("Prepared " + refs.size + " local web files for MINHAJ AI Android.");
