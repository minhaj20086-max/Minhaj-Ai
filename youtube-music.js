/* MINHAJ AI — YouTube Music search launcher.
   Opens official YouTube Music search results; BOSS chooses the exact track to play.
   No scraping, downloading, or unlicensed audio extraction.
*/
(() => {
  "use strict";
  if (window.MinhajYouTubeMusic) return;

  const playbackPattern = /(?:youtube|ইউটিউব|গান|মিউজিক|song|music).*(?:চালাও|বাজাও|শোনাও|play)|(?:play|চালাও|বাজাও|শোনাও).*(?:youtube|ইউটিউব|গান|মিউজিক|song|music)/i;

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

  async function play(query) {
    const title = String(query || "").trim().slice(0, 180);
    if (!title) return { ok: false, needsQuery: true, message: "গানের নাম লিখুন।" };
    const url = "https://music.youtube.com/search?q=" + encodeURIComponent(title);
    if (window.MyraDesktop?.openBrowser) {
      await window.MyraDesktop.openBrowser(url);
      return { ok: true, url, query: title };
    }
    const opened = window.open(url, "_blank");
    if (!opened) return { ok: false, message: "ব্রাউজার YouTube Music খুলতে দেয়নি।" };
    try { opened.opener = null; } catch (_) {}
    return { ok: true, url, query: title };
  }

  async function openChannelSetup() {
    const url = "https://www.youtube.com/create_channel";
    if (window.MyraDesktop?.openBrowser) {
      await window.MyraDesktop.openBrowser(url);
      return { ok: true, url };
    }
    const opened = window.open(url, "_blank");
    if (!opened) return { ok: false, message: "ব্রাউজার YouTube channel setup খুলতে দেয়নি।" };
    try { opened.opener = null; } catch (_) {}
    return { ok: true, url };
  }

  window.MinhajYouTubeMusic = Object.freeze({ isPlaybackRequest, extractQuery, play, openChannelSetup });
})();
