/* MYRA PC companion: LAN-only, one-time PIN pairing and memory telemetry.
 * No shell execution or arbitrary code is accepted from paired devices.
 */
"use strict";
const net = require("node:net");
const os = require("node:os");
const crypto = require("node:crypto");
const http = require("node:http");

const PORT = 43771;
let pairingCode = String(crypto.randomInt(100000, 1000000));
let pairingUsed = false;
let ollamaEnabled = false;
let ollamaBusy = false;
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

function ollamaRequest(path, method = "GET", payload = null) {
  return new Promise((resolve, reject) => {
    const body = payload ? JSON.stringify(payload) : null;
    const req = http.request({
      hostname:"127.0.0.1", port:11434, path, method,
      timeout:120000,
      headers: body ? { "content-type":"application/json", "content-length":Buffer.byteLength(body) } : {}
    }, res => {
      let raw = "";
      res.setEncoding("utf8");
      res.on("data", chunk => { raw += chunk; if (raw.length > 1024 * 1024) req.destroy(new Error("Ollama response too large")); });
      res.on("end", () => {
        let data;
        try { data = JSON.parse(raw || "{}"); } catch (_) { reject(new Error("Ollama returned invalid JSON")); return; }
        if (res.statusCode < 200 || res.statusCode >= 300) reject(new Error(data.error || "Ollama request failed"));
        else resolve(data);
      });
    });
    req.on("timeout", () => req.destroy(new Error("Ollama request timed out")));
    req.on("error", reject);
    if (body) req.write(body);
    req.end();
  });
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
      if (buffer.length > 32768) { reply(socket, { ok:false, error:"Request too large" }); return; }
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
        reply(socket, { ok:true, token, pcName:os.hostname(), memory:memoryInfo(), ollamaEnabled });
        return;
      }

      const token = String(request.token || "");
      if (!pairedTokens.has(token)) { reply(socket, { ok:false, error:"Not paired" }); return; }
      if (request.type === "unpair") {
        pairedTokens.delete(token);
        pairingUsed = false;
        pairingCode = String(crypto.randomInt(100000, 1000000));
        failedByIp.clear();
        reply(socket, { ok:true, pairingCodeRotated:true });
        return;
      }
      if (request.type === "memory") {
        reply(socket, { ok:true, pcName:os.hostname(), memory:memoryInfo(), ollamaEnabled, at:new Date().toISOString() });
        return;
      }
      if (request.type === "compute" && request.task === "ollama-models") {
        ollamaRequest("/api/tags").then(data => reply(socket, {
          ok:true, models:(data.models || []).map(item => item.name).filter(Boolean).slice(0,50)
        })).catch(error => reply(socket, { ok:false, error:"Ollama পাওয়া যায়নি। PC-তে Ollama চালু আছে কি না দেখুন। " + error.message }));
        return;
      }
      if (request.type === "compute" && request.task === "ollama-chat") {
        socket.setTimeout(130000);
        if (!ollamaEnabled) { reply(socket, { ok:false, error:"PC AI Worker বন্ধ আছে। Windows MYRA Settings থেকে এটি চালু করতে হবে।" }); return; }
        const prompt = String(request.prompt || "");
        const model = String(request.model || "").trim();
        if (!prompt.trim() || prompt.length > 8000 || !/^[a-zA-Z0-9._:/-]{1,100}$/.test(model)) {
          reply(socket, { ok:false, error:"Prompt বা model name সঠিক নয়; prompt সর্বোচ্চ ৮,০০০ অক্ষর।" }); return;
        }
        if (ollamaBusy) { reply(socket, { ok:false, error:"PC-তে অন্য একটি AI কাজ চলছে। সেটি শেষ হলে আবার চেষ্টা করো।" }); return; }
        ollamaBusy = true;
        ollamaRequest("/api/tags").then(tags => {
          const installed = (tags.models || []).find(item => item.name === model);
          if (!installed) throw new Error("এই model PC-তে install নেই। Ollama model list দেখে একটি installed model বেছে নাও।");
          const mem = memoryInfo();
          const safeAvailableMB = Math.floor(Math.min(mem.availableBytes, mem.totalBytes * 0.70) / (1024 * 1024));
          const modelSizeMB = Math.ceil((Number(installed.size) || 0) / (1024 * 1024));
          const estimatedNeedMB = Math.ceil(modelSizeMB * 1.20 + 512);
          if (safeAvailableMB < estimatedNeedMB) {
            throw new Error("PC-তে নিরাপদ RAM যথেষ্ট নয়। এই model-এর আনুমানিক প্রয়োজন " + estimatedNeedMB + " MB, নিরাপদ ফাঁকা RAM " + safeAvailableMB + " MB।");
          }
          return ollamaRequest("/api/chat", "POST", {
            model, stream:false, keep_alive:"5m",
            messages:[{ role:"user", content:prompt }],
            options:{ num_ctx:4096, num_predict:512 }
          });
        }).then(data => reply(socket, {
          ok:true, pcName:os.hostname(), model,
          response:String(data.message?.content || "").slice(0,16000),
          totalDuration:data.total_duration || null,
          promptEvalCount:data.prompt_eval_count || null,
          evalCount:data.eval_count || null
        })).catch(error => reply(socket, { ok:false, error:"PC AI inference ব্যর্থ: " + error.message }))
          .finally(() => { ollamaBusy = false; });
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
  return { ok:!!server?.listening, pairingAvailable:!pairingUsed, ollamaEnabled, port:PORT, code:pairingCode, addresses:localAddresses(), pcName:os.hostname() };
}
function stop() {
  for (const token of pairedTokens) pairedTokens.delete(token);
  if (server) { server.close(); server = null; }
}
function setOllamaEnabled(enabled) { ollamaEnabled = enabled === true; return { ok:true, ollamaEnabled }; }
module.exports = { start, stop, getPairingInfo, setOllamaEnabled };
