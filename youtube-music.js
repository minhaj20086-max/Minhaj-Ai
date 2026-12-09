/* MINHAJ AI — YouTube Music search launcher.
   Opens official YouTube Music search results; BOSS chooses the exact track to play.
   No scraping, downloading, or unlicensed audio extraction.
*/
(() => {
  "use strict";
  if (window.MinhajYouTubeMusic) return;

  const playbackPattern = /(?:youtube|ইউটিউব|গান|মিউজিক|song|music).*(?:সার্চ|খুঁজে|চালাও|বাজাও|শোনাও|play|search)|(?:সার্চ|খুঁজে|search|play|চালাও|বাজাও|শোনাও).*(?:youtube|ইউটিউব|গান|মিউজিক|song|music)/i;

  function isPlaybackRequest(message) {
    return playbackPattern.test(String(message || "").trim());
  }

  function extractQuery(message) {
    let value = String(message || "").trim();
    value = value.replace(/^(?:please\s+)?(?:ইউটিউব(?:ে|ের)?|youtube(?:\s+music)?)(?:\s+এ|\s+তে)?\s*/i, "");
    value = value.replace(/^(?:গান|মিউজিক|song|music)\s*/i, "");
    value = value.replace(/^(?:চালাও|বাজাও|শোনাও|play)\s*/i, "");
    value = value.replace(/\s*(?:ইউটিউবে|youtube(?:\s+music)?(?:\s+এ|\s+তে)?|on\s+youtube)$/i, "");
    value = value.replace(/^play\s+/i, "");
    value = value.replace(/\s*(?:গান|মিউজিক|song|music)?\s*(?:চালাও|বাজাও|শোনাও|play)$/i, "");
    value = value.replace(/^(?:গান|মিউজিক|song|music)\s*(?:চালাও|বাজাও|শোনাও|play)$/i, "");
    return value.replace(/^[\s:：,.-]+|[\s:：,.-]+$/g, "").slice(0, 180);
  }

  function ensurePlayer() {
    let panel = document.getElementById("myraYouTubePlayer");
    if (panel) return panel;
    panel = document.createElement("section");
    panel.id = "myraYouTubePlayer";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "YouTube গান প্লেয়ার");
    panel.innerHTML = `<div class="myra-yt-head"><strong>♫ MYRA MUSIC PLAYER</strong><button type="button" data-yt-close>✕</button></div><p class="myra-yt-title"></p><div class="myra-yt-frame"><iframe title="YouTube music search player" allow="autoplay; encrypted-media; picture-in-picture; web-share" allowfullscreen></iframe></div><div class="myra-yt-actions"><a target="_blank" rel="noopener noreferrer" data-yt-open>সব ফলাফল YouTube-এ দেখো</a><button type="button" data-yt-stop>বন্ধ করো</button></div><small>কিছু ভিডিওতে YouTube-এর embed সীমাবদ্ধতার কারণে প্লে নাও হতে পারে।</small>`;
    const style = document.createElement("style");
    style.textContent = `#myraYouTubePlayer{position:fixed;z-index:99999;right:18px;bottom:82px;width:min(440px,calc(100vw - 28px));padding:14px;background:#071522;color:#e8f8ff;border:1px solid #20c9ff;border-radius:14px;box-shadow:0 12px 45px #000b;font:14px system-ui}#myraYouTubePlayer .myra-yt-head,#myraYouTubePlayer .myra-yt-actions{display:flex;align-items:center;justify-content:space-between;gap:12px}#myraYouTubePlayer button,#myraYouTubePlayer a{color:#b9efff;background:#102b3b;border:1px solid #287b9b;border-radius:8px;padding:8px 11px;cursor:pointer;text-decoration:none}#myraYouTubePlayer .myra-yt-title{margin:10px 0;font-weight:600}#myraYouTubePlayer .myra-yt-frame{aspect-ratio:16/9;background:#000;border-radius:9px;overflow:hidden}#myraYouTubePlayer iframe{width:100%;height:100%;border:0}#myraYouTubePlayer small{display:block;margin-top:9px;color:#9cb8c7}`;
    document.head.appendChild(style);
    document.body.appendChild(panel);
    panel.querySelector("[data-yt-close]").addEventListener("click", () => panel.remove());
    panel.querySelector("[data-yt-stop]").addEventListener("click", () => { panel.querySelector("iframe").src = "about:blank"; panel.remove(); });
    return panel;
  }

  async function play(query) {
    const title = String(query || "").trim().slice(0, 180);
    if (!title) return { ok: false, needsQuery: true, message: "গানের নাম লিখুন।" };
    const url = "https://www.youtube.com/results?search_query=" + encodeURIComponent(title);
    const panel = ensurePlayer();
    panel.querySelector(".myra-yt-title").textContent = "সার্চ: " + title;
    panel.querySelector("[data-yt-open]").href = url;
    panel.querySelector("iframe").src = "https://www.youtube.com/embed?listType=search&list=" + encodeURIComponent(title) + "&autoplay=1";
    panel.hidden = false;
    return { ok: true, url, query: title, embedded: true };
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
