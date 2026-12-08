"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const root = path.resolve(__dirname, "..");
const excluded = new Set(["node_modules", "www", "android", "dist", ".git"]);
const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!excluded.has(entry.name)) walk(path.join(dir, entry.name));
    } else if (entry.isFile() && entry.name.endsWith(".js")) {
      files.push(path.join(dir, entry.name));
    }
  }
}
walk(root);
for (const file of files) {
  execFileSync(process.execPath, ["--check", file], { stdio: "inherit" });
}
console.log("JavaScript syntax passed: " + files.length + " files.");
for (const test of ["test-local-assets.js", "test-youtube-music.js", "test-project-guards.js"]) {
  execFileSync(process.execPath, [path.join(__dirname, test)], { cwd: root, stdio: "inherit" });
}
console.log("All MINHAJ AI validation tests passed.");
