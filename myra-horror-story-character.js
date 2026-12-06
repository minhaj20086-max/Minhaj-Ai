/* =========================================================
   MINHAJ AI - HORROR STORY CHARACTER
   Generates original spooky story prompts and story seeds.
   Manual ON/OFF only; preference persists across restarts.
   Load alongside the other Myra character modules.
========================================================= */
(() => {
  "use strict";
  if (window.MinhajHorrorStories) return;

  const KEY = "minhaj-horror-story-enabled";
  const seeds = [
    { title: "শেষ রাতের ফোন", setup: "রাত তিনটায় বন্ধ হয়ে যাওয়া নম্বর থেকে ফোন আসে। ওপাশে পরিচিত একটি কণ্ঠ শুধু বলে, ‘দরজাটা খুলবে না।’", twist: "কিন্তু ফোনটি এসেছে ঘরের ভেতর থেকেই।" },
    { title: "আয়নার অতিথি", setup: "এক পুরোনো বাড়িতে মেয়েটি প্রতিদিন আয়নায় নিজের পেছনে কাউকে দাঁড়িয়ে থাকতে দেখে।", twist: "একদিন সে আয়নায় তাকায় না—তবু কাঁচের ভেতর থেকে কেউ তার নাম ধরে ডাকে।" },
    { title: "শেষ ট্রেন", setup: "কুয়াশার রাতে এক যাত্রী ফাঁকা স্টেশনে শেষ ট্রেনের অপেক্ষা করে। ট্রেন এলে সব যাত্রী একই দিকে মুখ করে বসে থাকে।", twist: "টিকিট পরীক্ষক জানায়, এই ট্রেনের যাত্রীরা বহু বছর আগেই নেমে গেছে।" },
    { title: "বন্ধ ঘরের শব্দ", setup: "বাড়ির তালাবদ্ধ ঘর থেকে প্রতি রাতে পায়ের শব্দ শোনা যায়। পরিবারের সবাই বলে ঘরটি বহু বছর খালি।", twist: "এক রাতে দরজার নিচ দিয়ে একটি নতুন চাবি বাইরে গড়িয়ে আসে।" },
    { title: "ছবির মানুষ", setup: "পুরোনো পারিবারিক ছবিতে প্রতিদিন একজন অচেনা মানুষকে একটু একটু করে কাছে আসতে দেখা যায়।", twist: "শেষ ছবিতে সে ক্যামেরার পেছনে দাঁড়িয়ে আছে—যেখানে ছবিটি তুলেছিলে তুমি।" }
  ];

  let enabled = false;
  try { enabled = localStorage.getItem(KEY) === "true"; } catch (_) {}

  const api = {
    isEnabled() { return enabled; },
    setEnabled(value) {
      enabled = value === true;
      try { localStorage.setItem(KEY, String(enabled)); } catch (_) {}
      window.dispatchEvent(new CustomEvent("minhaj-ai:horror-mode-changed", { detail: { enabled } }));
      return enabled;
    },
    toggle() { return this.setEnabled(!enabled); },
    getPrompt() {
      if (!enabled) return "";
      return "Horror Story Character চালু। ব্যবহারকারী ভূতের গল্প চাইলে বাংলায় মৌলিক, কল্পনাপ্রসূত, রহস্যময় ও পরিবেশ-নির্ভর গল্প বলবে। গল্পে শুরু, উত্তেজনা, চমক এবং সুন্দর সমাপ্তি থাকবে। ব্যবহারকারীর চাওয়া অনুযায়ী ছোট বা দীর্ঘ গল্প বলবে। বাস্তব ঘটনা বলে ভুয়া দাবি করবে না; অতিরিক্ত গ্রাফিক সহিংসতা এড়িয়ে চলবে। ব্যবহারকারী গল্প না চাইলে নিজে থেকে ভয় দেখাবে না।";
    },
    getStoryIdeas() { return seeds.map(item => ({ ...item })); },
    createStorySeed() {
      const item = seeds[Math.floor(Math.random() * seeds.length)];
      return { ...item };
    },
    getStatus() { return { name: "Horror Story Character", enabled, control: "manual", persists: true }; }
  };

  window.MinhajHorrorStories = api;
  console.info("MINHAJ AI Horror Story Character ready. Current state:", enabled ? "ON" : "OFF");
})();