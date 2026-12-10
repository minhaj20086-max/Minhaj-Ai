/* Minhaj AI v6.0 — Programming Console (ভিজ্যুয়াল + কমান্ড বক্স + সিস্টেম প্যানেল)
   script.js-এর আগে লোড হয়, কারণ script.js window.addMessage ডাকে। */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pad = n => String(n).padStart(2, "0");
  const now = () => { const d = new Date(); return pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds()); };
  const main = () => window.MinhajAIMain;
  const state = { energy: 0.15, listening: false, speaking: false };

  const out = $("out");
  function scrollDown() { if (out) out.scrollTop = out.scrollHeight; }
  function line(cls, who, text) {
    const p = document.createElement("p"); p.className = "ln " + cls;
    if (who) { const b = document.createElement("b"); b.textContent = who + " :"; p.appendChild(b); p.appendChild(document.createTextNode(" ")); }
    const s = document.createElement("span"); p.appendChild(s);
    out.appendChild(p);
    while (out.children.length > 150) out.firstChild.remove();
    scrollDown();
    return s;
  }
  function typeInto(el, text) {
    text = String(text);
    if (reduce || text.length > 900) { el.textContent = text; scrollDown(); return; }
    let i = 0;
    const step = () => { i = Math.min(text.length, i + 3); el.textContent = text.slice(0, i); scrollDown(); if (i < text.length) setTimeout(step, 14); };
    step();
  }
  window.addMessage = (text, role = "assistant") => {
    if (!out) return;
    if (role === "user") line("user", "Minhaj", text).textContent = String(text ?? "");
    else typeInto(line("bot", "Myra", ""), text ?? "");
  };
  const sys = text => line("sys", "", "[" + now() + "] " + text);
  window.MyraConsole = { sys };

  const logBox = $("logList");
  function log(msg) {
    if (!logBox) return;
    const d = document.createElement("div"); d.textContent = "[INFO] " + msg; logBox.appendChild(d);
    while (logBox.children.length > 4) logBox.firstChild.remove();
  }
  log("System Ready"); log("Minhaj AI Online"); log("Listening: off"); log("Waiting Input...");
  const status = $("mainStatus"), cstate = $("consoleState");
  if (status) new MutationObserver(() => {
    const t = (status.textContent || "").trim(); if (!t) return;
    log(t.slice(0, 44)); if (cstate) cstate.textContent = t === "প্রস্তুত" ? "READY" : "BUSY";
  }).observe(status, { childList: true, characterData: true, subtree: true });
  const anim = $("voiceAnimation");
  if (anim) new MutationObserver(() => {
    state.speaking = anim.classList.contains("active");
    document.body.classList.toggle("speaking", state.speaking);
  }).observe(anim, { attributes: true, attributeFilter: ["class"] });

  const code = $("codeText");
  if (code) {
    const lines = [
      "import minhaj_ai", "", "class MyraAI:", "  Attributes:", "    - intelligent : True", "    - version     : v6.0", "    - developer   : Minhaj Ahmed", "",
      "  def __init__(self):", '    self.name   = "Minhaj AI"', '    self.status = "Online"', "",
      ">>> Initializing Minhaj AI Core...", ">>> Loading Modules...", ">>> Connecting to System...", ">>> Ready!"
    ];
    const full = lines.join("\n");
    const paint = n => {
      const s = full.slice(0, n).split("\n").map(l => l.startsWith(">>> Ready!") ? '<span class="ok">' + l + "</span>" : l.replace(/^(import|class|def)\b/, '<span class="kw">$1</span>')).join("\n");
      code.innerHTML = s.replace(/&(?!amp;)/g, "&amp;") + (n < full.length ? "▌" : "");
    };
    if (reduce) paint(full.length); else { let n = 0; (function t() { n += 2; paint(Math.min(n, full.length)); if (n < full.length) setTimeout(t, 22); })(); }
  }

  const t0 = Date.now();
  const cpu = $("sCpu"), ram = $("sRam"), net = $("sNet"), up = $("sUp"), clock = $("clock");
  if (cpu) cpu.textContent = (navigator.hardwareConcurrency || "?") + " cores";
  function tick() {
    const s = Math.floor((Date.now() - t0) / 1000);
    if (up) up.textContent = pad(Math.floor(s / 3600)) + ":" + pad(Math.floor(s / 60) % 60) + ":" + pad(s % 60);
    if (clock) { const d = new Date(), h = d.getHours() % 12 || 12; clock.textContent = pad(h) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds()) + (d.getHours() < 12 ? " am" : " pm"); }
    if (ram) {
      const m = performance.memory;
      ram.textContent = m ? Math.round(m.usedJSHeapSize / 1048576) + " MB (JS)" : (navigator.deviceMemory ? "~" + navigator.deviceMemory + " GB" : "—");
    }
  }
  setInterval(tick, 1000); tick();
  const wifi = $("wifi");
  function netUpdate() {
    const on = navigator.onLine, c = navigator.connection;
    if (net) net.textContent = on ? "online" + (c?.effectiveType ? " (" + c.effectiveType + ")" : "") : "offline";
    wifi?.classList.toggle("off", !on);
    const srv = $("srvState"); if (srv) srv.textContent = on ? "Online" : "Offline";
  }
  addEventListener("online", () => { netUpdate(); log("Network online"); });
  addEventListener("offline", () => { netUpdate(); log("Network offline"); });
  netUpdate();
  navigator.getBattery?.().then(b => {
    const up = () => { const p = Math.round(b.level * 100); $("batTxt").textContent = p + "%"; $("batFill").style.setProperty("--lv", Math.max(4, p) + "%"); };
    up(); b.addEventListener("levelchange", up);
  }).catch(() => {});
  if (!navigator.getBattery) { const t = $("batTxt"); if (t) t.textContent = "AC"; }
  try { const n = window.MyraMemory?.getFacts?.().length; const m = $("cMem"); if (m) m.textContent = n ? n + " facts" : "local"; } catch (_) {}
  try { const v = window.MyraSettings?.get?.().voiceCharacter; const e = $("cVoice"); if (e && v) e.textContent = v === "minhaj" ? "Minhaj" : "Myra"; } catch (_) {}

  const noise = $("windNoise"), map = $("windMap");
  if (noise && map && !reduce) {
    let t = 0;
    (function w() {
      t += 0.012;
      noise.setAttribute("baseFrequency", (0.008 + Math.sin(t * 0.7) * 0.003).toFixed(5) + " " + (0.016 + Math.cos(t * 0.5) * 0.006).toFixed(5));
      map.setAttribute("scale", (14 + Math.sin(t * 1.3) * 6 + Math.sin(t * 3.1) * 2).toFixed(2));
      requestAnimationFrame(w);
    })();
  }

  const sc = $("stars");
  if (sc) {
    const x = sc.getContext("2d"); let W = 0, H = 0, stars = [];
    const rs = () => {
      const r = sc.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      W = sc.width = Math.max(10, r.width * d); H = sc.height = Math.max(10, r.height * d);
      stars = Array.from({ length: Math.round(W * H / 9000) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.6 * d + .3, p: Math.random() * 6.28, s: .6 + Math.random() * 1.6 }));
    };
    addEventListener("resize", rs); rs();
    (function f(ts) {
      x.clearRect(0, 0, W, H);
      for (const s of stars) { const a = reduce ? .6 : .25 + .75 * (Math.sin(ts * .001 * s.s + s.p) * .5 + .5); x.fillStyle = "rgba(160,225,255," + a.toFixed(3) + ")"; x.beginPath(); x.arc(s.x, s.y, s.r, 0, 6.2832); x.fill(); }
      requestAnimationFrame(f);
    })(0);
  }

  function makeEq(canvas, bars, h2) {
    if (!canvas) return () => {};
    const x = canvas.getContext("2d"), vals = Array(bars).fill(0.1); let W = 0, H = 0;
    const rs = () => { const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = canvas.width = Math.max(10, r.width * d); H = canvas.height = Math.max(10, r.height * d); };
    addEventListener("resize", rs); rs();
    return ts => {
      x.clearRect(0, 0, W, H);
      const bw = W / bars, e = state.energy;
      for (let i = 0; i < bars; i++) {
        const target = (0.08 + e * (0.35 + 0.65 * Math.abs(Math.sin(ts * .004 + i * .7) * Math.cos(ts * .0023 + i * .31))));
        vals[i] += (target - vals[i]) * .18;
        const bh = Math.max(h2 ? 4 : 2, vals[i] * H * (h2 ? .9 : 1)), y = h2 ? (H - bh) / 2 : H - bh;
        const g = x.createLinearGradient(0, y, 0, y + bh); g.addColorStop(0, "#6fe9ff"); g.addColorStop(1, "#1d6bff");
        x.fillStyle = g; x.fillRect(i * bw + bw * .2, y, bw * .6, bh);
      }
    };
  }
  const eqs = [makeEq($("eqBig"), 40, false), makeEq($("eqBar"), 60, true)];
  (function e(ts) {
    const target = state.speaking ? 1 : state.listening ? .6 : .14;
    state.energy += (target - state.energy) * .08;
    eqs.forEach(f => f(ts)); requestAnimationFrame(e);
  })(0);

  const gc = $("globe");
  if (gc) {
    const g = gc.getContext("2d"); let W = 0, d = 1;
    const rs = () => { const r = gc.getBoundingClientRect(); d = Math.min(devicePixelRatio || 1, 2); gc.width = Math.max(10, r.width * d); gc.height = Math.max(10, r.height * d); W = Math.min(gc.width, gc.height); };
    addEventListener("resize", rs); rs();
    const hash = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
    const lerp = (a, b, t) => a + (b - a) * t, fade = t => t * t * (3 - 2 * t);
    const vn = (px, py, pz) => { const xi = Math.floor(px), yi = Math.floor(py), zi = Math.floor(pz), xf = fade(px - xi), yf = fade(py - yi), zf = fade(pz - zi), h = (a, b, c) => hash(xi + a, yi + b, zi + c);
      return lerp(lerp(lerp(h(0,0,0), h(1,0,0), xf), lerp(h(0,1,0), h(1,1,0), xf), yf), lerp(lerp(h(0,0,1), h(1,0,1), xf), lerp(h(0,1,1), h(1,1,1), xf), yf), zf); };
    const land = (px, py, pz) => (vn(px * 2.2, py * 2.2, pz * 2.2) * .6 + vn(px * 5, py * 5, pz * 5) * .4) > .52;
    const N = 2600, pts = [];
    for (let i = 0; i < N; i++) { const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5)); const px = Math.cos(a) * r, pz = Math.sin(a) * r; pts.push({ x: px, y, z: pz, land: land(px, y, pz) }); }
    const TILT = -0.41, cT = Math.cos(TILT), sT = Math.sin(TILT); let rot = 0, last = performance.now();
    const ring = (cx, cy, rx, ry, front, col, lw) => { g.save(); g.translate(cx, cy); g.rotate(-0.2); g.strokeStyle = col; g.lineWidth = lw * d; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, front ? 0 : Math.PI, front ? Math.PI : 6.2832); g.stroke(); g.restore(); };
    (function f(ts) {
      const dt = Math.min(ts - last, 50); last = ts; if (!reduce) rot += dt * 0.00022;
      const w = gc.width, h = gc.height, cx = w / 2, cy = h * 0.47, R = W * 0.33;
      g.clearRect(0, 0, w, h);
      g.strokeStyle = "rgba(60,170,255,.55)"; g.lineWidth = d;
      for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(cx, cy + R * 1.18, R * (1.0 + k * .28), R * (.2 + k * .06), 0, 0, 6.2832); g.stroke(); }
      ring(cx, cy, R * 1.55, R * .42, false, "rgba(110,225,255,.55)", 1.6);
      const gl = g.createRadialGradient(cx, cy, R * .8, cx, cy, R * 1.3); gl.addColorStop(0, "rgba(40,150,255,.35)"); gl.addColorStop(1, "rgba(40,150,255,0)");
      g.fillStyle = gl; g.beginPath(); g.arc(cx, cy, R * 1.3, 0, 6.2832); g.fill();
      const ocean = g.createRadialGradient(cx - R * .3, cy - R * .3, R * .1, cx, cy, R); ocean.addColorStop(0, "#0e3a78"); ocean.addColorStop(1, "#041634");
      g.fillStyle = ocean; g.beginPath(); g.arc(cx, cy, R, 0, 6.2832); g.fill();
      const cr = Math.cos(rot), sr = Math.sin(rot);
      for (const p of pts) {
        const x1 = p.x * cr + p.z * sr, z1 = -p.x * sr + p.z * cr, y2 = p.y * cT - z1 * sT, z2 = p.y * sT + z1 * cT; if (z2 < 0) continue;
        const a = .18 + z2 * .82; g.fillStyle = p.land ? "rgba(110,225,255," + a + ")" : "rgba(40,110,200," + a * .4 + ")";
        const s = (p.land ? 1.9 : 1.2) * d * (.6 + z2 * .6); g.fillRect(cx + x1 * R - s / 2, cy + y2 * R - s / 2, s, s);
      }
      g.strokeStyle = "rgba(95,200,255,.55)"; g.lineWidth = d; g.beginPath(); g.arc(cx, cy, R, 0, 6.2832); g.stroke();
      ring(cx, cy, R * 1.55, R * .42, true, "rgba(110,225,255,.9)", 1.8);
      requestAnimationFrame(f);
    })(performance.now());
  }

  const input = $("userInput");
  $("minhajCommandForm")?.addEventListener("submit", e => { e.preventDefault(); main()?.sendMessage?.(); });
  const mic = $("voiceCommandBtn");
  async function listen(on) {
    if (on) { const ok = await main()?.startListening?.(); state.listening = !!ok; }
    else { main()?.stopListening?.(); state.listening = false; }
    mic?.classList.toggle("live", state.listening);
    log("Listening: " + (state.listening ? "on" : "off"));
  }
  addEventListener("DOMContentLoaded", () => {
    mic?.addEventListener("click", () => listen(!state.listening));
    $("myraPowerButton")?.addEventListener("click", () => { main()?.stopListening?.(); state.listening = false; mic?.classList.remove("live"); state.speaking = false; });
    addEventListener("minhaj-voice-listening-error", () => { state.listening = false; mic?.classList.remove("live"); });
    document.querySelectorAll("[data-mod]").forEach(b => b.addEventListener("click", () => runModule(b.dataset.mod)));
    input?.focus();
  });
  function printInfo(title, rows) { sys(title); rows.forEach(r => sys("  " + r)); }
  async function runModule(m) {
    document.querySelectorAll("[data-mod]").forEach(b => b.classList.toggle("on", b.dataset.mod === m));
    if (m === "core") { input?.focus(); sys("AI CORE: প্রস্তুত — কমান্ড লেখো বা মাইক চাপো।"); }
    else if (m === "memory") { window.MyraSettings?.open?.(); document.querySelector('#myraSettingsOverlay [data-tab="memory"]')?.click(); }
    else if (m === "process") printInfo("PROCESS", ["status: " + (cstate?.textContent || "READY"), "listening: " + (state.listening ? "on" : "off"), "speaking: " + (state.speaking ? "yes" : "no")]);
    else if (m === "security") printInfo("SECURITY", ["API key শুধু সার্ভারে থাকে, ব্রাউজারে নয়", "সার্ভার শুধু অনুমোদিত origin থেকে অনুরোধ নেয় (CORS)"]);
    else if (m === "network") {
      sys("NETWORK: সার্ভার পরীক্ষা করছি…");
      try {
        const u = new URL(window.MINHAJ_AI_CHAT_ENDPOINT || "").origin + "/health";
        const r = await fetch(u, { cache: "no-store", signal: AbortSignal.timeout(9000) }); const j = await r.json();
        printInfo("NETWORK", ["server: " + (r.ok ? "ok" : "HTTP " + r.status), ...Object.entries(j).filter(([, v]) => typeof v !== "object").slice(0, 6).map(([k, v]) => k + ": " + v)]);
      } catch (e) { sys("NETWORK: সার্ভারে পৌঁছানো যায়নি (" + (e?.name || "error") + ")"); }
    } else if (m === "system") {
      if (window.MyraDesktop?.diagnosePC) {
        sys("SYSTEM: Windows রিপোর্ট নিচ্ছি…");
        try { const r = await window.MyraDesktop.diagnosePC(); const rep = r.report || {}; printInfo("SYSTEM", Object.entries(rep).filter(([, v]) => ["string", "number"].includes(typeof v)).slice(0, 8).map(([k, v]) => k + ": " + v)); }
        catch (e) { sys("SYSTEM: " + (e?.message || "রিপোর্ট পাওয়া যায়নি")); }
      } else printInfo("SYSTEM", ["cpu: " + (navigator.hardwareConcurrency || "?") + " cores", "platform: " + (navigator.platform || "?"), "language: " + navigator.language, "online: " + navigator.onLine]);
    }
  }
  sys("Minhaj AI v6.0 প্রস্তুত। কমান্ড লেখো…");
})();