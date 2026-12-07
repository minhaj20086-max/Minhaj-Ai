/* MINHAJ AI consent-based voice commander for Android and desktop. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const button = $("myraVoiceBtn");
  const status = $("myraPageStatus");
  const output = $("myraPageReply");
  const native = () => window.Capacitor?.Plugins?.MyraCommander;
  let activeRecognition = null;
  let poweredOff = false;
  const desktop = () => window.MyraDesktop;
  const say = text => {
    if (output) output.textContent = text;
    if (status) status.textContent = text;
    window.MinhajAIMain?.speak?.(text);
  };
  const packageMap = [
    [/^(হোয়াটসঅ্যাপ|হোয়াটসঅ্যাপ|whatsapp)( খুল| ওপেন| open)?$/i, "com.whatsapp", "whatsapp"],
    [/^(ইউটিউব|youtube)( খুল| ওপেন| open)?$/i, "com.google.android.youtube", "youtube"],
    [/^(ফেসবুক|facebook)( খুল| ওপেন| open)?$/i, "com.facebook.katana", "facebook"],
    [/^(ক্রোম|chrome)( খুল| ওপেন| open)?$/i, "com.android.chrome", "chrome"],
    [/^(জিমেইল|gmail)( খুল| ওপেন| open)?$/i, "com.google.android.gm", "gmail"],
    [/^(ক্যামেরা|camera)( খুল| ওপেন| open)?$/i, "com.android.camera2"]
  ];
  async function execute(text) {
    const command = String(text || "").trim().toLowerCase();
    const api = native();
    for (const [pattern, packageName, appKey] of packageMap) {
      if (pattern.test(command)) {
        try {
          if (api) await api.openApp({ packageName });
          else if (desktop()?.openApp && appKey) await desktop().openApp(appKey);
          else { say("এই অ্যাপ খোলার সুবিধাটি এই সংস্করণে নেই।"); return true; }
          say("ঠিক আছে BOSS, অ্যাপটি খুলছি।");
        }
        catch (e) { say(e.message || "অ্যাপটি খোলা যায়নি।"); }
        return true;
      }
    }
    if (/সেটিংস খুল|open settings/.test(command)) {
      if (api) await api.openSettings({ panel: "settings" });
      else if (desktop()?.openSettings) await desktop().openSettings("settings");
      else say("Settings খুলতে ডিভাইসের Settings ব্যবহার করুন।");
      return true;
    }
    if (/ওয়াই.?ফাই সেটিংস|wifi settings/.test(command)) {
      if (api) await api.openSettings({ panel: "wifi" });
      else if (desktop) await desktop().openSettings("wifi");
      else say("Wi-Fi Settings খুলতে ডিভাইসের Settings ব্যবহার করুন।");
      return true;
    }
    const pcKeyCommands = [
      [/^(?:এন্টার|enter)(?: চাপো| প্রেস করো)?$/, "ENTER"],
      [/^(?:ট্যাব|tab)(?: চাপো| প্রেস করো)?$/, "TAB"],
      [/^(?:এসকেপ|escape)(?: চাপো| প্রেস করো)?$/, "ESC"],
      [/^(?:স্পেস|space)(?: চাপো| প্রেস করো)?$/, "SPACE"],
      [/^(?:ব্যাকস্পেস|backspace)(?: চাপো| প্রেস করো)?$/, "BACKSPACE"],
      [/^(?:কন্ট্রোল সি|ctrl ?\+? ?c)$/, "CTRL_C"],
      [/^(?:কন্ট্রোল ভি|ctrl ?\+? ?v)$/, "CTRL_V"],
      [/^(?:অল্ট ট্যাব|alt ?\+? ?tab)$/, "ALT_TAB"]
    ];
    for (const [pattern, key] of pcKeyCommands) {
      if (pattern.test(command) && desktop()?.pressKey) {
        try { await desktop().pressKey(key); say("ঠিক আছে BOSS, Key পাঠানো হয়েছে।"); }
        catch (e) { say(e.message || "Keyboard command চালানো যায়নি।"); }
        return true;
      }
    }
    if (/^(?:মাউস ক্লিক|mouse click)(?: করো)?$/.test(command) && desktop()?.mouseClick) {
      try { await desktop().mouseClick(); say("ঠিক আছে BOSS, Mouse click করেছি।"); }
      catch (e) { say(e.message || "Mouse click করা যায়নি।"); }
      return true;
    }
    const mouseMove = command.match(/(?:মাউস সরাও|mouse move)\s*(\d{1,5})[ ,]+(\d{1,5})/);
    if (mouseMove && desktop()?.mouseMove) {
      try { await desktop().mouseMove(Number(mouseMove[1]), Number(mouseMove[2])); say("Mouse নির্দিষ্ট জায়গায় সরিয়েছি।"); }
      catch (e) { say(e.message || "Mouse সরানো যায়নি।"); }
      return true;
    }
    const alarm = command.match(/(?:অ্যালার্ম|alarm).{0,12}(\d{1,2})(?:[:টা ]+)(\d{1,2})?/);
    if (alarm && api) {
      const digits = value => Number(String(value).replace(/[০-৯]/g, d => "০১২৩৪৫৬৭৮৯".indexOf(d)));
      const hour = digits(alarm[1]) % 24, minute = digits(alarm[2] || 0);
      try { await api.setAlarm({ hour, minute, message: "MINHAJ AI থেকে অ্যালার্ম" }); say("অ্যালার্ম সেট করার স্ক্রিন খুলেছি, BOSS।"); }
      catch (e) { say(e.message || "অ্যালার্ম সেট করা যায়নি।"); }
      return true;
    }
    const dial = command.match(/(?:কল দাও|নম্বর ডায়াল|dial)\s*(\+?[0-9০-৯ -]{6,})/);
    if (dial && api) {
      const number = dial[1].replace(/[০-৯]/g, d => "০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/[ -]/g, "");
      try { await api.dial({ number }); say("ডায়ালার খুলেছি। কল করার আগে নম্বরটি দেখে নিন, BOSS।"); }
      catch (e) { say(e.message || "ডায়ালার খোলা যায়নি।"); }
      return true;
    }
    const sms = command.match(/মেসেজ লিখে দাও\s*(\+?[0-9০-৯ -]{6,})/);
    if (sms && api) {
      const number = sms[1].replace(/[০-৯]/g, d => "০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/[ -]/g, "");
      await api.composeSms({ number, message: "BOSS-এর নির্দেশে MINHAJ AI থেকে খসড়া" });
      say("মেসেজের খসড়া খুলেছি। পাঠানোর আগে নিজে যাচাই করে নিন, BOSS।");
      return true;
    }
    const typeMatch = command.match(/^(?:টাইপ করো|type text)\s+(.{1,300})$/i);
    if (typeMatch && desktop()?.typeText) {
      try { await desktop().typeText(typeMatch[1]); say("ঠিক আছে BOSS, লেখাটি টাইপ করেছি।"); }
      catch (e) { say(e.message || "লেখা টাইপ করা যায়নি।"); }
      return true;
    }
    return false;
  }
  async function listen() {
    poweredOff = false;
    if (status) status.textContent = "MINHAJ AI শুনছে…";
    try {
      let transcript = "";
      if (native()?.recognizeOnce) {
        const result = await native().recognizeOnce();
        transcript = result.text || "";
      } else {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) { say("এই কম্পিউটারে Chrome/Edge-এর মাইক্রোফোন ভয়েস সুবিধা ব্যবহার করুন।"); return; }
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
      if (!transcript) { say("BOSS, আপনার কথা বুঝতে পারিনি। আবার বলুন।"); return; }
      if (status) status.textContent = "আপনি বলেছেন: " + transcript;
      const handled = await execute(transcript);
      if (poweredOff) return;
      if (!handled) {
        const answer = await window.MinhajAIMain?.answerUser?.(transcript);
        if (answer && output) output.textContent = answer;
      }
    } catch (error) {
      say("ভয়েস কমান্ড চালু হয়নি: " + (error?.message || "অনুমতি বা নেটওয়ার্ক পরীক্ষা করুন।"));
    }
  }
  button?.addEventListener("click", listen);
  function stop() {
    poweredOff = true;
    try { activeRecognition?.abort?.(); } catch (_) {}
    activeRecognition = null;
    window.MinhajAIMain?.stopListening?.();
  }
  window.MyraCommander = Object.freeze({ listen, execute, stop });
})();
