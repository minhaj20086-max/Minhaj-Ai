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
  ["Shape of You গান চালাও", "Shape of You"],\n  ["Bekaraar Kare Kyu Ham গানটি চালাও", "Bekaraar Kare Kyu Ham"],\n  ["Bekaraar Kare Kyu Ham গানটা চালাও", "Bekaraar Kare Kyu Ham"],
  ["play Shape of You on YouTube", "Shape of You"],
  ["YouTube Music play Blinding Lights", "Blinding Lights"],
  ["ইউটিউবে গান চালাও", ""]
];
for (const [input, expected] of cases) {
  assert.equal(music.extractQuery(input), expected, input);
}
assert.equal(music.isPlaybackRequest("গান চালাও"), true);
assert.equal(music.isPlaybackRequest("গানের কথা লিখে দাও"), false);
console.log("YouTube Music command tests passed.");
