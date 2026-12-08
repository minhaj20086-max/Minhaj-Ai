"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");

const server = fs.readFileSync("elevenlabs-tts-server.js", "utf8");
const panel = fs.readFileSync("feature-command-panel.js", "utf8");
const team = fs.readFileSync("ai-team.js", "utf8");
const studio = fs.readFileSync("youtube-studio.js", "utf8");
const roomServer = fs.readFileSync("elevenlabs-tts-server.js", "utf8");
const room03 = fs.readFileSync("boss-private-room.js", "utf8");
const worker = fs.readFileSync("cloudflare-worker.js", "utf8");
const whatsappService = fs.readFileSync("android-native/MyraWhatsAppNotificationService.java", "utf8");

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
assert.equal((agentsBlock[1].match(/\{ id:/g) || []).length, 16, "AI Team must contain exactly 16 agents");
assert.equal((studioBlock[1].match(/\{id:/g) || []).length, 16, "YouTube Studio must display exactly 16 members");

assert.match(room03, /const selectedPresent=present\.filter\(m=>selected\.has\(m\.id\)\)/, "ROOM 03 must identify all selected present members");
assert.match(room03, /const speakers=selectedPresent\.length\?selectedPresent:present/, "ROOM 03 must address every present member when none is individually selected");
assert.match(room03, /if\(!attendance\.size\)[\s\S]*?attendance=new Set\(members\.map\(m=>m\.id\)\)/, "ROOM 03 first question must auto-invite the team when attendance is empty");
assert.match(room03, /for\(let index=0;index<speakers\.length;index\+\+\)/, "ROOM 03 must request each selected member reply in sequence");
assert.match(team, /window\.MinhajAIMain\?\.speak/, "Team speech must use MYRA voice when available");
assert.match(roomServer, /const ALLOWED_ORIGIN = process\.env\.ALLOWED_ORIGIN \|\| "\*"/, "Hosted app clients must pass CORS by default");


const html = fs.readFileSync("index.html", "utf8");
const main = fs.readFileSync("script.js", "utf8");
const integration = fs.readFileSync("myra-feature-integration.js", "utf8");

assert.doesNotMatch(html, /dashboard\\.css|reference-dashboard\\.css|screenshot-dashboard\\.css/, "dashboard visual stylesheets must be removed");
assert.doesNotMatch(html, /class="(?:core-stage|orbit|code-rain)|class="orbit\\b/, "dashboard orbital and code-rain visuals must be removed");
assert.match(html, /id="minhajCommandForm"/, "main assistant command form must remain");
assert.match(html, /id="hudMicBtn"/, "voice microphone control must remain");
assert.match(html, /id="settingsDialog"/, "settings and feature controls must remain");
assert.match(html, /id="myraWhatsAppSave"/, "WhatsApp assistant controls must remain");
assert.match(html, /src="myra-feature-integration\\.js"/, "feature integration must remain loaded");

for (const moduleName of [
  "myra-ai-teacher.js", "myra-emotional-companion.js",
  "myra-ai-security-center.js", "myra-multi-agent.js",
  "myra-ai-task-orchestrator.js", "myra-ai-team-dashboard.js",
  "myra-task-automation.js", "myra-productivity.js",
  "myra-system-health.js", "myra-voice-studio.js",
  "myra-music-producer.js", "myra-brain-games.js",
  "myra-daily-wellness.js", "myra-funny-character.js",
  "myra-horror-story-character.js", "workflow-builder.js",
  "social-media-manager.js", "music-assistant.js", "pc-control.js",
  "voice-call.js", "voice-chat.js", "voice-command-center.js", "voice-speaker.js"
]) {
  assert.ok(html.includes('src="' + moduleName + '"'), moduleName + " must be loaded by the app");
}
assert.match(main, /MinhajFeatureIntegration\?\.buildPromptContext/, "main AI prompt must receive loaded feature context");
assert.match(main, /MinhajAISocialMedia\?\.detect/, "main chat must route social content requests to the social specialist");
assert.match(main, /MinhajAIMusicAssistant\?\.detect/, "main chat must route music requests to the music specialist");
assert.match(integration, /registerProvider\(role/, "task orchestrator must register specialist providers");
assert.match(integration, /registerAgent\(role/, "multi-agent core must register specialist handlers");
assert.match(integration, /shared backend/, "specialist roles must disclose that they share one backend");
assert.match(integration, /No files, settings, or external actions are executed/, "integration must remain a proposal-only connector");
assert.match(integration, /window\.MinhajAIRequest = async prompt/, "legacy text modules must receive the shared AI bridge");
assert.match(integration, /MinhajAIMusicProducer\?\.setProvider/, "music producer planning must use the shared AI bridge");
assert.match(integration, /audioGenerated: false/, "music adapter must not claim it rendered audio");

console.log("MINHAJ security, team, and feature integration tests passed.");
