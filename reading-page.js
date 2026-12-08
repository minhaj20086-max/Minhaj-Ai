/* Local reading space: original sample passages and user-provided text stay on this device. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const page = $("readingPage"), open = $("readingPageBtn"), close = $("readingClose");
  const title = $("readingTitle"), text = $("readingText"), input = $("customReadingText"), status = $("readingStatus");
  if (!page || !open || !text) return;
  const samples = {
    story: { title: "নীল প্রজাপতি — ছোট গল্প", body: "এক সকালে মেঘলা আকাশের নিচে রাফি একটি নীল প্রজাপতি দেখতে পেল। প্রজাপতিটি বারবার বাগানের শুকনো ফুলের কাছে উড়ে যাচ্ছিল। রাফি গাছগুলোতে পানি দিল, মাটি আলগা করল। কয়েক দিন পর বাগানে নতুন ফুল ফুটল। নীল প্রজাপতিটি আবার ফিরে এলো। রাফি বুঝল—ছোট যত্নও পৃথিবীতে সুন্দর পরিবর্তন আনতে পারে।" },
    habits: { title: "ভালো অভ্যাস", body: "প্রতিদিন অল্প করে শেখা, সময়মতো ঘুমানো, নিজের কাজ গুছিয়ে রাখা এবং অন্যের কথা মন দিয়ে শোনা—এসব ছোট অভ্যাস জীবনে বড় পরিবর্তন আনে। একদিনে সব বদলাতে হয় না। আজ একটি ভালো অভ্যাস বেছে নাও, কাল সেটি আবার করো। নিয়মিত চেষ্টাই ধীরে ধীরে দক্ষতা তৈরি করে।" },
    science: { title: "মহাকাশের বিস্ময়", body: "মহাকাশে অসংখ্য নক্ষত্র, গ্রহ, উপগ্রহ ও ছায়াপথ রয়েছে। আমাদের পৃথিবী সূর্যকে কেন্দ্র করে ঘোরে, আর চাঁদ পৃথিবীকে প্রদক্ষিণ করে। দূরের নক্ষত্রের আলো আমাদের কাছে পৌঁছাতে বহু বছর লাগতে পারে। তাই রাতের আকাশের দিকে তাকালে আমরা অনেক সময় অতীতের আলো দেখি।" }
  };
  function showPage() {
    document.querySelectorAll("#myraPage,#cartoonTeamPage,#youtubeStudioPage,#bossPrivateRoomPage").forEach(el => { el.hidden = true; });
    page.hidden = false;
    document.body.classList.add("reading-page-open");
  }
  function hidePage() { page.hidden = true; document.body.classList.remove("reading-page-open"); }
  function render(item) { title.textContent = item.title; text.textContent = item.body; status.textContent = "পড়া শুরু হয়েছে।"; }
  open.addEventListener("click", showPage);
  close?.addEventListener("click", hidePage);
  page.querySelectorAll("[data-reading]").forEach(btn => btn.addEventListener("click", () => render(samples[btn.dataset.reading])));
  $("loadCustomReading")?.addEventListener("click", () => {
    const value = input.value.trim();
    if (!value) { status.textContent = "আগে নিজের লেখা পেস্ট করো।"; return; }
    render({ title: "নিজের লেখা", body: value });
  });
  $("saveReadingNote")?.addEventListener("click", () => {
    const value = input.value.trim();
    if (!value) { status.textContent = "সেভ করার মতো লেখা নেই।"; return; }
    try {
      localStorage.setItem("minhaj-reading-note", value);
      status.textContent = "নোট এই ডিভাইসে সেভ হয়েছে।";
    } catch (_) { status.textContent = "স্টোরেজে জায়গা নেই—নোট সেভ হয়নি।"; }
  });
  $("readingFontSize")?.addEventListener("input", event => { text.style.fontSize = event.target.value + "px"; });
  window.addEventListener("keydown", event => { if (event.key === "Escape" && !page.hidden) hidePage(); });
  const saved = localStorage.getItem("minhaj-reading-note");
  if (saved) input.value = saved;
})();