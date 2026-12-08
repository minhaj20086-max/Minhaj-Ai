/* MYRA consent-based voice commander for Android and desktop. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const button = $("myraVoiceBtn");
  const status = $("myraPageStatus");
  const output = $("myraPageReply");
  const native = () => window.Capacitor?.Plugins?.MyraCommander;
  let activeRecognition = null;
  let poweredOff = false;
  let isListening = false;
  let restartTimer = null;
  const desktop = () => window.MyraDesktop;
  const say = text => {
    // Stop the task ambience before speaking the command result.
    window.MinhajUISounds?.stopProcessing?.();
    if (output) output.textContent = text;
    if (status) status.textContent = text;
    return window.MinhajAIMain?.speak?.(text);
  };
  const packageMap = [
    [/^(হোয়াটসঅ্যাপ|হোয়াটসঅ্যাপ|whatsapp)( খুলে দাও| খোলো| খোল| খুল| ওপেন| open)?$/i, "com.whatsapp", "whatsapp"],
    [/^(ইউটিউব|youtube)( খুলে দাও| খোলো| খোল| খুল| ওপেন| open)?$/i, "com.google.android.youtube", "youtube"],
    [/^(ফেসবুক|facebook)( খুলে দাও| খোলো| খোল| খুল| ওপেন| open)?$/i, "com.facebook.katana", "facebook"],
    [/^(ক্রোম|chrome)( খুলে দাও| খোলো| খোল| খুল| ওপেন| open)?$/i, "com.android.chrome", "chrome"],
    [/^(জিমেইল|gmail)( খুলে দাও| খোলো| খোল| খুল| ওপেন| open)?$/i, "com.google.android.gm", "gmail"],
    [/^(ক্যামেরা|camera)( খুলে দাও| খোলো| খোল| খুল| ওপেন| open)?$/i, "com.android.camera2"]
  ];
  async function execute(text) {
    const processingSound = window.MinhajUISounds;
    processingSound?.startProcessing?.();
    try {
    const command = String(text || "").trim().toLowerCase();
    const api = native();
    const desktopApi = desktop();
    const openVerb = /(?:খুলে দাও|খুলে|খোলো|খোল|খুলো|খুল|ওপেন করো|ওপেন|চালু করো|চালু|open|launch|start)/i;
    const cleanAppName = command
      .replace(/^(?:মাইরা|মায়রা|মাইর|myra)[, ]*/i, "")
      .replace(/(?:আমাকে|একটু|দয়া করে|please)/g, " ")
      .replace(/(?:অ্যাপ্লিকেশন|অ্যাপ)/g, " ")
      .replace(/(?:খুলে দাও|খুলে|খোলো|খোল|খুলো|খুল|ওপেন করো|ওপেন|চালু করো|চালু|open|launch|start)/g, " ")
      .replace(/[।,.!?]/g, " ").replace(/\s+/g, " ").trim();
    const appAliases = {
      chrome: ["chrome", "google chrome", "ক্রোম", "গুগল ক্রোম"],
      whatsapp: ["whatsapp", "হোয়াটসঅ্যাপ", "হোয়াটসঅ্যাপ", "হোয়াটস অ্যাপ"],
      youtube: ["youtube", "ইউটিউব"],
      facebook: ["facebook", "ফেসবুক"],
      gmail: ["gmail", "জিমেইল"],
      calculator: ["calculator", "ক্যালকুলেটর"],
      notepad: ["notepad", "নোটপ্যাড"],
      vscode: ["visual studio code", "vs code", "vscode", "ভিএস কোড"],
      word: ["word", "microsoft word", "এমএস ওয়ার্ড", "ওয়ার্ড"],
      excel: ["excel", "microsoft excel", "এক্সেল"],
      powerpoint: ["powerpoint", "power point", "পাওয়ারপয়েন্ট"],
      paint: ["paint", "পেইন্ট"],
      settings: ["settings", "সেটিংস"],
      discord: ["discord", "ডিসকর্ড"],
      telegram: ["telegram", "টেলিগ্রাম"],
      spotify: ["spotify", "স্পটিফাই"],
      vlc: ["vlc", "ভিএলসি"],
      zoom: ["zoom", "জুম"],
      teams: ["microsoft teams", "teams", "টিমস"],
      edge: ["microsoft edge", "edge", "এজ"],
      firefox: ["firefox", "ফায়ারফক্স"],
      explorer: ["file explorer", "explorer", "ফাইল এক্সপ্লোরার", "ফাইল ম্যানেজার"]
    };
    const normalizeApp = value => String(value || "").toLowerCase().replace(/[^a-z0-9\\u0980-\\u09ff]/g, "");
    const requestedAlias = Object.entries(appAliases).find(([, names]) => names.some(name => normalizeApp(name) === normalizeApp(cleanAppName)))?.[0] || cleanAppName;

    if (/^(ফাইল|ফাইল ম্যানেজার|ফাইল ব্রাউজার|file manager|file explorer|explorer)( খুলে দাও| খোলো| খোল| খুল| ওপেন| open)?$/i.test(command)) {
      try {
        if (api?.openFileBrowser) await api.openFileBrowser();
        else if (desktopApi?.openFiles) await desktopApi.openFiles("files");
        else throw new Error("এই ডিভাইসে ফাইল ম্যানেজার খোলার সুবিধা নেই।");
        await say("ফাইল ব্রাউজার খুলেছি, BOSS।");
      } catch (e) { await say(e.message || "ফাইল ব্রাউজার খোলা যায়নি।"); }
      return true;
    }
    if (/^(ডাউনলোড|ডাউনলোডস|downloads?)( ফোল্ডার)?( খুলে দাও| খোলো| খোল| খুল| ওপেন| open)?$/i.test(command)) {
      try {
        if (desktopApi?.openFiles) await desktopApi.openFiles("downloads");
        else if (api?.openFileBrowser) await api.openFileBrowser();
        else throw new Error("ডাউনলোড ফোল্ডার খোলা যাচ্ছে না।");
        await say("ডাউনলোড ফোল্ডার খুলেছি, BOSS।");
      } catch (e) { await say(e.message || "ডাউনলোড ফোল্ডার খোলা যায়নি।"); }
      return true;
    }
    if (/^(ব্রাউজার|ইন্টারনেট|browser|web browser|google)( খুলে দাও| খোলো| খোল| খুল| ওপেন| open)?$/i.test(command)) {
      try {
        if (api?.openBrowser) await api.openBrowser({ url: "https://www.google.com" });
        else if (desktopApi?.openBrowser) await desktopApi.openBrowser("https://www.google.com");
        else throw new Error("কোনো ব্রাউজার পাওয়া যায়নি।");
        await say("ব্রাউজার খুলেছি, BOSS।");
      } catch (e) { await say(e.message || "ব্রাউজার খোলা যায়নি।"); }
      return true;
    }
    if (/^(সব অ্যাপ|অ্যাপ তালিকা|ইনস্টল করা অ্যাপ|installed apps|list apps|show apps)( দেখাও| বলো)?$/i.test(command)) {
      try {
        const response = api?.listApps ? await api.listApps() : await desktopApi?.listApps?.();
        const apps = response?.apps || response || [];
        const names = apps.map(app => app.name).filter(Boolean).slice(0, 18);
        await say(names.length ? "BOSS, পাওয়া অ্যাপগুলো হলো: " + names.join(", ") : "ইনস্টল করা অ্যাপের তালিকা পাওয়া যায়নি।");
      } catch (e) { await say(e.message || "অ্যাপের তালিকা পাওয়া যায়নি।"); }
      return true;
    }
    // Open installed desktop apps by their Start-menu shortcut names, including Bengali aliases.
    if (cleanAppName && openVerb.test(command)) {
      try {
        const response = api?.listApps ? await api.listApps() : await desktopApi?.listApps?.();
        const apps = response?.apps || response || [];
        const aliases = appAliases[requestedAlias] || [cleanAppName];
        const wanted = aliases.map(normalizeApp);
        const match = apps.find(app => wanted.includes(normalizeApp(app.name)))
          || apps.find(app => wanted.some(name => name && (normalizeApp(app.name).includes(name) || name.includes(normalizeApp(app.name)))));
        if (match) {
          if (api && match.packageName) await api.openApp({ packageName: match.packageName });
          else if (desktopApi?.openApp) await desktopApi.openApp(match.name);
          else throw new Error("এই অ্যাপটি খোলার সুবিধা পাওয়া যায়নি।");
          await say("ঠিক আছে BOSS, " + match.name + " খুলছি।");
          return true;
        }
        // Known web apps can still open in the default browser if no desktop shortcut exists.
        if (desktopApi?.openApp && ["whatsapp","youtube","facebook","chrome","gmail"].includes(requestedAlias)) {
          await desktopApi.openApp(requestedAlias);
          await say("ঠিক আছে BOSS, " + requestedAlias + " খুলছি।");
          return true;
        }
        await say("BOSS, " + cleanAppName + " নামে কোনো ইনস্টল করা অ্যাপের শর্টকাট খুঁজে পাইনি। অ্যাপটি ইনস্টল আছে কি না দেখুন।");
        return true;
      } catch (e) {
        await say(e.message || "অ্যাপটি খোলা যায়নি।");
        return true;
      }
    }
    for (const [pattern, packageName, appKey] of packageMap) {
      if (pattern.test(command)) {
        try {
          if (api) await api.openApp({ packageName });
          else if (desktop()?.openApp && appKey) await desktop().openApp(appKey);
          else { await say("এই অ্যাপ খোলার সুবিধাটি এই সংস্করণে নেই।"); return true; }
          await say("ঠিক আছে BOSS, অ্যাপটি খুলছি।");
        }
        catch (e) { await say(e.message || "অ্যাপটি খোলা যায়নি।"); }
        return true;
      }
    }
    if (/সেটিংস খুল|open settings/.test(command)) {
      if (api) await api.openSettings({ panel: "settings" });
      else if (desktop()?.openSettings) await desktop().openSettings("settings");
      else await say("Settings খুলতে ডিভাইসের Settings ব্যবহার করুন।");
      return true;
    }
    if (/ওয়াই.?ফাই সেটিংস|wifi settings/.test(command)) {
      if (api) await api.openSettings({ panel: "wifi" });
      else if (desktop) await desktop().openSettings("wifi");
      else await say("Wi-Fi Settings খুলতে ডিভাইসের Settings ব্যবহার করুন।");
      return true;
    }
    const alarm = command.match(/(?:অ্যালার্ম|alarm).{0,12}(\d{1,2})(?:[:টা ]+)(\d{1,2})?/);
    if (alarm && api) {
      const digits = value => Number(String(value).replace(/[০-৯]/g, d => "০১২৩৪৫৬৭৮৯".indexOf(d)));
      const hour = digits(alarm[1]) % 24, minute = digits(alarm[2] || 0);
      try { await api.setAlarm({ hour, minute, message: "MYRA থেকে অ্যালার্ম" }); await say("অ্যালার্ম সেট করার স্ক্রিন খুলেছি, BOSS।"); }
      catch (e) { await say(e.message || "অ্যালার্ম সেট করা যায়নি।"); }
      return true;
    }
    const dial = command.match(/(?:কল দাও|নম্বর ডায়াল|dial)\s*(\+?[0-9০-৯ -]{6,})/);
    if (dial && api) {
      const number = dial[1].replace(/[০-৯]/g, d => "০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/[ -]/g, "");
      try { await api.dial({ number }); await say("ডায়ালার খুলেছি। কল করার আগে নম্বরটি দেখে নিন, BOSS।"); }
      catch (e) { await say(e.message || "ডায়ালার খোলা যায়নি।"); }
      return true;
    }
    const sms = command.match(/মেসেজ লিখে দাও\s*(\+?[0-9০-৯ -]{6,})/);
    if (sms && api) {
      const number = sms[1].replace(/[০-৯]/g, d => "০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/[ -]/g, "");
      await api.composeSms({ number, message: "BOSS-এর নির্দেশে MYRA থেকে খসড়া" });
      await say("মেসেজের খসড়া খুলেছি। পাঠানোর আগে নিজে যাচাই করে নিন, BOSS।");
      return true;
    }
    return false;
    } finally {
      processingSound?.stopProcessing?.();
    }
  }
  async function listen() {
    if (poweredOff || isListening) return;
    isListening = true;
    if (status) status.textContent = "MYRA শুনছে…";
    try {
      let transcript = "";
      if (native()?.recognizeOnce) {
        const result = await native().recognizeOnce();
        transcript = result.text || "";
      } else {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) { await say("এই কম্পিউটারে Chrome/Edge-এর মাইক্রোফোন ভয়েস সুবিধা ব্যবহার করুন।"); poweredOff = true; return; }
        transcript = await new Promise((resolve, reject) => {
          const recognition = new SR();
          activeRecognition = recognition;
          recognition.lang = "bn-BD"; recognition.continuous = false; recognition.interimResults = false;
          recognition.onresult = e => resolve(e.results?.[0]?.[0]?.transcript || "");
          recognition.onerror = e => reject(new Error(e.error));
          recognition.onend = () => { if (activeRecognition === recognition) activeRecognition = null; };
          recognition.start();
        });
      }
      if (poweredOff) return;
      if (!transcript) { await say("BOSS, আপনার কথা বুঝতে পারিনি। আবার বলুন।"); return; }
      if (status) status.textContent = "আপনি বলেছেন: " + transcript;
      const handled = await execute(transcript);
      if (poweredOff) return;
      if (!handled) {
        const answer = await window.MinhajAIMain?.answerUser?.(transcript);
        if (answer && output) output.textContent = answer;
      }
    } catch (error) {
      if (!poweredOff) {
        const message = error?.message || "অনুমতি বা নেটওয়ার্ক পরীক্ষা করুন।";
        await say("ভয়েস কমান্ড চালু হয়নি: " + message);
        if (/permission|অনুমতি|not-allowed|service-not-allowed/i.test(message)) poweredOff = true;
      }
    } finally {
      isListening = false;
      if (!poweredOff) restartTimer = setTimeout(() => { restartTimer = null; listen(); }, 650);
    }
  }
  button?.addEventListener("click", () => { poweredOff = false; listen(); });
  function stop() {
    poweredOff = true;
    if (restartTimer) { clearTimeout(restartTimer); restartTimer = null; }
    try { activeRecognition?.abort?.(); } catch (_) {}
    activeRecognition = null;
    try { native()?.stopRecognition?.(); } catch (_) {}
    window.MinhajAIMain?.stopListening?.();
  }
  window.MyraCommander = Object.freeze({ listen, execute, stop });
})();
