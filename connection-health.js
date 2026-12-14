/* MINHAJ AI backend connection monitor. Never marks the server online without a successful /health response. */
(() => {
  "use strict";
  const endpoint = String(window.MINHAJ_AI_TTS_ENDPOINT || "").trim();
  const healthUrl = endpoint.replace(/\/api\/tts\/?$/, "/health");
  let checking = false;
  async function check() {
    if (checking || !healthUrl || !/^https:\/\//i.test(healthUrl)) return;
    checking = true;
    const label = document.getElementById("backendStatus");
    const network = document.getElementById("networkState");
    const dot = document.querySelector(".top-status .pulse");
    if (label) label.textContent = "CHECKING BACKEND";
    try {
      const response = await fetch(healthUrl, {
        method: "GET",
        cache: "no-store",
        headers: { "Accept": "application/json" },
        signal: AbortSignal.timeout(9000)
      });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const data = await response.json();
      if (data.ok !== true) throw new Error("Health check did not return ok=true");
      const chat = data.chatConfigured === true;
      const tts = data.ttsConfigured === true || !!window.MyraMithiTiny?.speak;
      if (label) label.textContent = chat && tts ? "BACKEND + AI + VOICE ONLINE" : chat ? "BACKEND + AI ONLINE · VOICE NOT READY" : "BACKEND ONLINE · AI NOT CONFIGURED";
      if (network) network.textContent = "CONNECTED";
      if (dot) { dot.classList.remove("offline"); dot.classList.add("online"); }
      window.dispatchEvent(new CustomEvent("minhaj-backend-health", { detail: { ok: true, chatConfigured: chat, ttsConfigured: tts, service: data.service || "" } }));
    } catch (error) {
      if (label) label.textContent = "BACKEND OFFLINE · " + String(error.message || "CONNECTION ERROR").slice(0, 48);
      if (network) network.textContent = "OFFLINE";
      if (dot) { dot.classList.remove("online"); dot.classList.add("offline"); }
      window.dispatchEvent(new CustomEvent("minhaj-backend-health", { detail: { ok: false, error: String(error.message || "connection failed") } }));
    } finally {
      checking = false;
    }
  }
  window.MinhajConnectionHealth = Object.freeze({ check });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", check, { once: true });
  else check();
  window.setInterval(check, 60000);
})();