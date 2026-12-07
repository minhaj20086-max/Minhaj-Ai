/* MINHAJ AI — 20 built-in command actions */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const aliases = [
    [/^(help|সাহায্য|কমান্ড তালিকা|কি কি করতে পারো)$/, "help"],
    [/^(time|সময়|সময় বলো|কয়টা বাজে)$/, "time"],
    [/^(date|তারিখ|আজ কত তারিখ)$/, "date"],
    [/^(open settings|সেটিংস খোলো|সেটিংস ওপেন)$/, "settings-open"],
    [/^(close settings|সেটিংস বন্ধ)$/, "settings-close"],
    [/^(open myra|মায়রা খোলো|মাইরা খোলো)$/, "myra-open"],
    [/^(close myra|মায়রা বন্ধ|মাইরা বন্ধ)$/, "myra-close"],
    [/^(open youtube team|ইউটিউব টিম খোলো)$/, "youtube"],
    [/^(open cartoon team|কার্টুন টিম খোলো)$/, "cartoon"],
    [/^(open private room|প্রাইভেট রুম খোলো)$/, "private-room"],
    [/^(open meeting|meeting room খোলো|মিটিং রুম খোলো)$/, "meeting"],
    [/^(close meeting|মিটিং বন্ধ)$/, "meeting-close"],
    [/^(start voice|ভয়েস চালু|শোনা শুরু করো)$/, "voice-start"],
    [/^(stop voice|ভয়েস বন্ধ|শোনা বন্ধ করো)$/, "voice-stop"],
    [/^(stop speaking|চুপ করো|কথা বন্ধ করো|থামো)$/, "interrupt"],
    [/^(clear command log|কমান্ড হিস্ট্রি পরিষ্কার)$/, "log-clear"],
    [/^(show system status|সিস্টেম স্ট্যাটাস|স্ট্যাটাস দেখাও)$/, "status"],
    [/^(open dashboard|ড্যাশবোর্ড খোলো|হোমে যাও)$/, "home"],
    [/^(language english|ইংরেজি চালু|ইংরেজিতে কথা বলো)$/, "english"],
    [/^(language bangla|বাংলা চালু|বাংলায় কথা বলো)$/, "bangla"]
  ];
  const helpText = "২০টি কমান্ড: help, time, date, open/close settings, open/close myra, open youtube team, open cartoon team, open private room, open/close meeting, start/stop voice, stop speaking, clear command log, show system status, open dashboard, language english, language bangla.";
  function handle(raw) {
    const text = String(raw || "").trim().toLowerCase().replace(/[.!?।]+$/g, "");
    const match = aliases.find(([re]) => re.test(text));
    if (!match) return null;
    const action = match[1];
    const click = id => { const el = $(id); if (!el) return false; el.click(); return true; };
    const result = (message, ok=true) => ({ handled:true, message, ok });
    switch(action) {
      case "help": return result(helpText);
      case "time": return result("এখন সময়: " + new Intl.DateTimeFormat("bn-BD",{hour:"numeric",minute:"2-digit",second:"2-digit"}).format(new Date()));
      case "date": return result("আজকের তারিখ: " + new Intl.DateTimeFormat("bn-BD",{dateStyle:"full"}).format(new Date()));
      case "settings-open": return result(click("settingsBtn") ? "Settings খুলেছি।" : "Settings বাটন পাওয়া যায়নি।", !!$("settingsBtn"));
      case "settings-close": return result(click("closeSettings") ? "Settings বন্ধ করেছি।" : "Settings বন্ধ করার বাটন পাওয়া যায়নি।", !!$("closeSettings"));
      case "myra-open": return result(click("myraPageBtn") ? "MYRA workspace খুলেছি।" : "MYRA workspace বাটন পাওয়া যায়নি।", !!$("myraPageBtn"));
      case "myra-close": return result(click("myraPageClose") ? "MYRA workspace বন্ধ করেছি।" : "MYRA close বাটন পাওয়া যায়নি।", !!$("myraPageClose"));
      case "youtube": return result(click("youtubeStudioBtn") ? "YouTube Team workspace খুলেছি।" : "YouTube Team বাটন পাওয়া যায়নি।", !!$("youtubeStudioBtn"));
      case "cartoon": return result(click("cartoonTeamBtn") ? "Cartoon Team workspace খুলেছি।" : "Cartoon Team বাটন পাওয়া যায়নি।", !!$("cartoonTeamBtn"));
      case "private-room": return result(click("bossPrivateRoomBtn") ? "BOSS Private Room খুলেছি।" : "Private Room বাটন পাওয়া যায়নি।", !!$("bossPrivateRoomBtn"));
      case "meeting": if ($("meetingDialog")?.showModal) { $("meetingDialog").showModal(); return result("Meeting Room খুলেছি।"); } return result("Meeting Room পাওয়া যায়নি।",false);
      case "meeting-close": $("meetingDialog")?.close(); return result("Meeting Room বন্ধ করেছি।");
      case "voice-start": window.MinhajAIMain?.startListening?.(); return result("Voice listening চালু করার অনুরোধ পাঠিয়েছি।");
      case "voice-stop": window.MinhajAIMain?.stopListening?.(); return result("Voice listening বন্ধ করেছি।");
      case "interrupt": window.MinhajAIMain?.stopListening?.(); window.MinhajElevenLabs?.stop?.(); window.speechSynthesis?.cancel(); return result("চলমান ভয়েস থামিয়েছি।");
      case "log-clear": $("commandActivity")?.replaceChildren(); return result("Command log পরিষ্কার করেছি।");
      case "status": return result("MINHAJ AI dashboard চালু। Network ও AI availability ইন্টারনেট/backend সংযোগের ওপর নির্ভরশীল।");
      case "home": ["myraPage","youtubeStudioPage","cartoonTeamPage","bossPrivateRoomPage"].forEach(id => $(id)?.setAttribute("hidden","")); return result("মূল Dashboard-এ ফিরেছি।");
      case "english": localStorage.setItem("minhaj-ai-language","en"); return result("English response mode সেট করেছি।");
      case "bangla": localStorage.setItem("minhaj-ai-language","bn"); return result("বাংলা response mode সেট করেছি।");
      default: return null;
    }
  }
  window.MinhajCommandRouter = Object.freeze({ handle, helpText });
})();