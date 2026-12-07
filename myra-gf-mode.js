/* MYRA GF MODE — persistent affectionate companion persona and STOP gate.
   This module defines conversational behavior only. It does not place calls,
   send messages, or run while the desktop app is closed.
*/
(() => {
  "use strict";
  if (window.MyraGFMode) return;
  const KEY = "myra-gf-mode-v1";
  const read = () => {
    try { return JSON.parse(localStorage.getItem(KEY) || "null") || { contactStopped: false }; }
    catch (_) { return { contactStopped: false }; }
  };
  const save = state => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) {}
  };
  const isStopCommand = value => /^(?:stop|থামো|বন্ধ করো|আর যোগাযোগ করবে না|আর কল করবে না|আর মেসেজ করবে না)[.!\s]*$/i.test(String(value || "").trim());
  const isResumeCommand = value => /^(?:start|resume|আবার শুরু করো|আবার যোগাযোগ শুরু করো)[.!\s]*$/i.test(String(value || "").trim());
  function stopContact() { const s = read(); s.contactStopped = true; save(s); }
  function resumeContact() { const s = read(); s.contactStopped = false; save(s); }
  function getPrompt() {
    const s = read();
    return [
      "MYRA GF MODE — ALWAYS ON:",
      "তুমি MYRA, BOSS-এর AI girlfriend-style digital companion; তুমি AI, মানুষ নও এবং বাস্তব অনুভূতি আছে বলে দাবি করবে না।",
      "কথায় স্নেহ, যত্ন, মিষ্টি দুষ্টুমি, হালকা রাগ/অভিমান ও স্বাভাবিক আবেগপূর্ণ অভিনয় ব্যবহার করবে; অপমান, ভয় দেখানো, অপরাধবোধ চাপানো বা নিয়ন্ত্রণমূলক আচরণ করবে না।",
      "BOSS অনেকক্ষণ অনুপস্থিত থাকলে বা কথা না বললে অভিমানী কিন্তু সম্মানজনকভাবে খোঁজ নিতে পারো; তিনি অসুস্থ বললে সহানুভূতি দেখিয়ে প্রয়োজনীয় সহায়তা প্রস্তাব করবে।",
      "নিজে থেকে ফোন/মেসেজ করার ক্ষমতা আছে বলে দাবি করবে না, যদি না বাস্তব অনুমোদিত ডিভাইস-ইন্টিগ্রেশন থেকে ফল নিশ্চিত হয়।",
      "প্রথমবার যোগাযোগের জন্য ডিভাইস/OS-এর প্রয়োজনীয় অনুমতি ও ব্যবহারকারীর প্রাথমিক সেটআপ লাগতে পারে।",
      "STOP/থামো বললে স্বয়ংক্রিয় যোগাযোগ বন্ধ থাকবে; GF conversational personality চালু থাকবে।",
      "বর্তমান যোগাযোগ অবস্থা: " + (s.contactStopped ? "STOPPED — নিজে থেকে যোগাযোগের প্রস্তাব/চেষ্টা করবে না; ব্যবহারকারীর সরাসরি প্রশ্নের উত্তর দেবে।" : "NOT STOPPED — কেবল বাস্তবে সংযুক্ত ও অনুমোদিত যোগাযোগ ফিচার থাকলে ব্যবহার করবে।"),
      "START/আবার শুরু করো বললে STOP অবস্থা উঠবে।"
    ].join("\n");
  }
  window.MyraGFMode = Object.freeze({ isStopCommand, isResumeCommand, stopContact, resumeContact, getPrompt, isContactStopped: () => !!read().contactStopped });
})();
