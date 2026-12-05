/* MINHAJ AI Task Center: honest provider catalogue and completed-file reports. */
(() => {
  // Free-tier AI services useful for common freelance workflows.
  const providers = [
    ["Google Gemini API","লেখা, রিসার্চ, কোড · free quota"],
    ["Groq API","দ্রুত লেখা/কোড · free rate limits"],
    ["OpenRouter Free Models","বিভিন্ন ফ্রি মডেল · daily cap"],
    ["Cloudflare Workers AI","টেক্সট/অন্যান্য AI · free allocation"],
    ["SambaNova Cloud","লেখা ও কোড · free tier limits"],
    ["NVIDIA NIM API","ডেভেলপার কাজ · free access limits"],
    ["Cohere API","লেখা/সার্চ · trial quota"]
  ];
  const freelanceTools = [
    ["লেখা ও কনটেন্ট","ChatGPT","লেখা, ইমেইল, প্রপোজাল ও কনটেন্টের খসড়া","https://chatgpt.com/","Free plan · সীমা আছে"],
    ["লেখা ও সম্পাদনা","Grammarly","ইংরেজি বানান, ব্যাকরণ ও টোন ঠিক করা","https://www.grammarly.com/","Free plan"],
    ["প্যারাফ্রেজ ও সারাংশ","QuillBot","বাক্য নতুনভাবে লেখা ও ছোট সারাংশ","https://quillbot.com/","Free সীমিত ব্যবহার"],
    ["ডিজাইন","Canva","সোশ্যাল পোস্ট, প্রেজেন্টেশন ও সাধারণ ডিজাইন","https://www.canva.com/","Free plan · কিছু উপাদান Pro"],
    ["ছবি তৈরি","Adobe Firefly","ক্লায়েন্ট প্রজেক্টের জন্য AI ছবি/ভিজ্যুয়াল","https://firefly.adobe.com/","Free generative credits সীমিত"],
    ["কোডিং","GitHub Copilot","কোড লেখা, ব্যাখ্যা ও debugging","https://github.com/features/copilot","Free plan · মাসিক সীমা"],
    ["অ্যাপ/ওয়েব তৈরি","Google AI Studio","Gemini দিয়ে প্রোটোটাইপ ও কোড সহায়তা","https://aistudio.google.com/","Free tier · quota প্রযোজ্য"],
    ["রিসার্চ","Perplexity","ক্লায়েন্টের বিষয়, বাজার ও প্রতিযোগী নিয়ে সোর্সসহ খোঁজ","https://www.perplexity.ai/","Free plan · সীমা আছে"],
    ["ডকুমেন্ট রিসার্চ","NotebookLM","নিজের PDF/ডকুমেন্ট থেকে তথ্য ও সারাংশ","https://notebooklm.google.com/","Free plan · সীমা আছে"],
    ["অনুবাদ","Google Translate","বাংলা-ইংরেজি ও অন্যান্য ভাষায় অনুবাদ","https://translate.google.com/","Free"],
    ["অডিও থেকে লেখা","Whisper","মিটিং/অডিও ট্রান্সক্রিপশন (লোকালি চালালে)","https://github.com/openai/whisper","Open source · কম্পিউটারে সেটআপ দরকার"],
    ["কার্টুন ভিডিও","Adobe Firefly","লেখা বা নিজের আঁকা ছবি থেকে ছোট AI কার্টুন ক্লিপ তৈরি","https://www.adobe.com/products/firefly/features/ai-animation-generator/cartoon-video.html","Free account · দৈনিক জেনারেশন সীমিত"],
    ["কার্টুন অ্যানিমেশন","Animaker","নিজের চরিত্র, ব্যাকগ্রাউন্ড ও দৃশ্য সাজিয়ে অ্যানিমেটেড কার্টুন ভিডিও","https://www.animaker.com/video-maker","Free plan · এক্সপোর্টে watermark"],
    ["AI কার্টুন গল্প","Renderforest","গল্পের বর্ণনা ও রেফারেন্স ছবি দিয়ে কার্টুন ভিডিও ও ভয়েসওভার তৈরি","https://www.renderforest.com/ai-cartoon-generator","Free start · watermark/ফিচার সীমা থাকতে পারে"]
  ];
  const $ = id => document.getElementById(id);
  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function renderProviders() {
    const root = $("aiProviderList");
    if (!root) return;
    root.innerHTML = providers.map(([name, company]) =>
      '<div class="ai-provider-row"><b>' + escapeHTML(name) + '</b><span>' + escapeHTML(company) + '</span><small>Free API tier · API key প্রয়োজন</small></div>'
    ).join("");
  }
  function renderFreelanceTools() {
    const root = $("freelanceToolList");
    if (!root) return;
    root.innerHTML = freelanceTools.map(([category,name,description,url,plan]) =>
      '<article class="ai-provider-row"><b>' + escapeHTML(name) + ' · ' + escapeHTML(category) + '</b><span>' + escapeHTML(description) + '</span><small>' + escapeHTML(plan) + ' · <a href="' + escapeHTML(url) + '" target="_blank" rel="noopener noreferrer">ওয়েবসাইট খুলুন ↗</a></small></article>'
    ).join("");
  }
  function report(result) {
    const root = $("aiTaskResult");
    if (!root || !result) return;
    const file = result.file || {};
    const lines = [
      result.ok ? "কাজ সম্পন্ন হয়েছে" : "কাজ সম্পন্ন হয়নি",
      "AI সার্ভিস: " + (result.provider || "অজানা"),
      "কাজ: " + (result.summary || "বিবরণ দেওয়া হয়নি"),
      file.name ? "ফাইল: " + file.name : "ফাইল তৈরি হয়নি",
      file.type ? "ফাইলের ধরন: " + file.type : "",
      file.description ? "ফাইলের বিবরণ: " + file.description : "",
      result.message || ""
    ].filter(Boolean);
    root.replaceChildren();
    const pre = document.createElement("pre");
    pre.textContent = lines.join("\n");
    root.appendChild(pre);
    if (file.url) {
      const link = document.createElement("a");
      link.href = file.url;
      link.textContent = "ফাইল ডাউনলোড";
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      root.appendChild(link);
    }
  }
  async function submit() {
    const task = $("aiTaskPrompt")?.value.trim();
    const provider = $("aiTaskProvider")?.value || "auto";
    const status = $("aiTaskStatus");
    if (!task) { if (status) status.textContent = "আগে কাজের বিবরণ লিখো।"; return; }
    if (status) status.textContent = "সংযোগ পরীক্ষা করা হচ্ছে...";
    const bridge = window.minhajDesktop;
    if (!bridge || typeof bridge.dispatchAiTask !== "function") {
      if (status) status.textContent = "AI Task API এখনো Desktop/Worker-এ সংযুক্ত হয়নি। API সংযোগ যোগ না হওয়া পর্যন্ত কাজ পাঠানো যাবে না।";
      report({ok:false,provider:provider === "auto" ? "স্বয়ংক্রিয় নির্বাচন" : provider,summary:task,message:"কোনো AI-তে কাজ পাঠানো হয়নি; ভুয়া completion দেখানো হচ্ছে না।"});
      return;
    }
    const button = $("aiTaskSend");
    if (button) button.disabled = true;
    try {
      const result = await bridge.dispatchAiTask({task, provider});
      report(result);
      if (status) status.textContent = result?.ok ? "কাজের ফলাফল পাওয়া গেছে।" : (result?.error || "কাজ সম্পন্ন হয়নি।");
    } catch (error) {
      report({ok:false,provider,summary:task,message:error.message});
      if (status) status.textContent = "সমস্যা: " + error.message;
    } finally { if (button) button.disabled = false; }
  }

  function setupMusicVoice() {
    const input = $("musicPrompt"), status = $("musicVoiceStatus"), button = $("musicVoiceButton");
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!button) return;
    button.addEventListener("click", () => {
      if (!SpeechRecognition) { if(status) status.textContent = "Voice typing সমর্থিত নয়। Windows-এ Win + H চাপ দিয়ে কথা লিখতে পারো।"; return; }
      const recognition = new SpeechRecognition();
      recognition.lang = "bn-BD"; recognition.interimResults = true; recognition.continuous = true;
      if(status) status.textContent = "শুনছি... গানের বর্ণনা বলো।";
      recognition.onresult = event => { if(input) input.value = Array.from(event.results).map(x => x[0].transcript).join(" "); };
      recognition.onerror = event => { if(status) status.textContent = "মাইক্রোফোন সমস্যা: " + event.error; };
      recognition.onend = () => { if(status && status.textContent.startsWith("শুনছি")) status.textContent = "ভয়েস লেখা যোগ হয়েছে। চাইলে সম্পাদনা করো।"; };
      try { recognition.start(); } catch (_) { if(status) status.textContent = "মাইক্রোফোন চালু করা যায়নি।"; }
    });
  }
  function openSunoWithPrompt() {
    const prompt = $("musicPrompt")?.value.trim(), status = $("musicVoiceStatus");
    if (!prompt) { if(status) status.textContent = "আগে লিখে বা মাইক্রোফোনে বলে গানের বর্ণনা দাও।"; return; }
    const fullPrompt = prompt + " | Create an original song with lyrics, melody, vocals and instrumental arrangement.";
    const open = () => window.open("https://suno.com/create", "_blank", "noopener");
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(fullPrompt).then(() => { if(status) status.textContent = "বর্ণনা কপি হয়েছে। Suno-তে Create-এ পেস্ট করো।"; open(); }).catch(() => { if(status) status.textContent = "Suno খুলছে; বর্ণনাটি হাতে পেস্ট করো।"; open(); });
    else { if(status) status.textContent = "Suno খুলছে; বর্ণনাটি কপি করে পেস্ট করো।"; open(); }
  }
\n  document.addEventListener("DOMContentLoaded", () => {
    renderProviders();\n    renderFreelanceTools();\n    setupMusicVoice();\n    $("musicCreateButton")?.addEventListener("click", openSunoWithPrompt);
    $("aiTaskSend")?.addEventListener("click", submit);
  });
  window.MINHAJTaskCenter = { providers: providers.map(([name]) => name), freelanceTools: freelanceTools.map(([category,name]) => ({category,name})), showResult: report };
})();