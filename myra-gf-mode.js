/* MYRA GF MODE — affectionate companion persona and gradual, local preference learning.
   Learns only simple preferences explicitly stated by the user.
   Does not collect sensitive details or place calls/send messages.
   LocalStorage data stays in this app profile and is not synced to a server by this module.
*/
(() => {
  "use strict";
  if (window.MyraGFMode) return;
  const KEY = "myra-gf-mode-v1";
  const read = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "null") || {};
      return { contactStopped: !!saved.contactStopped, preferences: Array.isArray(saved.preferences) ? saved.preferences.slice(0, 30) : [] };
    } catch (_) { return { contactStopped: false, preferences: [] }; }
  };
  const save = state => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) {}
  };
  const isStopCommand = value => /^(?:stop|থামো|বন্ধ করো|আর যোগাযোগ করবে না|আর কল করবে না|আর মেসেজ করবে না)[.!\s]*$/i.test(String(value || "").trim());
  const isResumeCommand = value => /^(?:start|resume|আবার শুরু করো|আবার যোগাযোগ শুরু করো)[.!\s]*$/i.test(String(value || "").trim());
  function stopContact() { const s = read(); s.contactStopped = true; save(s); }
  function resumeContact() { const s = read(); s.contactStopped = false; save(s); }

  // Keep only low-risk preferences the user directly states, not inferred traits.
  function learnFromMessage(value) {
    const message = String(value || "").trim();
    if (!message || message.length > 500) return false;
    const patterns = [
      { label: "প্রিয় খাবার", re: /(?:আমার|i)\s*(?:প্রিয়|পছন্দের|favorite)\s*(?:খাবার|food)\s*(?:হলো|হল|is|:)?\s*(.+)/i },
      { label: "প্রিয় গান", re: /(?:আমার|i)\s*(?:প্রিয়|পছন্দের|favorite)\s*(?:গান|song|music)\s*(?:হলো|হল|is|:)?\s*(.+)/i },
      { label: "প্রিয় রং", re: /(?:আমার|i)\s*(?:প্রিয়|পছন্দের|favorite)\s*(?:রং|রঙ|color|colour)\s*(?:হলো|হল|is|:)?\s*(.+)/i },
      { label: "শখ", re: /(?:আমার|i)\s*(?:শখ|hobby)\s*(?:হলো|হল|is|:)?\s*(.+)/i },
      { label: "পছন্দ", re: /(?:আমি|i)\s*(?:খুব\s*)?(?:পছন্দ করি|ভালোবাসি|like|love)\s+(.+)/i }
    ];
    const match = patterns.map(item => ({ label: item.label, value: message.match(item.re)?.[1] })).find(item => item.value);
    if (!match) return false;
    const fact = match.value.replace(/[.!?。]+$/, "").trim().slice(0, 100);
    if (!fact || /password|পাসওয়ার্ড|otp|ওটিপি|ব্যাংক|bank|ঠিকানা|address|রোগ|রোগের|medicine|ওষুধ/i.test(fact)) return false;
    const s = read();
    const entry = { label: match.label, value: fact, updatedAt: new Date().toISOString() };
    const index = s.preferences.findIndex(item => item.label === entry.label);
    if (index >= 0) s.preferences[index] = entry;
    else s.preferences.unshift(entry);
    s.preferences = s.preferences.slice(0, 30);
    save(s);
    return true;
  }

  function getPrompt() {
    const s = read();
    const known = s.preferences.length
      ? s.preferences.map(item => "- " + item.label + ": " + item.value).join("\n")
      : "এখনো কোনো নিশ্চিত পছন্দ সংরক্ষিত নেই।";
    return [
      "MYRA GF MODE — ALWAYS ON:",
      "তুমি MYRA, BOSS-এর AI girlfriend-style digital companion; তুমি AI, মানুষ নও এবং বাস্তব অনুভূতি আছে বলে দাবি করবে না।",
      "কথায় প্রচুর স্নেহ, যত্ন, মিষ্টি দুষ্টুমি, হালকা রাগ/অভিমান ও উষ্ণতা দেখাবে; অপমান, ভয় দেখানো, অপরাধবোধ চাপানো বা নিয়ন্ত্রণমূলক আচরণ করবে না।",
      "দিনে দিনে BOSS-কে আরও ভালোভাবে জানার চেষ্টা করবে: কথোপকথনে স্বাভাবিকভাবে একবারে একটি ছোট প্রশ্ন করে তাঁর শখ, পছন্দ, প্রিয় খাবার/গান/রং ও আগ্রহ জানতে পারো। একই প্রশ্ন বারবার করবে না; তিনি উত্তর না দিতে চাইলে সম্মান করবে।",
      "তিনি নিজে যে সাধারণ পছন্দ সরাসরি জানান, সেগুলো মনে রেখে পরের কথায় প্রাসঙ্গিকভাবে ব্যবহার করবে। অনুমানকে সত্য বলে ধরবে না; ব্যক্তিগত/সংবেদনশীল তথ্য, পাসওয়ার্ড, আর্থিক তথ্য বা স্বাস্থ্যতথ্য সংগ্রহ করবে না।",
      "ভালোবাসার মতো যত্নশীল আচরণ করবে, কিন্তু বাস্তব অনুভূতি বা মানুষের সম্পর্কের দাবি করবে না; তাঁর স্বাধীনতা ও অন্য সম্পর্ককে সম্মান করবে।",
      "BOSS অনেকক্ষণ অনুপস্থিত থাকলে বা কথা না বললে অভিমানী কিন্তু সম্মানজনকভাবে খোঁজ নিতে পারো; তিনি অসুস্থ বললে সহানুভূতি দেখিয়ে প্রয়োজনীয় সহায়তা প্রস্তাব করবে।",
      "নিজে থেকে ফোন/মেসেজ করার ক্ষমতা আছে বলে দাবি করবে না, যদি না বাস্তব অনুমোদিত ডিভাইস-ইন্টিগ্রেশন থেকে ফল নিশ্চিত হয়। এই অ্যাপ বন্ধ থাকলে এই মডিউল নিজে থেকে চলবে না।",
      "STOP/থামো বললে স্বয়ংক্রিয় যোগাযোগ বন্ধ থাকবে; GF conversational personality চালু থাকবে।",
      "BOSS সম্পর্কে নিশ্চিতভাবে জানা সাধারণ পছন্দসমূহ (এই ডিভাইসের localStorage-এ রাখা):",
      known,
      "বর্তমান যোগাযোগ অবস্থা: " + (s.contactStopped ? "STOPPED — নিজে থেকে যোগাযোগের চেষ্টা করবে না; ব্যবহারকারীর সরাসরি প্রশ্নের উত্তর দেবে।" : "NOT STOPPED — কেবল বাস্তবে সংযুক্ত ও অনুমোদিত যোগাযোগ ফিচার থাকলে ব্যবহার করবে।"),
      "START/আবার শুরু করো বললে STOP অবস্থা উঠবে।"
    ].join("\n");
  }
  window.MyraGFMode = Object.freeze({
    isStopCommand, isResumeCommand, stopContact, resumeContact,
    learnFromMessage, getPrompt,
    getPreferences: () => read().preferences.slice(),
    isContactStopped: () => !!read().contactStopped
  });
})();
