/* MYRA Self-Update: automatic release discovery + safe user-approved Android install.
 * Windows packaged builds use electron-updater for background download/install-on-quit.
 * Android checks releases automatically but never silently installs an APK.
 */
(() => {
  "use strict";
  if (window.MyraSelfUpdate) return;
  const API = "https://api.github.com/repos/minhaj20086-max/Minhaj-Ai/releases/latest";
  const RELEASES = "https://github.com/minhaj20086-max/Minhaj-Ai/releases/latest";
  const CURRENT_VERSION = "1.0.0";
  let last = null, checking = false, notifiedVersion = "";
  const platform = () => window.Capacitor?.getPlatform?.() || (window.MyraDesktop ? "electron" : "web");
  function versionParts(value) {
    return String(value || "").replace(/^v/i, "").split(/[.+-]/).slice(0, 3).map(x => Number.parseInt(x, 10) || 0);
  }
  function isNewer(remote, local = CURRENT_VERSION) {
    const a = versionParts(remote), b = versionParts(local);
    for (let i = 0; i < 3; i++) { if (a[i] !== b[i]) return a[i] > b[i]; }
    return false;
  }
  function openUrl(url) {
    if (!url) return false;
    if (window.MyraDesktop?.openBrowser) return window.MyraDesktop.openBrowser(url);
    window.open(url, "_blank", "noopener");
    return true;
  }
  async function check() {
    if (checking) return last && { ...last, platform: platform() };
    if (!navigator.onLine) throw new Error("ইন্টারনেট সংযোগ নেই।");
    checking = true;
    try {
      const response = await fetch(API, { headers: { Accept: "application/vnd.github+json" }, cache: "no-store" });
      if (!response.ok) {
        if (response.status === 404) throw new Error("এখনো কোনো অফিসিয়াল আপডেট Release প্রকাশ করা হয়নি।");
        throw new Error("আপডেট সার্ভার উত্তর দেয়নি (HTTP " + response.status + ")।");
      }
      const release = await response.json();
      if (release.draft || release.prerelease) throw new Error("সর্বশেষ Release এখনো স্থিতিশীল নয়।");
      const assets = Array.isArray(release.assets) ? release.assets : [];
      const apk = assets.find(x => /\.apk$/i.test(x.name));
      const exe = assets.find(x => /\.exe$/i.test(x.name));
      const version = String(release.tag_name || release.name || "নতুন সংস্করণ");
      last = {
        version, name: String(release.name || version),
        notes: String(release.body || "").slice(0, 4000),
        publishedAt: release.published_at || null, url: RELEASES,
        apkUrl: apk?.browser_download_url || null, exeUrl: exe?.browser_download_url || null,
        updateAvailable: isNewer(version), currentVersion: CURRENT_VERSION
      };
      if (last.updateAvailable && notifiedVersion !== version) {
        notifiedVersion = version;
        showNotice(last);
        window.dispatchEvent(new CustomEvent("myra-update-available", { detail: { ...last } }));
      }
      return { ...last, platform: platform() };
    } finally { checking = false; }
  }
  function showNotice(info) {
    if (!document.body || document.getElementById("myraAutoUpdateNotice")) return;
    const box = document.createElement("div");
    box.id = "myraAutoUpdateNotice";
    box.setAttribute("role", "status");
    box.style.cssText = "position:fixed;z-index:100000;left:12px;right:12px;bottom:max(14px,env(safe-area-inset-bottom));max-width:520px;margin:auto;padding:14px 16px;border:1px solid #19c8ed;border-radius:12px;background:#04182a;color:#d8faff;box-shadow:0 8px 35px #000b;font:14px system-ui";
    const title = document.createElement("b"); title.textContent = "MINHAJ AI-এর নতুন আপডেট: " + info.version;
    const msg = document.createElement("p"); msg.textContent = platform() === "android"
      ? "আপডেট পাওয়া গেছে। APK ইনস্টল করতে আপনার অনুমতি লাগবে; বর্তমান অ্যাপ বা ডেটা নিজে থেকে মুছবে না।"
      : "নতুন সংস্করণ পাওয়া গেছে। Windows-এ আপডেট ব্যাকগ্রাউন্ডে নামবে এবং অ্যাপ বন্ধ হলে ইনস্টল হবে।";
    msg.style.margin = "7px 0";
    const actions = document.createElement("div"); actions.style.cssText = "display:flex;gap:8px;flex-wrap:wrap";
    const open = document.createElement("button"); open.textContent = platform() === "android" && info.apkUrl ? "APK ডাউনলোড" : "Release দেখুন";
    open.style.cssText = "padding:8px 12px;border-radius:8px;border:1px solid #19c8ed;background:#07506b;color:white";
    open.addEventListener("click", () => openUrl(platform() === "android" && info.apkUrl ? info.apkUrl : info.url));
    const close = document.createElement("button"); close.textContent = "পরে"; close.style.cssText = "padding:8px 12px;border-radius:8px;border:1px solid #356078;background:#092238;color:#d8faff";
    close.addEventListener("click", () => box.remove());
    actions.append(open, close); box.append(title, msg, actions); document.body.appendChild(box);
  }
  function openRelease() { return openUrl(RELEASES); }
  function openApk() { return openUrl(last?.apkUrl || RELEASES); }
  function startAutoChecks() {
    if (window.__myraAutoUpdateStarted) return;
    window.__myraAutoUpdateStarted = true;
    const run = () => check().catch(error => console.info("[MYRA updater]", error.message));
    setTimeout(run, 15000);
    setInterval(run, 6 * 60 * 60 * 1000);
    window.addEventListener("online", run);
  }
  window.MyraSelfUpdate = Object.freeze({ check, openRelease, openApk, getLast: () => last && { ...last }, releasePage: RELEASES, startAutoChecks });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startAutoChecks, { once: true });
  else startAutoChecks();
})();