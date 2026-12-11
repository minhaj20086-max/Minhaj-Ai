/* MYRA COGNITIVE ACTION ENGINE
   Converts natural Bengali/English instructions into a tiny, allow-listed action plan.
   The AI proposes; this local module validates and executes only supported safe actions.
*/
(() => {
  "use strict";
  if (window.MyraCognitiveEngine) return;

  const normalize = value => String(value || "").toLocaleLowerCase()
    .replace(/[।!?.,]/g, " ").replace(/\s+/g, " ").trim();
  const digits = value => String(value || "")
    .replace(/[০-৯]/g, d => "০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/[^0-9+]/g, "");
  const actionWords = /খুলে দাও|খোলো|খুল|চালু করো|চালাও|বাজাও|খুঁজে দাও|সার্চ করো|search|open|launch|start|set alarm|অ্যালার্ম|ডায়াল|কল দাও|মেসেজ লিখে|সেটিংস/i;
  const native = () => window.Capacitor?.Plugins?.MyraCommander;
  const desktop = () => window.MyraDesktop;

  function parseJSON(raw) {
    const value = String(raw || "").trim().replace(/^\`\`\`(?:json)?\s*/i, "").replace(/\s*\`\`\`$/, "");
    try { return JSON.parse(value); } catch (_) {}
    const start = value.indexOf("{"), end = value.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try { return JSON.parse(value.slice(start, end + 1)); } catch (_) {}
    }
    return null;
  }

  async function getPlan(command) {
    if (!window.MinhajAIChat?.ask || !actionWords.test(command)) return null;
    const prompt = [
      "তুমি MYRA-র local action planner। BOSS-এর নিচের নির্দেশকে JSON action plan-এ রূপান্তর করো।",
      "শুধু JSON দেবে, কোনো markdown বা ব্যাখ্যা নয়। Schema: { \"actions\": [ { \"type\": \"open_app|open_url|web_search|open_settings|set_alarm|dial_number|draft_sms\", \"app\": \"\", \"url\": \"\", \"query\": \"\", \"panel\": \"settings|wifi|bluetooth|sound|display\", \"hour\": 0, \"minute\": 0, \"number\": \"\", \"message\": \"\" } ], \"reply\": \"\" }",
      "নিয়ম: সর্বোচ্চ ৩টি action, নির্দেশের বাইরে কিছু যোগ করবে না। অ্যাপ খোলা, ওয়েবসাইট খোলা, ওয়েব সার্চ, Settings খোলা, অ্যালার্মের স্ক্রিন খোলা, ডায়ালার খোলা, SMS draft তৈরি করা ছাড়া অন্য কাজের action বানাবে না।",
      "কখনো send_sms, payment, purchase, delete, install, shell, terminal, file-write, password, account-change, background-monitoring বা security-bypass action দেবে না। SMS হলে শুধু draft_sms; পাঠাবে না। কল হলে শুধু dial_number; কল করবে না। অ্যালার্ম হলে শুধু system alarm UI খুলবে।",
      "সাধারণ প্রশ্ন/আলাপ হলে actions খালি রাখবে। অস্পষ্ট নির্দেশ হলে actions খালি রেখে reply-তে একটি সংক্ষিপ্ত প্রশ্ন করবে।",
      "BOSS-এর নির্দেশ: " + String(command).slice(0, 1200)
    ].join("\n");
    try {
      const result = await window.MinhajAIChat.ask(prompt, {});
      if (!result?.ok) return null;
      const data = parseJSON(result.reply);
      if (!data || !Array.isArray(data.actions)) return null;
      return { actions: data.actions.slice(0, 3), reply: String(data.reply || "").slice(0, 400) };
    } catch (error) {
      console.warn("MYRA cognitive planning unavailable:", error);
      return null;
    }
  }

  async function installedApps() {
    const api = native(), desk = desktop();
    const result = api?.listApps ? await api.listApps() : await desk?.listApps?.();
    return { apps: result?.apps || result || [], api, desk };
  }

  async function runAction(action) {
    if (!action || typeof action !== "object") return { ok: false, message: "Action format ঠিক নয়।" };
    const type = String(action.type || "");
    const api = native(), desk = desktop();

    if (type === "open_app") {
      const requested = normalize(action.app);
      if (!requested) return { ok: false, message: "কোন অ্যাপ খুলব তা বুঝিনি।" };
      const { apps } = await installedApps();
      const compact = value => normalize(value).replace(/[^a-z0-9\u0980-\u09ff]/g, "");
      const key = compact(requested);
      const exact = apps.filter(item => compact(item.name) === key);
      const partial = apps.filter(item => compact(item.name).includes(key) || key.includes(compact(item.name)));
      const matches = exact.length ? exact : partial;
      if (matches.length !== 1) return { ok: false, message: matches.length > 1 ? "একাধিক অ্যাপ মিলে গেছে। অ্যাপের পুরো নাম বলুন।" : requested + " নামে ইনস্টল করা অ্যাপ পাইনি।" };
      const app = matches[0];
      if (api && app.packageName) await api.openApp({ packageName: app.packageName });
      else if (desk?.openApp) await desk.openApp(app.name);
      else return { ok: false, message: "এই ডিভাইসে অ্যাপ খোলার সংযোগ নেই।" };
      return { ok: true, message: app.name + " খুলেছি, BOSS।" };
    }

    if (type === "open_url") {
      const url = String(action.url || "");
      let parsed;
      try { parsed = new URL(url); } catch (_) { return { ok: false, message: "ওয়েব ঠিকানাটি সঠিক নয়।" }; }
      if (!["https:", "http:"].includes(parsed.protocol) || parsed.username || parsed.password) return { ok: false, message: "নিরাপত্তার জন্য শুধু সাধারণ HTTP/HTTPS ঠিকানা খোলা যাবে।" };
      if (api?.openBrowser) await api.openBrowser({ url: parsed.href });
      else if (desk?.openBrowser) await desk.openBrowser(parsed.href);
      else window.open(parsed.href, "_blank", "noopener,noreferrer");
      return { ok: true, message: "ওয়েবসাইট খুলেছি, BOSS।" };
    }

    if (type === "web_search") {
      const query = String(action.query || "").trim();
      if (!query) return { ok: false, message: "কী খুঁজব তা বুঝিনি।" };
      const url = "https://www.google.com/search?q=" + encodeURIComponent(query);
      if (api?.openBrowser) await api.openBrowser({ url });
      else if (desk?.openBrowser) await desk.openBrowser(url);
      else window.open(url, "_blank", "noopener,noreferrer");
      return { ok: true, message: query + " ওয়েবে খুঁজে দিয়েছি।" };
    }

    if (type === "open_settings") {
      const panel = ["settings", "wifi", "bluetooth", "sound", "display"].includes(action.panel) ? action.panel : "settings";
      if (api?.openSettings) await api.openSettings({ panel });
      else if (desk?.openSettings) await desk.openSettings(panel);
      else return { ok: false, message: "ডিভাইস Settings খোলার সংযোগ নেই।" };
      return { ok: true, message: "Settings খুলেছি, BOSS।" };
    }

    if (type === "set_alarm") {
      if (!api?.setAlarm) return { ok: false, message: "এই ডিভাইসে অ্যালার্ম খোলার সংযোগ নেই।" };
      const hour = Number(action.hour), minute = Number(action.minute);
      if (!Number.isInteger(hour) || hour < 0 || hour > 23 || !Number.isInteger(minute) || minute < 0 || minute > 59) return { ok: false, message: "অ্যালার্মের সময়টি ঠিক বুঝিনি।" };
      await api.setAlarm({ hour, minute, message: "MYRA থেকে অ্যালার্ম" });
      return { ok: true, message: "অ্যালার্ম সেট করার স্ক্রিন খুলেছি। সময় দেখে Save চাপুন, BOSS।" };
    }

    if (type === "dial_number") {
      if (!api?.dial) return { ok: false, message: "ফোন ডায়ালারের সংযোগ নেই।" };
      const number = digits(action.number);
      if (number.replace(/\D/g, "").length < 6) return { ok: false, message: "ফোন নম্বরটি ঠিক নয়।" };
      await api.dial({ number });
      return { ok: true, message: "ডায়ালার খুলেছি। নম্বর যাচাই করে নিজে কল করুন, BOSS।" };
    }

    if (type === "draft_sms") {
      if (!api?.composeSms) return { ok: false, message: "SMS draft খোলার সংযোগ নেই।" };
      const number = digits(action.number), message = String(action.message || "").slice(0, 1000);
      if (number.replace(/\D/g, "").length < 6 || !message) return { ok: false, message: "SMS-এর নম্বর বা লেখা অসম্পূর্ণ।" };
      await api.composeSms({ number, message });
      return { ok: true, message: "SMS draft খুলেছি। পাঠানোর আগে পড়ে নিজে Send চাপুন, BOSS।" };
    }
    return { ok: false, message: "এই ধরনের কাজ MYRA-র নিরাপদ action তালিকায় নেই।" };
  }

  async function run(command) {
    const offlineStore = window.MyraOfflineCommands;
    const saved = !navigator.onLine ? offlineStore?.find(command) : null;
    const plan = saved ? { actions: saved.actions, reply: "" } : await getPlan(command);
    if (!plan) return { handled: false, offline: !navigator.onLine };
    if (!plan.actions.length) return plan.reply ? { handled: false, reply: plan.reply } : { handled: false };
    const results = [];
    for (const action of plan.actions) {
      const result = await runAction(action);
      results.push(result);
      if (!result.ok) break;
    }
    const done = results.filter(item => item.ok).length;
    const ok = done === plan.actions.length;
    // Remember only successful, repeatable, non-sensitive plans on this device.
    if (ok && !saved) offlineStore?.remember(command, plan.actions);
    const summary = results.map(item => item.message).join(" ");
    return {
      handled: true,
      ok,
      offline: !!saved,
      message: saved ? "সংরক্ষিত অফলাইন কমান্ড চালিয়েছি। " + summary : summary || plan.reply || "কাজটি সম্পন্ন করা যায়নি।"
    };
  }

  window.MyraCognitiveEngine = Object.freeze({ run, getPlan, runAction });
  console.info("MYRA Cognitive Action Engine ready; actions are locally allow-listed.");
})();
