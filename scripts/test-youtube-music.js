"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync("youtube-music.js", "utf8"), sandbox);
const music = sandbox.window.MinhajYouTubeMusic;
assert.ok(music, "YouTube Music module should load");

const cases = [
  ["ইউটিউবে Shape of You চালাও", "Shape of You"],
  ["Shape of You গান চালাও", "Shape of You"],
  ["play Shape of You on YouTube", "Shape of You"],
  ["YouTube Music play Blinding Lights", "Blinding Lights"],
  ["ইউটিউবে গান চালাও", ""]
];
for (const [input, expected] of cases) {
  assert.equal(music.extractQuery(input), expected, input);
}
assert.equal(music.isPlaybackRequest("গান চালাও"), true);
assert.equal(music.isPlaybackRequest("গানের কথা লিখে দাও"), false);

const mainController = fs.readFileSync("script.js", "utf8");
assert.match(mainController, /value\.match\(\/\[\\u0980-\\u09FF\]\/g\)/, "Bengali Unicode range must be detected correctly");
assert.match(mainController, /MinhajYouTubeMusic\?\.isPlaybackRequest/, "spoken YouTube music requests must be routed");
assert.match(mainController, /MinhajCommandRouter\?\.handle/, "spoken built-in commands must reach the command router");
const visibleConsole = fs.readFileSync("v65-command-console.js", "utf8");
assert.match(visibleConsole, /legacyForm\.requestSubmit\(\)/, "visible V6.5 console must use the full ULTRON command dispatcher");
\nconsole.log("YouTube Music and command-routing tests passed.");
