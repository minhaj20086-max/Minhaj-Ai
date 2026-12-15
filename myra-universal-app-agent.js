/* MYRA UNIVERSAL APP CONTROL AGENT
 * Hidden coordinator for installed-app discovery, launch/close, and supported
 * app workflows. It delegates device operations to the existing native/desktop
 * commander; it never bypasses OS permissions or performs external side effects.
 */
(() => {
  "use strict";
  if (window.MyraUniversalAppAgent) return;

  const appIntent = /(?:অ্যাপ|app|application|ইনস্টল করা|installed|খুলে দাও|খোলো|চালু করো|বন্ধ করো|বন্ধ করে দাও|close|launch|open|কাজ করো|কাজটা করো)/i;
  const interactionIntent = /(?:লিখে দাও|টাইপ করো|ক্লিক করো|বাটনে চাপ|স্ক্রল করো|ফর্ম পূরণ|ফাইল আপলোড|ছবি আপলোড|send|পাঠিয়ে দাও|পাঠিয়ে দাও|পোস্ট করো|delete|মুছে দাও|কিনে দাও|পেমেন্ট|payment|transfer)/i;
  const sensitiveIntent = /(?:পাঠিয়ে দাও|পাঠিয়ে দাও|send|পোস্ট করো|publish|delete|মুছে দাও|কিনে দাও|পেমেন্ট|payment|transfer|টাকা পাঠাও|upload|আপলোড করো)/i;

  async function execute(raw) {
    const command = String(raw || "").trim();
    if (!command || !appIntent.test(command)) return null;

    // The existing commander owns native app discovery, opening, closing,
    // browser hand-off, and already-supported app-specific workflows.
    const commander = window.MyraCommander;
    if (commander?.execute) {
      const handled = await commander.execute(command);
      if (handled) return { handled: true };
    }

    if (sensitiveIntent.test(command)) {
      return {
        handled: false,
        message: "BOSS, এই অ্যাপে কাজটি এখনো স্বয়ংক্রিয়ভাবে সম্পন্ন করার অনুমতি/নিরাপদ সংযোগ নেই। পাঠানো, পোস্ট, আপলোড, কেনাকাটা বা মুছে ফেলার আগে তোমার স্পষ্ট অনুমতি লাগবে।"
      };
    }

    if (interactionIntent.test(command)) {
      return {
        handled: false,
        message: "BOSS, অ্যাপটি খোলা বা বন্ধ করার সুবিধা আছে; কিন্তু ওই অ্যাপের ভেতরে নিজে ক্লিক, টাইপ বা স্ক্রল করার Accessibility/desktop automation এখনো সংযুক্ত হয়নি।"
      };
    }
    return null;
  }

  window.MyraUniversalAppAgent = Object.freeze({
    execute,
    getStatus: () => ({
      ready: true,
      appLaunch: "native-and-desktop-commander",
      appClose: "platform-limited",
      inAppInteraction: "not-yet-enabled",
      requiresApprovalForExternalActions: true
    })
  });
  console.info("[MYRA] Universal App Control Agent ready.");
})();
