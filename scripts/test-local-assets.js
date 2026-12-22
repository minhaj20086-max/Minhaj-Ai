"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const refs = new Set(["index.html"]);
for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/gi)) {
  const value = decodeURIComponent(match[1].split(/[?#]/)[0]);
  if (!value || /^(?:[a-z]+:|\/\/|#|data:)/i.test(value) || value.startsWith("/")) continue;
  refs.add(value);
}
for (const ref of refs) {
  const target = path.resolve(root, ref);
  assert.ok(target.startsWith(root + path.sep) || target === root, "Asset path escapes project: " + ref);
  assert.ok(fs.existsSync(target) && fs.statSync(target).isFile(), "Missing local HTML asset: " + ref);
}

const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
assert.ok(Array.isArray(manifest.icons) && manifest.icons.length, "Web manifest must declare at least one icon");
for (const icon of manifest.icons) {
  const iconPath = path.resolve(root, icon.src);
  assert.ok(iconPath.startsWith(root + path.sep), "Manifest icon path escapes project");
  assert.ok(fs.existsSync(iconPath), "Manifest icon is missing: " + icon.src);
}
const png = fs.readFileSync(path.join(root, "assets/minhaj-ai-icon.png"));
assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", "App PNG icon is invalid");
assert.ok(png.readUInt32BE(16) > 0 && png.readUInt32BE(20) > 0, "App PNG icon dimensions are invalid");

const ico = fs.readFileSync(path.join(root, "assets/minhaj-ai-icon.ico"));
assert.equal(ico.readUInt16LE(0), 0, "ICO reserved header must be zero");
assert.equal(ico.readUInt16LE(2), 1, "ICO type must be 1");
assert.ok(ico.readUInt16LE(4) >= 1, "ICO must contain at least one image");
const imageSize = ico.readUInt32LE(14);
const imageOffset = ico.readUInt32LE(18);
assert.ok(imageSize > 0 && imageOffset + imageSize <= ico.length, "ICO image data is incomplete");
assert.ok((ico[6] === 0 || ico[6] > 0) && (ico[7] === 0 || ico[7] > 0), "Windows ICO frame dimensions are invalid");
console.log("MINHAJ local assets, manifest and app icons passed.");
