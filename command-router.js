/* MINHAJ AI — 20 core + 100 additional local/browser command actions */
(() => {
"use strict";
const $=id=>document.getElementById(id);
const extras=[["show help","সাহায্য দেখাও","help"],["show clock","ঘড়ি দেখাও","clock"],["copy time","সময় কপি করো","copy-time"],["copy date","তারিখ কপি করো","copy-date"],["refresh page","পেজ রিফ্রেশ","reload"],["go back","পেছনে যাও","back"],["go forward","সামনে যাও","forward"],["fullscreen on","ফুলস্ক্রিন চালু","fullscreen"],["fullscreen off","ফুলস্ক্রিন বন্ধ","exit-fullscreen"],["scroll top","উপরে যাও","top"],["scroll bottom","নিচে যাও","bottom"],["open google","গুগল খোলো","google"],["open youtube","ইউটিউব খোলো","youtube-web"],["open gmail","জিমেইল খোলো","gmail"],["open github","গিটহাব খোলো","github"],["open chatgpt","চ্যাটজিপিটি খোলো","chatgpt"],["open calendar","ক্যালেন্ডার খোলো","calendar"],["open wikipedia","উইকিপিডিয়া খোলো","wikipedia"],["open maps","ম্যাপ খোলো","maps"],["open translate","অনুবাদ খোলো","translate"],["internet status","ইন্টারনেট অবস্থা","network"],["show battery","ব্যাটারি দেখাও","battery"],["show app version","অ্যাপ ভার্সন দেখাও","version"],["show current language","ভাষা দেখাও","language"],["show current page","বর্তমান পেজ দেখাও","page"],["show screen size","স্ক্রিন সাইজ দেখাও","screen"],["show browser","ব্রাউজার দেখাও","browser"],["show platform","প্ল্যাটফর্ম দেখাও","platform"],["show memory usage","মেমোরি অবস্থা","storage"],["show notification permission","নোটিফিকেশন অনুমতি","permission"],["enable dark mode","ডার্ক মোড চালু","dark"],["enable light mode","লাইট মোড চালু","light"],["increase text size","লেখা বড় করো","font-up"],["decrease text size","লেখা ছোট করো","font-down"],["reset text size","লেখা স্বাভাবিক করো","font-reset"],["hide command panel","কমান্ড প্যানেল লুকাও","panel-hide"],["show command panel","কমান্ড প্যানেল দেখাও","panel-show"],["hide reply","উত্তর লুকাও","reply-hide"],["show reply","উত্তর দেখাও","reply-show"],["toggle compact mode","কমপ্যাক্ট মোড","compact"],["save note","নোট সেভ করো","note-save"],["show notes","নোট দেখাও","note-show"],["clear notes","নোট মুছো","note-clear"],["copy last reply","শেষ উত্তর কপি","copy-reply"],["copy last command","শেষ কমান্ড কপি","copy-command"],["export chat","চ্যাট এক্সপোর্ট","export-chat"],["clear chat history","চ্যাট হিস্ট্রি মুছো","clear-chat"],["show chat count","চ্যাট সংখ্যা","chat-count"],["save session","সেশন সেভ","save-session"],["restore session","সেশন রিস্টোর","restore-session"],["open file picker","ফাইল খোলার উইন্ডো","file-picker"],["open image picker","ছবি নির্বাচন","image-picker"],["open audio picker","অডিও নির্বাচন","audio-picker"],["start recording","রেকর্ডিং শুরু","record-start"],["stop recording","রেকর্ডিং বন্ধ","record-stop"],["play last voice","শেষ ভয়েস চালাও","voice-play"],["stop audio","অডিও বন্ধ","audio-stop"],["volume up","ভলিউম বাড়াও","volume-up"],["volume down","ভলিউম কমাও","volume-down"],["mute audio","সাউন্ড মিউট","mute"],["open team meeting","টিম মিটিং","meeting-open"],["invite all team","সবাইকে ডাকো","team-all"],["invite youtube team","ইউটিউব টিম ডাকো","team-youtube"],["invite cartoon team","কার্টুন টিম ডাকো","team-cartoon"],["dismiss all team","সবাইকে বিদায়","team-dismiss"],["show team status","টিম স্ট্যাটাস","team-status"],["open room files","রুম ফাইল","room-files"],["save room note","রুম নোট সেভ","room-note"],["open myra memory","মায়রার মেমোরি","myra-memory"],["show myra status","মায়রা স্ট্যাটাস","myra-status"],["search web","ওয়েবে খোঁজ","web-search"],["search youtube","ইউটিউবে খোঁজ","youtube-search"],["search wikipedia","উইকিপিডিয়ায় খোঁজ","wiki-search"],["search github","গিটহাবে খোঁজ","github-search"],["search google images","ছবি খোঁজ","image-search"],["open calculator","ক্যালকুলেটর খোলো","calculator"],["open notepad","নোটপ্যাড খোলো","notepad"],["open downloads","ডাউনলোডস খোলো","downloads"],["open documents","ডকুমেন্টস খোলো","documents"],["open settings page","সেটিংস পেজ","settings-open"],["ask myra","মায়রাকে জিজ্ঞেস করো","ask-myra"],["ask minhaj","মিনহাজকে জিজ্ঞেস করো","ask-minhaj"],["repeat last answer","শেষ উত্তর আবার বলো","repeat"],["speak slower","ধীরে কথা বলো","slow"],["speak faster","দ্রুত কথা বলো","fast"],["set voice female","মেয়েলি ভয়েস","female"],["set voice male","পুরুষ ভয়েস","male"],["toggle voice output","ভয়েস আউটপুট টগল","voice-toggle"],["enable microphone","মাইক্রোফোন চালু","mic-on"],["disable microphone","মাইক্রোফোন বন্ধ","mic-off"],["take screenshot","স্ক্রিনশট","screenshot"],["print page","পেজ প্রিন্ট","print"],["open help center","হেল্প সেন্টার","help-center"],["show privacy info","প্রাইভেসি তথ্য","privacy"],["clear temporary data","অস্থায়ী ডাটা মুছো","clear-temp"],["check updates","আপডেট চেক","updates"],["restart assistant","অ্যাসিস্ট্যান্ট রিস্টার্ট","assistant-restart"],["lock dashboard","ড্যাশবোর্ড লক","lock"],["unlock dashboard","ড্যাশবোর্ড আনলক","unlock"],["shutdown assistant","অ্যাসিস্ট্যান্ট বন্ধ","shutdown"]];
const base=[
["^(help|সাহায্য|কমান্ড তালিকা|কি কি করতে পারো)$","help"],["^(time|সময়|সময় বলো|কয়টা বাজে)$","time"],["^(date|তারিখ|আজ কত তারিখ)$","date"],
["^(open settings|সেটিংস খোলো|সেটিংস ওপেন)$","settings-open"],["^(close settings|সেটিংস বন্ধ)$","settings-close"],
["^(open myra|মায়রা খোলো|মাইরা খোলো)$","myra-open"],["^(close myra|মায়রা বন্ধ|মাইরা বন্ধ)$","myra-close"],
["^(open youtube team|ইউটিউব টিম খোলো)$","youtube"],["^(open cartoon team|কার্টুন টিম খোলো)$","cartoon"],["^(open private room|প্রাইভেট রুম খোলো)$","private-room"],
["^(open meeting|meeting room খোলো|মিটিং রুম খোলো)$","meeting"],["^(close meeting|মিটিং বন্ধ)$","meeting-close"],
["^(start voice|ভয়েস চালু|শোনা শুরু করো)$","voice-start"],["^(stop voice|ভয়েস বন্ধ|শোনা বন্ধ করো)$","voice-stop"],
["^(stop speaking|চুপ করো|কথা বন্ধ করো|থামো)$","interrupt"],["^(clear command log|কমান্ড হিস্ট্রি পরিষ্কার)$","log-clear"],
["^(show system status|সিস্টেম স্ট্যাটাস|স্ট্যাটাস দেখাও)$","status"],["^(open dashboard|ড্যাশবোর্ড খোলো|হোমে যাও)$","home"],
["^(language english|ইংরেজি চালু|ইংরেজিতে কথা বলো)$","english"],["^(language bangla|বাংলা চালু|বাংলায় কথা বলো)$","bangla"]
];
const all=[...base,...extras.map(([en,bn,act])=>["^(?:"+en.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"|"+bn+")$",act])];
const helpText="মোট ১২০টি কমান্ড। অতিরিক্ত ১০০টি কমান্ডের তালিকা: "+extras.map(x=>x[0]+" / "+x[1]).join("; ");
const result=(message,ok=true)=>({handled:true,message,ok});
function handle(raw){
 const t=String(raw||"").trim().toLowerCase().replace(/[.!?।]+$/g,"");
 const found=all.find(([pattern])=>new RegExp(pattern,"i").test(t));
 const click=id=>{const e=$(id);if(!e)return false;e.click();return true;};
 if (["build windows","create windows installer","উইন্ডোজ বিল্ড তৈরি","উইন্ডোজ বিল্ড তৈরি করো","অ্যাপ বিল্ড করো","নতুন setup তৈরি করো","নিজের setup তৈরি করো","নিজের সেটআপ তৈরি করো","নিজের setup নিজে তৈরি করো","নিজের সেটআপ নিজে তৈরি করো"].includes(t)) {
   const activity=$("commandActivity"), status=$("mainStatus");
   const log=(message,ok=true)=>{if(activity){const row=document.createElement("div");row.className=ok?"command-log complete":"command-log error";row.textContent="MINHAJ: "+message;activity.prepend(row);}};
   if(!window.MyraDesktop?.buildWindows) return result("এই সুবিধার জন্য MINHAJ AI-এর নতুন Windows Setup ইনস্টল করতে হবে।",false);
   if(status) status.textContent="LOCAL WINDOWS BUILD STARTING";
   window.MyraDesktop.onBuildProgress?.(message=>{log(message);if(status)status.textContent=message.toUpperCase();});
   window.MyraDesktop.buildWindows()
    .then(data=>{if(data?.cancelled){log(data.message,false);if(status)status.textContent="BUILD CANCELLED";return;}log(data.message,!!data.ok);if(status)status.textContent=data.ok?"WINDOWS SETUP CREATED":"WINDOWS BUILD FAILED";})
    .catch(error=>{log("Build ব্যর্থ: "+error.message,false);if(status)status.textContent="WINDOWS BUILD FAILED";});
   return result("নিজের কম্পিউটারে Windows Setup Build শুরু করার অনুরোধ করেছি। অনুমতি চাইলে Build শুরু করো চাপুন।");
 }
 if(!found)return null;
 const a=found[1];
 const open=url=>window.open(url,"_blank","noopener");
 const copy=value=>{navigator.clipboard?.writeText(String(value)).catch(()=>{});};
 const history=()=>{try{return JSON.parse(localStorage.getItem("minhaj-chat-memory")||"[]")}catch(_){return []}};
 switch(a){
 case "help":return result(helpText);
 case "time":return result("এখন সময়: "+new Intl.DateTimeFormat("bn-BD",{hour:"numeric",minute:"2-digit",second:"2-digit"}).format(new Date()));
 case "date":case "copy-date":{const v=new Intl.DateTimeFormat("bn-BD",{dateStyle:"full"}).format(new Date());if(a==="copy-date")copy(v);return result(v);}
 case "copy-time":{const v=new Date().toLocaleTimeString();copy(v);return result("সময় কপি করেছি।");}
 case "settings-open":case "settings-close":case "myra-open":case "myra-close":case "youtube":case "cartoon":case "private-room":case "meeting":case "meeting-close":{
 const ids={"settings-open":"settingsBtn","settings-close":"closeSettings","myra-open":"myraPageBtn","myra-close":"myraPageClose","youtube":"youtubeStudioBtn","cartoon":"cartoonTeamBtn","private-room":"bossPrivateRoomBtn"};
 if(a==="meeting"){if($("meetingDialog")?.showModal){$("meetingDialog").showModal();return result("Meeting Room খুলেছি।")}return result("Meeting Room পাওয়া যায়নি।",false)}
 if(a==="meeting-close"){$("meetingDialog")?.close();return result("Meeting Room বন্ধ করেছি।")}
 return result(click(ids[a])?"কাজটি সম্পন্ন হয়েছে।":"প্রয়োজনীয় বাটন পাওয়া যায়নি।",!!$(ids[a]));
 }
 case "voice-start":window.MinhajAIMain?.startListening?.();return result("Voice listening চালুর অনুরোধ পাঠিয়েছি।");
 case "voice-stop":window.MinhajAIMain?.stopListening?.();return result("Voice listening বন্ধ করেছি।");
 case "interrupt":window.MinhajAIMain?.stopListening?.();window.MinhajElevenLabs?.stop?.();window.speechSynthesis?.cancel();return result("চলমান ভয়েস থামিয়েছি।");
 case "log-clear":$("commandActivity")?.replaceChildren();return result("Command log পরিষ্কার করেছি।");
 case "status":return result("Dashboard চালু; AI/voice backend ও ইন্টারনেটের অবস্থা আলাদা করে যাচাই করতে হবে।");
 case "home":["myraPage","youtubeStudioPage","cartoonTeamPage","bossPrivateRoomPage"].forEach(id=>$(id)?.setAttribute("hidden",""));return result("মূল Dashboard-এ ফিরেছি।");
 case "english":case "bangla":localStorage.setItem("minhaj-ai-language",a==="english"?"en":"bn");return result(a==="english"?"English mode সেট হয়েছে।":"বাংলা mode সেট হয়েছে।");
 case "clock":return result("উপরে Header-এ live clock রয়েছে।");
 case "reload":location.reload();return result("পেজ রিফ্রেশ হচ্ছে।");
 case "back":window.history.back();return result("পেছনের পেজে যাচ্ছি।");
 case "forward":window.history.forward();return result("পরের পেজে যাচ্ছি।");
 case "fullscreen":document.documentElement.requestFullscreen?.();return result("Fullscreen অনুরোধ পাঠানো হয়েছে।");
 case "exit-fullscreen":document.exitFullscreen?.();return result("Fullscreen বন্ধের অনুরোধ পাঠানো হয়েছে।");
 case "top":window.scrollTo({top:0,behavior:"smooth"});return result("পেজের উপরে গেছি।");
 case "bottom":window.scrollTo({top:document.body.scrollHeight,behavior:"smooth"});return result("পেজের নিচে গেছি।");
 case "google":open("https://www.google.com");return result("Google খুলেছি।");
 case "youtube-web":open("https://www.youtube.com");return result("YouTube খুলেছি।");
 case "gmail":open("https://mail.google.com");return result("Gmail খুলেছি।");
 case "github":open("https://github.com");return result("GitHub খুলেছি।");
 case "chatgpt":open("https://chatgpt.com");return result("ChatGPT খুলেছি।");
 case "calendar":open("https://calendar.google.com");return result("Calendar খুলেছি।");
 case "wikipedia":open("https://www.wikipedia.org");return result("Wikipedia খুলেছি।");
 case "maps":open("https://maps.google.com");return result("Maps খুলেছি।");
 case "translate":open("https://translate.google.com");return result("Translate খুলেছি।");
 case "network":return result(navigator.onLine?"ইন্টারনেট সংযুক্ত।":"ইন্টারনেট অফলাইন।");
 case "battery":return result(navigator.getBattery?"Battery API পাওয়া যায়; Settings-এ ব্যাটারি দেখুন।":"এই ডিভাইসে Battery API নেই।");
 case "version":return result("MINHAJ AI version: 1.0.0");
 case "language":return result("বর্তমান ভাষা: "+(localStorage.getItem("minhaj-ai-language")||"bn"));
 case "page":return result("বর্তমান পেজ: "+location.href);
 case "screen":return result("Screen: "+screen.width+" × "+screen.height);
 case "browser":return result(navigator.userAgent);
 case "platform":return result("Platform: "+navigator.platform);
 case "storage":return result("Local storage ব্যবহার সীমা ব্রাউজার-নির্ধারিত; chat items: "+history().length);
 case "permission":return result("Notification permission: "+(window.Notification?.permission||"unsupported"));
 case "dark":case "light":document.documentElement.dataset.theme=a;localStorage.setItem("minhaj-theme",a);return result(a==="dark"?"Dark theme preference সেট করেছি।":"Light theme preference সেট করেছি।");
 case "font-up":case "font-down":case "font-reset":{let n=Number(localStorage.getItem("minhaj-font-size")||100);n=a==="font-up"?Math.min(150,n+10):a==="font-down"?Math.max(80,n-10):100;document.documentElement.style.fontSize=n+"%";localStorage.setItem("minhaj-font-size",n);return result("Text size "+n+"%");}
 case "panel-hide":$("minhajCommandForm")?.closest(".command-panel")?.setAttribute("hidden","");return result("Command panel লুকানো হয়েছে।");
 case "panel-show":$("minhajCommandForm")?.closest(".command-panel")?.removeAttribute("hidden");return result("Command panel দেখানো হয়েছে।");
 case "reply-hide":$("reply")?.closest(".intelligence")?.setAttribute("hidden","");return result("Reply panel লুকানো হয়েছে।");
 case "reply-show":$("reply")?.closest(".intelligence")?.removeAttribute("hidden");return result("Reply panel দেখানো হয়েছে।");
 case "compact":document.body.classList.toggle("compact-mode");return result("Compact mode toggle হয়েছে।");
 case "note-save":{const v=prompt("নোট লিখুন:");if(v){const n=JSON.parse(localStorage.getItem("minhaj-notes")||"[]");n.push({text:v,at:new Date().toISOString()});localStorage.setItem("minhaj-notes",JSON.stringify(n.slice(-500)));return result("নোট সেভ হয়েছে।")}return result("নোট বাতিল হয়েছে।");}
 case "note-show":{const n=JSON.parse(localStorage.getItem("minhaj-notes")||"[]");alert(n.map((x,i)=>(i+1)+". "+x.text).join("\n")||"কোনো নোট নেই");return result("নোট দেখানো হয়েছে।");}
 case "note-clear":localStorage.removeItem("minhaj-notes");return result("নোট মুছে দিয়েছি।");
 case "copy-reply":copy($("reply")?.textContent||"");return result("শেষ উত্তর কপি করার অনুরোধ পাঠিয়েছি।");
 case "copy-command":copy(localStorage.getItem("minhaj-last-command")||"");return result("শেষ সংরক্ষিত কমান্ড কপি করেছি।");
 case "export-chat":{const blob=new Blob([JSON.stringify(history(),null,2)],{type:"application/json"});const u=URL.createObjectURL(blob);const link=document.createElement("a");link.href=u;link.download="minhaj-chat-history.json";link.click();URL.revokeObjectURL(u);return result("Chat history export শুরু হয়েছে।");}
 case "clear-chat":if(confirm("সব chat history মুছবেন?")){localStorage.removeItem("minhaj-chat-memory");return result("Chat history মুছে দিয়েছি।")}return result("বাতিল হয়েছে।");
 case "chat-count":return result("সংরক্ষিত chat item: "+history().length);
 case "save-session":sessionStorage.setItem("minhaj-session-snapshot",JSON.stringify({language:localStorage.getItem("minhaj-ai-language")||"bn",notes:localStorage.getItem("minhaj-notes")||"[]"}));return result("এই session-এর snapshot সেভ হয়েছে।");
 case "restore-session":{const x=JSON.parse(sessionStorage.getItem("minhaj-session-snapshot")||"null");if(!x)return result("কোনো session snapshot নেই।",false);localStorage.setItem("minhaj-ai-language",x.language);localStorage.setItem("minhaj-notes",x.notes);return result("Session snapshot restore হয়েছে।");}
 case "file-picker":case "image-picker":case "audio-picker":{const type=a==="image-picker"?"chatImageInput":a==="audio-picker"?"chatAudioInput":"chatImageInput";return result(click(type)?"File picker খুলেছি।":"File picker এই view-তে নেই।",!!$(type));}
 case "record-start":return result(click("recordVoiceButton")?"Recording control চালু করেছি।":"Recording button পাওয়া যায়নি।",!!$("recordVoiceButton"));
 case "record-stop":return result(click("recordVoiceButton")?"Recording control-এ click করেছি।":"Recording button পাওয়া যায়নি।",!!$("recordVoiceButton"));
 case "voice-play":return result("শেষ voice replay-এর জন্য আলাদা playback history নেই।",false);
 case "audio-stop":window.speechSynthesis?.cancel();window.MinhajElevenLabs?.stop?.();return result("Audio বন্ধ করেছি।");
 case "volume-up":case "volume-down":case "mute":return result("System volume browser থেকে নিয়ন্ত্রণ করা যায় না।",false);
 case "meeting-open":return handle("open meeting");
 case "team-all":case "team-youtube":case "team-cartoon":case "team-dismiss":return result(click("bossPrivateRoomBtn")?"Private Room খুলেছি; সেখানে roster action ব্যবহার করুন।":"Private Room পাওয়া যায়নি।",!!$("bossPrivateRoomBtn"));
 case "team-status":return result("Team attendance status Room 03-এর মধ্যে দেখা যাবে.");
 case "room-files":return result(click("bossPrivateRoomBtn")?"Room 03 খুলেছি।":"Room 03 পাওয়া যায়নি।",!!$("bossPrivateRoomBtn"));
 case "room-note":return result(click("bossPrivateRoomBtn")?"Room 03 খুলেছি; সেখানে নোট সেভ করুন।":"Room 03 পাওয়া যায়নি।",!!$("bossPrivateRoomBtn"));
 case "myra-memory":return result("MYRA memory এই ডিভাইসের local storage-এ ব্যবস্থাপিত হয়।");
 case "myra-status":return result($("myraPageStatus")?.textContent||"MYRA status element পাওয়া যায়নি।",!!$("myraPageStatus"));
 case "web-search":case "youtube-search":case "wiki-search":case "github-search":case "image-search":{const q=prompt("কী খুঁজবেন?");if(!q)return result("Search বাতিল হয়েছে।");const baseURL={"web-search":"https://www.google.com/search?q=","youtube-search":"https://www.youtube.com/results?search_query=","wiki-search":"https://en.wikipedia.org/w/index.php?search=","github-search":"https://github.com/search?q=","image-search":"https://www.google.com/search?tbm=isch&q="}[a];open(baseURL+encodeURIComponent(q));return result("Search খুলেছি: "+q);}
 case "calculator":open("https://www.google.com/search?q=calculator");return result("Calculator খুলেছি।");
 case "notepad":{const v=prompt("নোট লিখুন:");if(v){localStorage.setItem("minhaj-notepad",v);return result("Notepad text সেভ হয়েছে।")}return result("বাতিল হয়েছে।");}
 case "downloads":case "documents":return result("এই Browser-এর Downloads/Documents folder সরাসরি খোলার অনুমতি নেই।",false);
 case "ask-myra":case "ask-minhaj":return result("আপনার প্রশ্নটি লিখুন; Command Box-এর AI উত্তর দেবে।");
 case "repeat":{const v=$("reply")?.textContent||"";if(v)window.MinhajAIMain?.speak?.(v);return result(v?"শেষ উত্তর আবার বলছি।":"শেষ উত্তর নেই।",!!v);}
 case "slow":case "fast":localStorage.setItem("minhaj-voice-rate",a==="slow"?"0.8":"1.1");return result("Voice speed preference সেভ হয়েছে; বর্তমান TTS engine-এ প্রয়োগ নাও হতে পারে।");
 case "female":localStorage.setItem("minhaj-voice-character","myra");return result("MYRA voice preference সেভ হয়েছে।");
 case "male":localStorage.setItem("minhaj-voice-character","minhaj");return result("MINHAJ voice preference সেভ হয়েছে।");
 case "voice-toggle":return result(click("voiceCommandBtn")?"Voice button চালু/বন্ধ করেছি।":"Voice button পাওয়া যায়নি।",!!$("voiceCommandBtn"));
 case "mic-on":case "mic-off":if(a==="mic-on")window.MinhajAIMain?.startListening?.();else window.MinhajAIMain?.stopListening?.();return result(a==="mic-on"?"Microphone listening request পাঠানো হয়েছে।":"Microphone listening বন্ধ।");
 case "screenshot":return result("Browser security-এর কারণে নীরবে screenshot নেওয়া যায় না।",false);
 case "print":window.print();return result("Print dialog খুলেছি।");
 case "help-center":open("https://help.openai.com");return result("Help Center খুলেছি।");
 case "privacy":return result("Chat memory এই browser-এর local storage-এ থাকে; browser data মুছলে হারাতে পারে।");
 case "clear-temp":if(confirm("MINHAJ AI-এর local temporary preferences মুছবেন?")){["minhaj-theme","minhaj-font-size","minhaj-last-command"].forEach(k=>localStorage.removeItem(k));return result("নির্বাচিত temporary preferences মুছে দিয়েছি।")}return result("বাতিল হয়েছে।");
 case "updates":open("https://github.com/minhaj20086-max/Minhaj-Ai/actions");return result("GitHub Actions build page খুলেছি।");
 case "assistant-restart":window.MinhajAIMain?.stopListening?.();return result("Voice session reset করেছি; পেজ reload না করে assistant restart করা যায় না।");
 case "lock":return result("Dashboard lock feature এখনো সংযুক্ত নয়।",false);
 case "unlock":return result("Dashboard lock feature সংযুক্ত নেই।",false);
 case "shutdown":window.MinhajAIMain?.stopListening?.();window.speechSynthesis?.cancel();return result("Voice session বন্ধ করেছি; app বন্ধ করার অনুমতি browser দেয় না।");
 default:return null;
 }
}
window.MinhajCommandRouter=Object.freeze({handle,helpText,commandCount:120});
})();