"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");

const server = fs.readFileSync("elevenlabs-tts-server.js", "utf8");
const panel = fs.readFileSync("feature-command-panel.js", "utf8");
const team = fs.readFileSync("ai-team.js", "utf8");
const studio = fs.readFileSync("youtube-studio.js", "utf8");

function routeBlock(path, nextPath) {
  const start = server.indexOf('pathname === "' + path + '"');
  assert.notEqual(start, -1, "route exists: " + path);
  const end = server.indexOf('pathname === "' + nextPath + '"', start + 1);
  return server.slice(start, end === -1 ? server.length : end);
}

for (const [path, next] of [
  ["/api/build/windows", "/api/upgrade/propose"],
  ["/api/upgrade/propose", "/api/upgrade/apply"],
  ["/api/upgrade/apply", "/api/upgrade/plan"]
]) {
  assert.match(routeBlock(path, next), /requireBoss\(req, res\)/, path + " must require BOSS authentication");
}

assert.match(panel, /X-Minhaj-Admin-Key/, "Commander Box must send BOSS auth header");
assert.match(panel, /window\.prompt/, "BOSS key must be requested interactively, not hard-coded");
assert.doesNotMatch(panel, /MINHAJ_ADMIN_TOKEN\s*[:=]\s*["'][^"']+["']/, "admin secret must not be hard-coded in frontend");

const agentsBlock = team.match(/const agents = \[([\s\S]*?)\n  \];/);
const studioBlock = studio.match(/const members = \[([\s\S]*?)\n  \];/);
assert.ok(agentsBlock && studioBlock, "team registries must exist");
assert.equal((agentsBlock[1].match(/\{ id:/g) || []).length, 17, "AI Team must contain exactly 17 agents");
assert.equal((studioBlock[1].match(/\{id:/g) || []).length, 16, "YouTube Studio must display exactly 16 members");

console.log("MINHAJ security and 17-member AI Team tests passed.");
