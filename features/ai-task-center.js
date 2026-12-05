/* MINHAJ AI Task Center: honest provider catalogue and completed-file reports. */
(() => {
  const providers = [
    ["ChatGPT","OpenAI"],["Gemini","Google"],["Claude","Anthropic"],["Copilot","Microsoft"],
    ["Perplexity","Perplexity"],["Grok","xAI"],["DeepSeek","DeepSeek"],["Mistral AI","Mistral"],
    ["Meta AI","Meta"],["Poe","Quora"],["Character.AI","Character.AI"],["Pi AI","Inflection"],
    ["You.com","You.com"],["Phind","Phind"],["NotebookLM","Google"],["Gamma","Gamma"],
    ["Canva AI","Canva"],["Runway","Runway"],["ElevenLabs","ElevenLabs"],["Suno AI","Suno"]
  ];
  const $ = id => document.getElementById(id);
  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function renderProviders() {
    const root = $("aiProviderList");
    if (!root) return;
    root.innerHTML = providers.map(([name, company]) =>
      '<div class="ai-provider-row"><b>' + escapeHTML(name) + '</b><span>' + escapeHTML(company) + '</span><small>API সংযোগ প্রয়োজন</small></div>'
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
  document.addEventListener("DOMContentLoaded", () => {
    renderProviders();
    $("aiTaskSend")?.addEventListener("click", submit);
  });
  window.MINHAJTaskCenter = { providers: providers.map(([name]) => name), showResult: report };
})();