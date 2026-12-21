/* MINHAJ AI — YouTube Music search launcher.
   Searches YouTube and automatically attempts to play the first embeddable result.
   Browser autoplay restrictions may still require a user gesture.
   No scraping, downloading, or unlicensed audio extraction.
*/
(() => {
  "use strict";
  if (window.MinhajYouTubeMusic) return;

  // YouTube is an ACTION, not a default destination for ordinary text.
  // Require an explicit play/search request plus a music/YouTube target.
  // Writing requests must always remain with the AI writer.
  const writingPattern = /(?:গান|গানের কথা|লিরিক্স|lyrics|song).{0,50}(?:লিখ|লেখ|রচ|বানাও|তৈরি কর|compose|write)|(?:লিখে দাও|লিখে দিবে|লিখে দেবে|লিখে দিও|রচনা কর|write|compose).{0,50}(?:গান|লিরিক্স|lyrics|song)/i;
  const musicTargetPattern = /(?:ইউটিউব|ইউটুব|ইউ টিউব|youtube|গান|গানটা|গানটি|মিউজিক|song|music)/i;
  const musicActionPattern = /(?:সার্চ করো|সার্চ করে|সার্চ|খুঁজে দাও|খুঁজে|চালাও|চালিয়ে দাও|চালিয়ে দাও|বাজাও|শোনাও|শুনাও|প্লে করো|প্লে|শুনতে চাই|শোনাতে চাই|play|search)/i;
  const explicitMusicPrefix = /^(?:গান|youtube search|play)\s*[:：]/i;
  let youtubeApiKeyInvalid = false;

  function isPlaybackRequest(message) {
    const value = String(message || "").trim();
    // Greetings are conversation, never music/search commands.
    if (/^(?:হাই|হ্যালো|আসসালামু আলাইকুম|সালাম|hi|hey|hello)[!,.?؟\s।]*$/i.test(value)) return false;
    if (!value || writingPattern.test(value)) return false;
    if (explicitMusicPrefix.test(value)) return true;
    return musicTargetPattern.test(value) && musicActionPattern.test(value);
  }

  function extractQuery(message) {
    let value = String(message || "").trim();
    // Remove the command wrapper, keeping only the actual song name.
    value = value.replace(/^(?:please\s+)?(?:ইউটিউব(?:ে|ের)?|youtube(?:\s+music)?)(?:\s+এ|\s+তে)?\s*/i, "");
    value = value.replace(/^(?:এই\s+)?(?:গান|মিউজিক|song|music)\s*(?:(?:টা|টি|খানা)\s*)?/i, "");
    value = value.replace(/^(?:চালাও|বাজাও|শোনাও|শুনাও|প্লে|play)(?:\s+(?:করে|করো|করুন|দাও))?\s*/i, "");
    value = value.replace(/\s*(?:ইউটিউবে|youtube(?:\s+music)?(?:\s+এ|\s+তে)?|on\s+youtube)$/i, "");
    // Handle natural Bengali endings such as “গান টা প্লে করো” and “গানটি চালাও”.
    value = value.replace(/\s*(?:(?:এই\s+)?গান\s*(?:টা|টি|খানা)?\s*)?(?:প্লে|চালাও|বাজাও|শোনাও|শুনাও|শুনতে\s+চাই|play|start)(?:\s+(?:করে|করো|করুন|দাও|দিয়ে\s+দাও|চালিয়ে\s+দাও))?\s*$/i, "");
    value = value.replace(/\s*(?:গান\s*(?:টা|টি|খানা|গুলো)?|মিউজিক|song|music)$/i, "");
    value = value.replace(/^play\s+/i, "");
    return value.replace(/^[\s:：,.-]+|[\s:：,.-]+$/g, "").slice(0, 180);
  }

  function ensurePlayer() {
    let panel = document.getElementById("myraYouTubePlayer");
    if (panel) return panel;
    panel = document.createElement("section");
    panel.id = "myraYouTubePlayer";
    panel.setAttribute("aria-label", "MYRA monitor music player");
    panel.innerHTML = '<div class="myra-yt-head"><strong>♫ MYRA MUSIC</strong><button type="button" data-yt-stop>বন্ধ করো</button></div><p class="myra-yt-title"></p><div class="myra-yt-frame"><iframe title="MYRA monitor media" allow="autoplay; encrypted-media; picture-in-picture; web-share" allowfullscreen></iframe></div><p class="myra-yt-autostatus" aria-live="polite"></p><div class="myra-yt-results"></div>';
    const style = document.createElement("style");
    style.textContent = '#myraYouTubePlayer{position:relative;width:100%;height:100%;min-height:100%;overflow:auto;padding:8px;background:#000;color:#e8f8ff;border:0;border-radius:0;box-shadow:none;font:14px system-ui}#myraYouTubePlayer .myra-yt-head{display:flex;align-items:center;justify-content:space-between;gap:12px}#myraYouTubePlayer button{color:#b9efff;background:#102b3b;border:1px solid #287b9b;border-radius:8px;padding:8px 11px;cursor:pointer}#myraYouTubePlayer .myra-yt-title{margin:8px 0;font-weight:600}#myraYouTubePlayer .myra-yt-frame{width:100%;aspect-ratio:16/9;background:#000;overflow:hidden}#myraYouTubePlayer iframe{width:100%;height:100%;border:0}#myraYouTubePlayer .myra-yt-results{display:grid;gap:6px;margin:10px 0}#myraYouTubePlayer .myra-yt-result{display:flex;align-items:center;gap:9px;width:100%;text-align:left}#myraYouTubePlayer .myra-yt-result img{width:88px;aspect-ratio:16/9;object-fit:cover;border-radius:5px}#myraYouTubePlayer .myra-yt-result span{font-size:12px}';
    document.head.appendChild(style);
    const monitor = document.getElementById("myraMonitorScreen");
    (monitor || document.body).appendChild(panel);
    panel.querySelector("[data-yt-stop]").addEventListener("click", () => { panel.querySelector("iframe").src = "about:blank"; panel.remove(); });
    return panel;
  }

  async function openAndroidYouTube(url) {
    const bridge = window.Capacitor?.Plugins?.MyraCommander;
    if (!bridge?.openYouTube) return false;
    try {
      const result = await bridge.openYouTube({ url });
      return result?.opened === true;
    } catch (error) {
      console.warn("Native YouTube launch failed:", error);
      return false;
    }
  }

  async function play(query, options = {}) {
    // Final safety gate: no caller (including an AI-generated action) can
    // open YouTube unless the original user message passed explicit intent routing.
    if (options?.explicitIntent !== true) {
      return { ok: false, blocked: true, error: "YouTube চালাতে হলে BOSS-কে স্পষ্টভাবে গান সার্চ বা চালাতে বলতে হবে।" };
    }
    const title = String(query || "").trim().slice(0, 180);
    if (!title) return { ok: false, needsQuery: true, message: "গানের নাম লিখুন।" };
    const endpoint = String(window.MINHAJ_AI_YOUTUBE_SEARCH_ENDPOINT || "").trim();
    const publicSearchInstances = [
      "https://inv.nadeko.net",
      "https://invidious.nerdvpn.de",
      "https://yt.chocolatemoo53.com",
      "https://invidious.tiekoetter.com"
    ];
    const panel = ensurePlayer();
    panel.hidden = false;
    panel.querySelector(".myra-yt-title").textContent = "খুঁজছি: " + title;
    panel.querySelector(".myra-yt-results").textContent = "YouTube-এ গান খোঁজা হচ্ছে…";
    panel.querySelector("iframe").src = "about:blank";
    try {
      let results = [];
      let lastSearchError = null;
      // Try the configured key-backed endpoint first, then always try free public
      // search instances if the API key is invalid, quota-limited, or unavailable.
      if (endpoint && !youtubeApiKeyInvalid) {
        try {
          const response = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query: title }),
            cache: "no-store",
            signal: AbortSignal.timeout(10000)
          });
          const data = await response.json();
          if (response.status === 503 && data.code === "YOUTUBE_API_KEY_INVALID") youtubeApiKeyInvalid = true;
          if (!response.ok || !data.ok) throw new Error(data.error || "YouTube search failed");
          results = Array.isArray(data.items) ? data.items : [];
        } catch (error) { lastSearchError = error; }
      }
      if (!results.length) {
        const attempts = await Promise.allSettled(publicSearchInstances.map(async base => {
          const url = base + "/api/v1/search?q=" + encodeURIComponent(title) + "&type=video&region=BD";
          const response = await fetch(url, {
            method: "GET", cache: "no-store",
            headers: { "Accept": "application/json" },
            signal: AbortSignal.timeout(8000)
          });
          if (!response.ok) throw new Error("Search server returned " + response.status);
          const data = await response.json();
          const videos = Array.isArray(data) ? data.filter(item => item && item.type === "video" && item.videoId) : [];
          if (!videos.length) throw new Error("No video results");
          return videos.slice(0, 8).map(item => ({
            videoId: item.videoId,
            title: item.title || "YouTube গান",
            channel: item.author || "",
            thumbnail: (item.videoThumbnails || []).slice().sort((a,b) => (b.width || 0) - (a.width || 0))[0]?.url || ""
          }));
        }));
        const successful = attempts.find(item => item.status === "fulfilled");
        if (successful) results = successful.value;
        else if (attempts.length) lastSearchError = attempts[0].reason || lastSearchError;
      }
      if (!results.length) {
        panel.querySelector(".myra-yt-title").textContent = title;
        panel.querySelector(".myra-yt-autostatus").textContent = "মনিটরের ভেতরে সার্চ ফলাফল পাওয়া যায়নি। পরে আবার চেষ্টা করো।";
        panel.querySelector(".myra-yt-results").textContent = "";
        return { ok: false, query: title, error: String(lastSearchError?.message || "Search unavailable") };
      }
      const list = panel.querySelector(".myra-yt-results");
      list.replaceChildren();
      if (!results.length) { list.textContent = "কোনো Embed করা যায় এমন ভিডিও পাওয়া যায়নি। YouTube লিংক ব্যবহার করো।"; return { ok: false, query: title, url: "" }; }
      const playVideo = async item => {
        const videoId = String(item.videoId || "").trim();
        if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
          panel.querySelector(".myra-yt-autostatus").textContent = "YouTube থেকে সঠিক ভিডিও পাওয়া যায়নি।";
          return false;
        }
        panel.dataset.selectedVideoId = videoId;
        panel.querySelector(".myra-yt-title").textContent = item.title;
        const watchUrl = "https://www.youtube.com/watch?v=" + encodeURIComponent(videoId) + "&autoplay=1";
        panel.querySelector(".myra-yt-autostatus").textContent = "মনিটরে চালু হচ্ছে…";
        panel.querySelector(".myra-yt-results").replaceChildren();
        panel.querySelector("iframe").src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(videoId) + "?autoplay=1&playsinline=1&rel=0";
        return true;
      };
      results.forEach((item, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "myra-yt-result";
        const img = document.createElement("img");
        img.src = item.thumbnail;
        img.alt = "";
        const label = document.createElement("span");
        label.textContent = item.title + (item.channel ? " — " + item.channel : "");
        button.append(img, label);
        button.addEventListener("click", () => playVideo(item));
        list.appendChild(button);
      });
      const isAndroid = /Android/i.test(navigator.userAgent || "") || window.Capacitor?.getPlatform?.() === "android";
      await playVideo(results[0]);
      return { ok: true, autoplayAttempted: true, monitorPlayback: true, query: title, videoId: results[0].videoId, title: results[0].title, url: "https://www.youtube.com/watch?v=" + encodeURIComponent(results[0].videoId) };
    } catch (error) {
      panel.querySelector(".myra-yt-results").textContent = "সার্চ চালু হয়নি: " + String(error.message || error);
      return { ok: false, query: title, error: String(error.message || error), url: panel.querySelector("[data-yt-open]").href };
    }
  }
  async function openChannelSetup() {
    const url = "https://www.youtube.com/create_channel";
    if (window.MyraDesktop?.openBrowser) {
      await window.MyraDesktop.openBrowser(url);
      return { ok: true, url };
    }
    const opened = window.open(url, "_blank");
    if (opened) { try { opened.opener = null; } catch (_) {} }
    else window.location.assign(url);
    return { ok: true, url, openedInCurrentTab: !opened };
  }

  window.MinhajYouTubeMusic = Object.freeze({ isPlaybackRequest, extractQuery, play, openChannelSetup });
})();
