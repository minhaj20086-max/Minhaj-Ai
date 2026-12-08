/* MINHAJ AI — shared feature integration layer.
   Connects the task orchestrator and multi-agent coordinator to the configured
   shared AI backend. These are specialist roles on one backend, not separate
   third-party AI models. No files, settings, or external actions are executed.
*/
(() => {
  "use strict";
  if (window.MinhajFeatureIntegration) return;

  const rolePrompts = {
    coding: "তুমি MINHAJ AI-এর Coding Specialist। কোডের সমস্যা বিশ্লেষণ করো, প্রয়োজনীয় ফাইল ও dependency উল্লেখ করো, নিরাপদ patch প্রস্তাব করো, test plan দাও। অনুমোদন ছাড়া বাস্তব ফাইল পরিবর্তন হয়েছে বলবে না।",
    research: "তুমি MINHAJ AI-এর Research Specialist। তথ্য, অনিশ্চয়তা ও যাচাইয়ের প্রয়োজন আলাদা করে বলো। লাইভ ওয়েব-সার্চ না থাকলে সর্বশেষ তথ্য যাচাই হয়েছে দাবি করবে না।",
    writing: "তুমি MINHAJ AI-এর Writing Specialist। ব্যবহারকারীর উদ্দেশ্য ও ভাষা অনুযায়ী সম্পূর্ণ ব্যবহারযোগ্য লেখা তৈরি করো।",
    design: "তুমি MINHAJ AI-এর Design Specialist। বর্তমান UI ও design constraints অক্ষুণ্ণ রেখে layout, accessibility ও responsive আচরণের প্রস্তাব দাও।",
    planning: "তুমি MINHAJ AI-এর Planning Specialist। কাজকে dependency-সহ ছোট ধাপে ভাগ করো, ঝুঁকি ও যাচাইয়ের ধাপ উল্লেখ করো।",
    general: "তুমি MINHAJ AI-এর General Specialist। প্রশ্নের উদ্দেশ্য বুঝে সরাসরি, নির্ভুল ও ব্যবহারযোগ্য উত্তর দাও।"
  };

  async function askAs(role, task, context = {}) {
    const bridge = window.MinhajAIChat;
    if (!bridge?.ask) throw new Error("AI Chat Bridge এখনো প্রস্তুত নয়।");
    const prefix = rolePrompts[role] || rolePrompts.general;
    const result = await bridge.ask(
      prefix + "\n\nকাজ: " + String(task || "") +
      (context.analysis ? "\n\nকাজের বিশ্লেষণ: " + JSON.stringify(context.analysis) : "")
    );
    if (!result?.ok || !result.reply) throw new Error(result?.error || "AI backend উত্তর দেয়নি।");
    return result.reply;
  }

  // Route legacy specialist modules through the same secure backend bridge.
  // These adapters generate text/plans only; they do not publish or render audio.
  if (typeof window.MinhajAIRequest !== "function") {
    window.MinhajAIRequest = async prompt => {
      const bridge = window.MinhajAIChat;
      if (!bridge?.ask) throw new Error("AI Chat Bridge এখনো প্রস্তুত নয়।");
      const result = await bridge.ask(String(prompt || ""));
      if (!result?.ok || !result.reply) throw new Error(result?.error || "AI backend উত্তর দেয়নি।");
      return result.reply;
    };
  }
  if (window.MinhajAIMusicProducer?.setProvider) {
    window.MinhajAIMusicProducer.setProvider(async ({ prompt }) => {
      const reply = await window.MinhajAIRequest(prompt);
      return { connected: true, provider: "MINHAJ AI shared backend", reply,
        audioGenerated: false, message: "AI production plan তৈরি হয়েছে; অডিও render করতে আলাদা audio-generation engine প্রয়োজন।" };
    });
  }

  const orchestrator = window.MinhajAITaskOrchestrator;
  const multiAgent = window.MyraMultiAgent;
  const registered = [];
  if (orchestrator?.registerProvider) {
    for (const role of Object.keys(rolePrompts)) {
      orchestrator.registerProvider(role, (task, context) => askAs(role, task, context), {
        name: role.toUpperCase() + " Specialist (shared backend)",
        model: "configured MINHAJ AI backend"
      });
      registered.push(role);
    }
  }
  if (multiAgent?.registerAgent) {
    for (const role of Object.keys(rolePrompts)) {
      multiAgent.registerAgent(role, (task, context) => askAs(role, task, context));
    }
  }

  function buildPromptContext() {
    const available = [
      ["coding", !!window.MinhajAICoding],
      ["teacher", !!window.MyraTeacher],
      ["emotion", !!window.MyraEmotion],
      ["memory", !!window.MyraMemory],
      ["productivity", !!window.MyraProductivity],
      ["workflow", !!window.MinhajAIWorkflowBuilder],
      ["music", !!window.MinhajAIMusicAssistant || !!window.MinhajAIMusicProducer],
      ["social", !!window.MinhajAISocialMedia],
      ["system health", !!window.MinhajAISystemHealth],
      ["voice studio", !!window.MinhajVoiceStudio],
      ["brain games", !!window.MinhajBrainGames],
      ["daily wellness", !!window.MinhajDailyWellness],
      ["security center", !!window.MinhajAISecurity]
    ].filter(item => item[1]).map(item => item[0]);
    return available.length
      ? "লোড হওয়া স্থানীয় MINHAJ AI মডিউল: " + available.join(", ") + ". কোনো মডিউল শুধু লোড হয়েছে বলে তার বাহ্যিক অনুমতি বা কাজ সম্পন্ন হয়েছে ধরে নেবে না।"
      : "";
  }

  window.MinhajFeatureIntegration = Object.freeze({
    registeredProviders: registered.slice(),
    buildPromptContext,
    askAs,
    getStatus() {
      return {
        providerRoles: orchestrator?.listProviders?.() || [],
        multiAgentRoles: multiAgent?.getSelectedAgents?.() || [],
        sharedBackend: !!window.MINHAJ_AI_CHAT_ENDPOINT
      };
    }
  });
  console.info("MINHAJ feature integration ready:", registered.join(", "));
})();
