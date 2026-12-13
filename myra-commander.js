/* MYRA voice commander with on-device camera vision; camera frames stay on the phone. */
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
  async function captureVisionFrame(facingMode) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("এই Android WebView-তে ক্যামেরা ব্যবহারের সুবিধা নেই।");
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: facingMode }, width: { ideal: 640 }, height: { ideal: 480 } }
    });
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    try {
      await new Promise((resolve, reject) => {
        video.onloadedmetadata = resolve;
        video.onerror = () => reject(new Error("ক্যামেরার ছবি পড়া যায়নি।"));
        if (video.readyState >= 1) resolve();
      });
      await video.play();
      await new Promise(resolve => setTimeout(resolve, 350));
      const width = Math.min(video.videoWidth || 640, 640);
    if (/(?:কি|কী)\s*দেখছো|দেখে\s*বলো|আমাকে\s*খুঁজে|চারপাশে\s*দেখ|what\s+are\s+you\s+seeing|look\s+around/i.test(command)) {
      try {
        if (api?.requestCameraPermission) await api.requestCameraPermission();
        await say("BOSS, সামনের ক্যামেরা দিয়ে তোমাকে খুঁজছি।");
        const frames = [];
        try { frames.push({ view: "সামনের ক্যামেরা", image: await captureVisionFrame("user") }); } catch (e) { frames.push({ view: "সামনের ক্যামেরা", error: e.message }); }
        await say("BOSS, এবার পেছনের ক্যামেরায় আশপাশ দেখছি।");
        try { frames.push({ view: "পেছনের ক্যামেরা", image: await captureVisionFrame("environment") }); } catch (e) { frames.push({ view: "পেছনের ক্যামেরা", error: e.message }); }
        const usable = frames.filter(frame => frame.image);
        if (!usable.length) throw new Error("কোনো ক্যামেরা থেকে ছবি পাওয়া যায়নি। Android Settings-এ MYRA-র Camera permission পরীক্ষা করুন।");
        if (!api?.analyzeVisionFrames) throw new Error("এই MYRA APK-তে ফোনের ভেতরের Vision Engine এখনো ইনস্টল হয়নি। নতুন APK ইনস্টল করুন।");
        const result = await api.analyzeVisionFrames({ frames: usable });
        const labels = result?.frames || [];
        const bn = {
          person: "মানুষ", human: "মানুষ", face: "মুখ", person: "মানুষ",
          chair: "চেয়ার", table: "টেবিল", desk: "ডেস্ক", bed: "বিছানা",
          couch: "সোফা", sofa: "সোফা", television: "টেলিভিশন", tv: "টিভি",
          laptop: "ল্যাপটপ", computer: "কম্পিউটার", phone: "ফোন", cellphone: "মোবাইল",
          bottle: "বোতল", cup: "কাপ", glass: "গ্লাস", book: "বই",
          car: "গাড়ি", vehicle: "যানবাহন", bicycle: "সাইকেল", motorcycle: "মোটরসাইকেল",
          dog: "কুকুর", cat: "বিড়াল", bird: "পাখি", plant: "গাছ",
          flower: "ফুল", tree: "গাছ", food: "খাবার", window: "জানালা",
          door: "দরজা", sky: "আকাশ", building: "ভবন", house: "বাড়ি",
          clothing: "পোশাক", shoe: "জুতা", bag: "ব্যাগ", water: "পানি"
        };
        const descriptions = labels.map(frame => {
          const names = (frame.labels || []).slice(0, 6).map(item => bn[String(item.text || "").toLowerCase()] || item.text).filter(Boolean);
          if (frame.view?.includes("সামনের")) {
            return frame.faceDetected ? "সামনের ক্যামেরায় তোমার মুখ " + (frame.facePosition || "দেখা যাচ্ছে") + "।" : (names.length ? "সামনের ক্যামেরায় দেখা যাচ্ছে: " + names.join(", ") + "।" : "সামনের ক্যামেরায় তোমার মুখ স্পষ্ট শনাক্ত হয়নি।");
          }
          return names.length ? "পেছনের ক্যামেরায় দেখা যাচ্ছে: " + names.join(", ") + "।" : "পেছনের ক্যামেরার দৃশ্য স্পষ্টভাবে শনাক্ত করতে পারিনি।";
        });
        await say(descriptions.join(" "));
      } catch (e) {
        await say("BOSS, ক্যামেরা দিয়ে দেখতে পারিনি: " + (e.message || "অজানা সমস্যা"));
      }
      return true;
    }
      const height = Math.max(1, Math.round(width * (video.videoHeight || 480) / (video.videoWidth || 640)));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      canvas.getContext("2d").drawImage(video, 0, 0, width, height);
      return canvas.toDataURL("image/jpeg", 0.62);
    } finally {
      stream.getTracks().forEach(track => track.stop());
      video.pause();
      video.srcObject = null;
    }
  }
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

    // Bangladesh date/time: calculate from UTC +06:00 to avoid Android WebView timezone/Intl inconsistencies.
    const dateTimeIntent = /(?:কয়টা|কয়টা|কটা|সময়|সময়|টাইম|তারিখ|ক্যালেন্ডার|কী বার|কি বার|কোন বার|দিন না রাত|দিন নাকি রাত|সকাল না রাত|time now|what time|current time|date today|what date|day or night)/i.test(command);
    if (dateTimeIntent) {
      try {
        const now = new Date(Date.now() + 6 * 60 * 60 * 1000);
        const weekdays = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];
        const months = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
        const bnDigits = value => String(value).replace(/[0-9]/g, digit => "০১২৩৪৫৬৭৮৯"[Number(digit)]);
        const hour = now.getUTCHours();
        const minute = now.getUTCMinutes();
        const hour12 = hour % 12 || 12;
        const time = bnDigits(hour12) + ":" + bnDigits(String(minute).padStart(2, "0")) + (hour < 12 ? " AM" : " PM");
        const date = weekdays[now.getUTCDay()] + ", " + bnDigits(now.getUTCDate()) + " " + months[now.getUTCMonth()] + " " + bnDigits(now.getUTCFullYear());
        const phase = hour >= 5 && hour < 12 ? "সকাল"
          : hour >= 12 && hour < 15 ? "দুপুর"
          : hour >= 15 && hour < 18 ? "বিকেল"
          : hour >= 18 && hour < 20 ? "সন্ধ্যা" : "রাত";
        const dayOrNight = hour >= 6 && hour < 18 ? "দিন" : "রাত";
        await say("BOSS, বাংলাদেশ সময় এখন " + time + "। আজ " + date + "। এখন " + phase + "—""অর্থাৎ " + dayOrNight + "।");
      } catch (error) {
        await say("BOSS, সময় ও তারিখ বলতে সমস্যা হচ্ছে: " + (error.message || "অজানা সমস্যা"));
      }
      return true;
    }
    if (/(?:ফোনের\s*)?(?:লাইট|টর্চ|ফ্ল্যাশলাইট)\s*(?:অন|চালু)(?:\s*(?:করো|করে দাও))?|(?:flashlight|torch)\s*on/i.test(command)) {
      if (!api?.setFlashlight) { await say("BOSS, এই ডিভাইসে ফ্ল্যাশলাইট নিয়ন্ত্রণ পাওয়া যাচ্ছে না।"); return true; }
      try { await api.setFlashlight({ enabled: true }); await say("BOSS, ফোনের লাইট চালু করেছি।"); }
      catch (e) { await say(e.message || "ফোনের লাইট চালু করা যায়নি।"); }
      return true;
    }
    if (/(?:ফোনের\s*)?(?:লাইট|টর্চ|ফ্ল্যাশলাইট)\s*(?:বন্ধ|অফ)(?:\s*(?:করো|করে দাও))?|(?:flashlight|torch)\s*off/i.test(command)) {
      if (!api?.setFlashlight) { await say("BOSS, এই ডিভাইসে ফ্ল্যাশলাইট নিয়ন্ত্রণ পাওয়া যাচ্ছে না।"); return true; }
      try { await api.setFlashlight({ enabled: false }); await say("BOSS, ফোনের লাইট বন্ধ করেছি।"); }
      catch (e) { await say(e.message || "ফোনের লাইট বন্ধ করা যায়নি।"); }
      return true;
    }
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

    // MYRA web, YouTube and WhatsApp actions. Speech behavior is unchanged.
    const digitsOnly = value => String(value || "").replace(/[০-৯]/g, d => "০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/[^0-9+]/g, "");
    const waCall = command.match(/(?:হোয়াটসঅ্যাপ|হোয়াটসঅ্যাপ|whatsapp).{0,12}(?:এ|তে)?\s*(\+?[0-9০-৯][0-9০-৯ -]{5,}).{0,16}(?:কল|call)|(?:কল|call).{0,16}(?:হোয়াটসঅ্যাপ|হোয়াটসঅ্যাপ|whatsapp).{0,12}(\+?[0-9০-৯][0-9০-৯ -]{5,})/i);
    if (waCall && (api?.openBrowser || desktopApi?.openBrowser)) {
      const number = digitsOnly(waCall[1] || waCall[2]);
      try { const url = "https://wa.me/" + number.replace(/^\+/, ""); if (api?.openBrowser) await api.openBrowser({ url }); else await desktopApi.openBrowser(url); await say("BOSS, WhatsApp-এ ওই নম্বরের চ্যাট খুলেছি। কল শুরু করতে WhatsApp-এর voice বা video call আইকনে চাপ দিন।"); }
      catch (e) { await say(e.message || "WhatsApp চ্যাট খোলা যায়নি।"); }
      return true;
    }
    // Strict weather intent: ordinary Bengali chat/greetings must never trigger this.
    const weatherIntent = /(?:আবহাওয়া|আবহাওয়া|weather|তাপমাত্রা|বৃষ্টি হবে|বৃষ্টির সম্ভাবনা|আজ বৃষ্টি|কাল বৃষ্টি)/i.test(command);
    if (weatherIntent) {
      let district = command
        .replace(/^(?:মাইরা|মায়রা|ময়রা|ময়রা|myra)[, ]*/i, "")
        .replace(/(?:আজকের|আজ|আগামীকাল|কালকের|কাল|বর্তমান|এখনকার|এর|জেলার|জেলা|আবহাওয়া|আবহাওয়া|weather|forecast|তাপমাত্রা|কত|কেমন|বৃষ্টি হবে|বৃষ্টির সম্ভাবনা|বলবে|বলো|বলে দাও|জানাও|দেখাও|কী|কি|হবে|হয়েছে|হয়েছে|হচ্ছে|আছে|please|tell me|what is|what's|in|of)/gi, " ")
        .replace(/[?।,!.]/g, " ").replace(/\s+/g, " ").trim();
      if (!district) {
        await say("BOSS, কোন জেলার আবহাওয়া জানতে চাও? যেমন সিলেট, ঢাকা, চট্টগ্রাম বা কক্সবাজার বলো।");
        return true;
      }
      try {
        if (!window.MyraWeather?.getWeather) throw new Error("Weather module এখনো লোড হয়নি।");
        await say("BOSS, " + district + " জেলার লাইভ আবহাওয়ার তথ্য খুঁজছি।");
        const report = await window.MyraWeather.getWeather(district);
        await say(report);
      } catch (error) {
        await say("BOSS, আবহাওয়ার তথ্য আনতে পারিনি: " + (error.message || "নেটওয়ার্ক সমস্যা"));
      }
      return true;
    }

    // Songwriting requests belong to MYRA's AI writer, never the YouTube search/player.
    // Return false so the caller forwards the request to MinhajAIMain.answerUser().
    const songwritingRequest = /(?:গান|গানের কথা|লিরিক্স|lyrics|song).{0,45}(?:লিখ|লেখ|রচ|বানাও|তৈরি কর|compose|write)|(?:লিখে দাও|লিখে দিবে|লিখে দেবে|লিখে দিও|রচনা কর|write|compose).{0,45}(?:গান|লিরিক্স|lyrics|song)/i.test(command);
    if (songwritingRequest) return false;

    // Bengali-first YouTube music intent: supports "মায়রা, ইউটিউবে [গান] চালাও",
    // "[গানের নাম] গানটা ইউটিউবে বাজাও", and common ASR spellings of YouTube.
    const ytCommand = command
      .replace(/^(?:মাইরা|মায়রা|ময়রা|ময়রা|myra)[, ]*/i, "")
      .replace(/^(?:একটু|দয়া করে|প্লিজ|please)\s*/i, "")
      .replace(/[।!?]+$/g, "").trim();
    const hasYouTube = /(?:ইউটিউব|ইউটুব|ইউ টিউব|youtube)/i.test(ytCommand);
    const hasPlayVerb = /(?:চালাও|চালিয়ে দাও|বাজাও|শোনাও|প্লে করো|প্লে|play|শুনতে চাই)/i.test(ytCommand);
    const hasMusicWord = /(?:গান|মিউজিক|song|music|ভিডিও)/i.test(ytCommand);
    if ((hasYouTube && (hasPlayVerb || hasMusicWord)) || (/^(?:গান|মিউজিক|song|music)\s+.+(?:চালাও|বাজাও|শোনাও|play)$/i.test(ytCommand))) {
      let query = ytCommand
        .replace(/(?:ইউটিউব|ইউটুব|ইউ টিউব|youtube)(?:\s*(?:এ|তে|এর|এতে))?/gi, " ")
        .replace(/(?:আমাকে|একটু|দয়া করে|প্লিজ|please|গিয়ে|গিয়ে|যেয়ে|যেয়ে|তারপর|প্রথম|এক নম্বর)/gi, " ")
        .replace(/(?:গানটি|গানটা|গানখানা|গানগুলো|গান|মিউজিক|song|music|ভিডিওটি|ভিডিও|video)/gi, " ")
        .replace(/(?:সার্চ করে|সার্চ করো|খুঁজে বের করে|খুঁজে|search(?: করে)?|চালিয়ে দাও|চালাও|বাজাও|শোনাও|প্লে করে দাও|প্লে করবে|প্লে করো|প্লে|play(?: it)?|শুনতে চাই)/gi, " ")
        .replace(/^(?:মাইরা|মায়রা|ময়রা|ময়রা|myra)\s*/i, "")
        .replace(/\s+/g, " ").trim();
      // A generic "play a song" request searches for a popular Bengali song automatically.
      try {
        if (!query) query = "বাংলা গান";
        const music = window.MinhajYouTubeMusic;
        if (music?.play) {
          const result = await music.play(query, { explicitIntent: true });
          if (!result?.ok) throw new Error(result?.error || "YouTube-এ গানটি পাওয়া যায়নি।");
          await say(result.autoOpened
            ? "BOSS, " + (result.title || query) + " গানটি YouTube অ্যাপে খুলতে পাঠিয়েছি।"
            : result.manualPlayback
              ? "BOSS, YouTube-এ " + query + " খুঁজেছি। প্রথম ফলাফলে চাপ দিয়ে গান চালান।"
              : "BOSS, " + (result.title || query) + " গানটি চালানোর চেষ্টা করছি।");
        } else {
          const url = "https://www.youtube.com/results?search_query=" + encodeURIComponent(query);
          if (api?.openBrowser) await api.openBrowser({ url });
          else if (desktopApi?.openBrowser) await desktopApi.openBrowser(url);
          else throw new Error("YouTube সার্চ খোলা যাচ্ছে না।");
          await say("BOSS, YouTube-এ " + query + " খুঁজে দিয়েছি।");
        }
      } catch (e) { await say(e.message || "YouTube-এ গান চালানো যায়নি।"); }
      return true;
    }
    const webSearch = command.match(/^(?:মাইরা[, ]*)?(?:গুগলে|ইন্টারনেটে|ওয়েবে|ওয়েবে|google এ|search)\s*(?:খুঁজে দাও|খুঁজো|সার্চ করো|search|find)?\s*(.+)$/i);
    if (webSearch && webSearch[1]) {
      const query = webSearch[1].trim();
      try { const url = "https://www.google.com/search?q=" + encodeURIComponent(query); if (api?.openBrowser) await api.openBrowser({ url }); else if (desktopApi?.openBrowser) await desktopApi.openBrowser(url); else throw new Error("ওয়েব সার্চ খোলা যাচ্ছে না।"); await say("BOSS, " + query + " খুঁজে দিয়েছি।"); }
      catch (e) { await say(e.message || "সার্চ করা যায়নি।"); }
      return true;
    }
    const closeRequest = command.match(/^(?:মাইরা[, ]*)?(?:বন্ধ করো|বন্ধ করে দাও|close|quit|exit)\s+(.+?)$|^(.+?)\s+(?:বন্ধ করো|বন্ধ করে দাও|close|quit|exit)$/i);
    if (closeRequest) {
      const target = (closeRequest[1] || closeRequest[2] || "").replace(/(?: অ্যাপ)$/i, "").trim();
      try {
        const response = api?.listApps ? await api.listApps() : await desktopApi?.listApps?.();
        const apps = response?.apps || response || [];
        const key = Object.entries(appAliases).find(([, names]) => names.some(n => normalizeApp(n) === normalizeApp(target)))?.[0];
        const aliases = appAliases[key] || [target];
        const wanted = aliases.map(normalizeApp);
        const match = apps.find(app => wanted.includes(normalizeApp(app.name)) || wanted.some(n => n && normalizeApp(app.name).includes(n)));
        if (match?.packageName && api?.openAppSettings) { await api.openAppSettings({ packageName: match.packageName }); await say("BOSS, " + match.name + "-এর App Info খুলেছি। Android-এ Force stop চাপলে অ্যাপটি বন্ধ হবে।"); }
        else if (desktopApi?.closeApp) { await desktopApi.closeApp(match?.name || target); await say(target + " বন্ধ করার নির্দেশ দিয়েছি, BOSS।"); }
        else await say(api ? "BOSS, Android অন্য অ্যাপকে সরাসরি Force stop করতে দেয় না। App Info খুলে Force stop করতে হবে।" : "BOSS, এই অ্যাপটি Windows-এ বন্ধ করার উপযোগী প্রসেস পাওয়া যায়নি।");
      } catch (e) { await say(e.message || "অ্যাপ বন্ধ করার অপশন খোলা যায়নি।"); }
      return true;
    }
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
    const cognitive = await window.MyraCognitiveEngine?.run?.(text);
    if (cognitive?.handled) { await say(cognitive.message); return true; }
    if (cognitive?.reply) { await say(cognitive.reply); return true; }
    return false;
    } finally {
      processingSound?.stopProcessing?.();
    }
  }
  let clapStream = null, clapContext = null, clapFrame = null;
  async function stopClapWake() {
    if (clapFrame) cancelAnimationFrame(clapFrame);
    clapFrame = null;
    if (clapStream) clapStream.getTracks().forEach(track => track.stop());
    clapStream = null;
    if (clapContext) { try { await clapContext.close(); } catch (_) {} }
    clapContext = null;
  }
  async function startClapWake() {
    if (!navigator.mediaDevices?.getUserMedia || clapStream || isListening) return;
    poweredOff = true;
    try {
      clapStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      clapContext = new (window.AudioContext || window.webkitAudioContext)();
      const source = clapContext.createMediaStreamSource(clapStream);
      const analyser = clapContext.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      let lastClap = 0, firstClap = 0, cooldown = 0;
      if (status) status.textContent = "দুইবার তালি দিলে MYRA শুনবে…";
      const detect = () => {
        if (!clapStream) return;
        analyser.getByteTimeDomainData(samples);
        let peak = 0;
        for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i] - 128) / 128);
        const now = performance.now();
        if (peak > 0.42 && now - lastClap > 220 && now > cooldown) {
          lastClap = now;
          if (!firstClap || now - firstClap > 1400) firstClap = now;
          else {
            cooldown = now + 1800;
            firstClap = 0;
            stopClapWake().then(() => { poweredOff = false; if (status) status.textContent = "তালি শনাক্ত হয়েছে — MYRA শুনছে…"; listen(); });
            return;
          }
        }
        clapFrame = requestAnimationFrame(detect);
      };
      clapFrame = requestAnimationFrame(detect);
    } catch (e) {
      await stopClapWake();
      if (status) status.textContent = "তালি শনাক্ত করতে মাইক্রোফোন অনুমতি দিন, অথবা VOICE চাপুন।";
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
  button?.addEventListener("click", () => { stopClapWake(); poweredOff = false; listen(); });
  function stop() {
    poweredOff = true;
    stopClapWake();
    if (restartTimer) { clearTimeout(restartTimer); restartTimer = null; }
    try { activeRecognition?.abort?.(); } catch (_) {}
    activeRecognition = null;
    try { native()?.stopRecognition?.(); } catch (_) {}
    window.MinhajAIMain?.stopListening?.();
  }
  window.MyraCommander = Object.freeze({ listen, execute, stop, startClapWake, stopClapWake });
})();
