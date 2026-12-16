/* MYRA PC companion: LAN-only, one-time PIN pairing and memory telemetry.
 * No shell execution or arbitrary code is accepted from paired devices.
 */
"use strict";
const net = require("node:net");
const os = require("node:os");
const crypto = require("node:crypto");

const PORT = 43771;
const pairingCode = String(crypto.randomInt(100000, 1000000));
let pairingUsed = false;
const pairedTokens = new Set();
const failedByIp = new Map();
let server;

function memoryInfo() {
  const totalBytes = os.totalmem();
  const availableBytes = os.freemem();
  return {
    ok: totalBytes > 0, totalBytes, availableBytes,
    lowMemory: totalBytes > 0 && availableBytes / totalBytes < 0.12,
    source: "windows-os"
  };
}
function localAddresses() {
  const found = [];
  for (const entries of Object.values(os.networkInterfaces())) {
    for (const item of entries || []) {
      if (item.family === "IPv4" && !item.internal) found.push(item.address);
    }
  }
  return [...new Set(found)];
}
function reply(socket, value) {
  try { socket.end(JSON.stringify(value) + "\n"); } catch (_) { socket.destroy(); }
}
function start() {
  if (server) return;
  server = net.createServer(socket => {
    socket.setTimeout(6000);
    let buffer = "";
    socket.on("timeout", () => socket.destroy());
    socket.on("error", () => {});
    socket.on("data", chunk => {
      buffer += chunk.toString("utf8");
      if (buffer.length > 8192) { reply(socket, { ok:false, error:"Request too large" }); return; }
      const newline = buffer.indexOf("\n");
      if (newline < 0) return;
      let request;
      try { request = JSON.parse(buffer.slice(0, newline)); }
      catch (_) { reply(socket, { ok:false, error:"Invalid request" }); return; }

      const ip = String(socket.remoteAddress || "unknown");
      if (request.type === "pair") {
        if (pairingUsed) { reply(socket, { ok:false, error:"এই PIN ইতিমধ্যে ব্যবহার হয়েছে। PC app restart করে নতুন PIN নাও।" }); return; }
        const attempts = failedByIp.get(ip) || 0;
        if (attempts >= 5) { reply(socket, { ok:false, error:"Too many pairing attempts. Restart the PC app to rotate the PIN." }); return; }
        if (String(request.code || "") !== pairingCode) {
          failedByIp.set(ip, attempts + 1);
          reply(socket, { ok:false, error:"Wrong pairing PIN" }); return;
        }
        const token = crypto.randomBytes(32).toString("hex");
        pairedTokens.add(token);
        pairingUsed = true;
        reply(socket, { ok:true, token, pcName:os.hostname(), memory:memoryInfo() });
        return;
      }

      const token = String(request.token || "");
      if (!pairedTokens.has(token)) { reply(socket, { ok:false, error:"Not paired" }); return; }
      if (request.type === "memory") {
        reply(socket, { ok:true, pcName:os.hostname(), memory:memoryInfo(), at:new Date().toISOString() });
        return;
      }
      if (request.type === "compute" && request.task === "text-stats") {
        const value = String(request.input || "");
        if (value.length > 200000) { reply(socket, { ok:false, error:"Input too large" }); return; }
        reply(socket, { ok:true, pcName:os.hostname(), result:{
          characters:value.length, words:(value.trim().match(/\S+/g)||[]).length,
          lines:value ? value.split(/\r?\n/).length : 0,
          sha256:crypto.createHash("sha256").update(value,"utf8").digest("hex")
        }});
        return;
      }
      reply(socket, { ok:false, error:"Unsupported task" });
    });
  });
  server.on("error", error => console.error("[MYRA PC companion]", error.message));
  server.listen(PORT, "0.0.0.0", () => console.info("[MYRA PC companion] listening on", PORT));
}
function getPairingInfo() {
  return { ok:!!server?.listening, pairingAvailable:!pairingUsed, port:PORT, code:pairingCode, addresses:localAddresses(), pcName:os.hostname() };
}
function stop() {
  for (const token of pairedTokens) pairedTokens.delete(token);
  if (server) { server.close(); server = null; }
}
module.exports = { start, stop, getPairingInfo };
