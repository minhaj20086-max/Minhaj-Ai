/* MYRA Self-Update status and safe Android release discovery.
 * Windows installation is handled by electron-updater in the signed/packaged desktop app.
 * Android never installs an APK silently; it opens the official release page for user approval.
 */
(() => {
  "use strict";
  if (window.MyraSelfUpdate) return;
  const API = "https://api.github.com/repos/minhaj20086-max/Minhaj-Ai/releases/latest";
  const RELEASES = "https://github.com/minhaj20086-max/Minhaj-Ai/releases/latest";
  let last = null;
  async function check() {
    if (!navigator.onLine) throw new Error("ইন্টারনেট সংযোগ নেই।");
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
    last = {
      version: String(release.tag_name || release.name || "নতুন সংস্করণ"),
      name: String(release.name || release.tag_name || "MYRA Update"),
      notes: String(release.body || "").slice(0, 4000),
      publishedAt: release.published_at || null,
      url: RELEASES,
      apkUrl: apk?.browser_download_url || null,
      exeUrl: exe?.browser_download_url || null
    };
    return { ...last, platform: window.Capacitor?.getPlatform?.() || (window.MyraDesktop ? "electron" : "web") };
  }
  function openRelease() {
    if (window.Capacitor?.getPlatform?.() === "android") {
      window.location.href = RELEASES;
      return true;
    }
    if (window.MyraDesktop?.openBrowser) return window.MyraDesktop.openBrowser(RELEASES);
    window.open(RELEASES, "_blank", "noopener");
    return true;
  }
  window.MyraSelfUpdate = Object.freeze({ check, openRelease, getLast: () => last && { ...last }, releasePage: RELEASES });
})();
