/* MYRA HIDDEN BROWSER AGENT
 * No page, panel, or chat. Opens HTTP(S) pages in tabs it owns and can close
 * only those tabs. Device-app launch/close remains delegated to MyraCommander
 * and the native platform bridges; Android does not permit force-stopping
 * other apps programmatically.
 */
(() => {
  "use strict";
  if (window.MyraBrowserAgent) return;

  let activeTab = null;
  let activeUrl = "";

  function normalizeUrl(value) {
    let raw = String(value || "").trim().replace(/[।,.!?]+$/g, "");
    if (!raw) throw new Error("BOSS, কোন ওয়েবসাইট খুলব তার ঠিকানা দিন।");
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) raw = "https://" + raw;
    let parsed;
    try { parsed = new URL(raw); } catch (_) { throw new Error("ওয়েবসাইটের ঠিকানাটি সঠিক নয়।"); }
    if (!["http:", "https:"].includes(parsed.protocol)) {
      throw new Error("নিরাপত্তার জন্য শুধু HTTP/HTTPS ওয়েবসাইট খোলা যাবে।");
    }
    if (!parsed.hostname || parsed.username || parsed.password) {
      throw new Error("ওয়েবসাইটের ঠিকানাটি গ্রহণযোগ্য নয়।");
    }
    return parsed.href;
  }

  function openPage(value) {
    const url = normalizeUrl(value);
    const tab = window.open(url, "_blank");
    if (!tab) throw new Error("ব্রাউজার নতুন ট্যাব খোলা আটকে দিয়েছে। Browser pop-up অনুমতি দিন।");
    try { tab.opener = null; } catch (_) {}
    activeTab = tab;
    activeUrl = url;
    return { ok: true, url, ownedTab: true };
  }

  function closePage() {
    if (!activeTab || activeTab.closed) {
      activeTab = null;
      activeUrl = "";
      return { ok: false, reason: "MYRA-র খোলা কোনো নিয়ন্ত্রণাধীন ট্যাব নেই।" };
    }
    try { activeTab.close(); } catch (_) {
      return { ok: false, reason: "ব্রাউজার ট্যাবটি বন্ধ করতে দেয়নি।" };
    }
    activeTab = null;
    activeUrl = "";
    return { ok: true };
  }

  async function execute(raw) {
    const text = String(raw || "").trim();
    if (!text) return null;

    const closeIntent = /^(?:মায়রা[, ]*)?(?:খোলা\s*)?(?:ওয়েব)?(?:পেজ|ট্যাব|ওয়েবসাইট)\s*(?:বন্ধ|ক্লোজ|close)(?:\s*করো|\s*করে\s*দাও)?$|^(?:close|বন্ধ)\s+(?:the\s+)?(?:page|tab)$/i.test(text);
    if (closeIntent) {
      const result = closePage();
      return result.ok ? "BOSS, MYRA-র খোলা ওয়েবপেজটি বন্ধ করেছি।" : "BOSS, " + result.reason;
    }

    const openMatch = text.match(/^(?:মায়রা[, ]*)?(?:ওয়েবসাইট|ওয়েবসাইটটা|পেজ|ট্যাব|website|webpage|page)\s+(?:খুলে\s*দাও|খোলো|ওপেন\s*করো|open)\s+(.+)$/i)
      || text.match(/^(?:মায়রা[, ]*)?(?:open|visit|go to)\s+(?:the\s+)?(?:website|webpage|page)?\s*(https?:\/\/\S+|[a-z0-9.-]+\.[a-z]{2,}(?:\/\S*)?)$/i);
    if (openMatch?.[1]) {
      try {
        const opened = openPage(openMatch[1]);
        return "BOSS, " + new URL(opened.url).hostname + " ওয়েবপেজটি নতুন ট্যাবে খুলেছি। কাজ শেষ হলে বলো, আমি আমার খোলা ট্যাবটি বন্ধ করব।";
      } catch (error) {
        return "BOSS, ওয়েবপেজ খুলতে পারিনি: " + (error.message || "অজানা সমস্যা");
      }
    }
    return null;
  }

  window.MyraBrowserAgent = Object.freeze({
    openPage,
    closePage,
    execute,
    getStatus: () => ({ hasOwnedTab: !!activeTab && !activeTab.closed, url: activeUrl })
  });
  console.info("[MYRA] Hidden Browser Agent ready.");
})();
