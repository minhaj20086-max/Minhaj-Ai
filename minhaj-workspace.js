/* MINHAJ AI — In-Dashboard Work View
 * Shows task activity and supported web media inside the existing dashboard.
 * It does not launch or control external desktop applications.
 */
(() => {
  "use strict";
  if (window.MinhajWorkView) return;
  const $ = id => document.getElementById(id);
  const panel = document.querySelector(".command-panel");
  if (!panel) return;

  const root = document.createElement("section");
  root.className = "minhaj-work-view";
  root.id = "minhajWorkView";
  root.innerHTML = [
    '<div class="minhaj-work-head"><strong>06 / MY WORKSPACE</strong><span id="minhajWorkState" class="minhaj-work-state">READY</span></div>',
    '<p id="minhajWorkNow" class="minhaj-work-now" aria-live="polite">MINHAJ AI-এর কাজ এখানে দেখা যাবে।</p>',
    '<div id="minhajWorkScreen" class="minhaj-work-screen"><div class="minhaj-work-placeholder"><b>IN-DASHBOARD WORKSPACE</b>কাজ শুরু হলে সমর্থিত preview এখানে দেখা যাবে</div></div>',
    '<form id="minhajWorkMediaForm" class="minhaj-work-tools"><input id="minhajWorkMediaUrl" type="url" placeholder="YouTube video link এখানে দাও" aria-label="YouTube video link"><button type="submit">SHOW HERE</button></form>',
    '<div id="minhajWorkLog" class="minhaj-work-log" aria-live="polite"></div>',
    '<small class="minhaj-work-note">সব কাজ এই ড্যাশবোর্ডের workspace-এ দেখানো হয়। শুধু অনুমোদিত embed content দেখানো সম্ভব; অন্য desktop app নিজে থেকে খোলা বা নিয়ন্ত্রণ করা হয় না।</small>'
  ].join("");
  panel.appendChild(root);

  const state = $("minhajWorkState");
  const now = $("minhajWorkNow");
  const screen = $("minhajWorkScreen");
  const log = $("minhajWorkLog");
  const MAX_LOG = 30;

  function addLog(message, status = "INFO") {
    const item = document.createElement("div");
    item.className = "minhaj-work-log-item";
    const time = document.createElement("time");
    time.textContent = new Date().toLocaleTimeString();
    const text = document.createElement("span");
    text.textContent = "[" + status + "] " + String(message || "").slice(0, 500);
    item.append(time, text);
    log.prepend(item);
    while (log.children.length > MAX_LOG) log.lastElementChild.remove();
    try {
      const old = JSON.parse(localStorage.getItem("minhaj-work-activity-v1") || "[]");
      const entries = Array.isArray(old) ? old : [];
      entries.unshift({ time: new Date().toISOString(), status, message: String(message || "").slice(0, 500) });
      localStorage.setItem("minhaj-work-activity-v1", JSON.stringify(entries.slice(0, MAX_LOG)));
    } catch (_) {}
  }

  function setCurrent(message, status = "WORKING") {
    now.textContent = String(message || "কাজ চলছে").slice(0, 500);
    state.textContent = status;
    addLog(message, status);
  }

  function youtubeId(value) {
    let url;
    try { url = new URL(value); } catch (_) { return null; }
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (host === "youtu.be") return url.pathname.split("/").filter(Boolean)[0] || null;
    if (!["youtube.com", "m.youtube.com", "music.youtube.com"].includes(host)) return null;
    if (url.pathname === "/watch") return url.searchParams.get("v");
    const match = url.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{6,20})/);
    return match ? match[1] : null;
  }

  function showYouTube(value) {
    const id = youtubeId(value);
    if (!id || !/^[\w-]{6,20}$/.test(id)) {
      setCurrent("এটি সমর্থিত YouTube ভিডিও লিংক নয়।", "CHECK LINK");
      return false;
    }
    const frame = document.createElement("iframe");
    frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id);
    frame.title = "MINHAJ AI in-dashboard YouTube player";
    frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    screen.replaceChildren(frame);
    setCurrent("YouTube ভিডিওটি MINHAJ AI ড্যাশবোর্ডের ভেতরে দেখানো হচ্ছে।", "MEDIA READY");
    return true;
  }

  $("minhajWorkMediaForm").addEventListener("submit", event => {
    event.preventDefault();
    const input = $("minhajWorkMediaUrl");
    if (showYouTube(input.value.trim())) input.value = "";
  });

  const form = $("minhajCommandForm");
  const input = $("userInput");
  if (form && input) {
    form.addEventListener("submit", () => {
      const command = input.value.trim();
      if (!command) return;
      setCurrent("নির্দেশ গ্রহণ করা হয়েছে: " + command, "WORKING");
      const id = youtubeId(command);
      if (id) showYouTube(command);
    }, true);
  }

  const reply = $("reply");
  if (reply) {
    const observer = new MutationObserver(() => {
      const content = (reply.textContent || "").trim();
      if (!content) return;
      now.textContent = content.slice(0, 500);
      state.textContent = "RESULT";
      addLog("AI ফলাফল: " + content.slice(0, 360), "RESULT");
      const match = content.match(/https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=[\w-]+|youtu\.be\/[\w-]+)/i);
      if (match) showYouTube(match[0]);
    });
    observer.observe(reply, { childList: true, subtree: true, characterData: true });
  }

  try {
    const old = JSON.parse(localStorage.getItem("minhaj-work-activity-v1") || "[]");
    if (Array.isArray(old)) old.slice(0, 8).reverse().forEach(entry => addLog(entry.message, entry.status));
  } catch (_) {}

  window.MinhajWorkView = Object.freeze({
    log: (message, status) => setCurrent(message, status || "WORKING"),
    showYouTube,
    getHistory: () => {
      try { return JSON.parse(localStorage.getItem("minhaj-work-activity-v1") || "[]"); }
      catch (_) { return []; }
    }
  });
  console.log("MINHAJ AI In-Dashboard Work View loaded.");
})();
