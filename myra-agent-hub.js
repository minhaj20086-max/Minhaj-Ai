/* MYRA HIDDEN SPECIALIST AGENT HUB
 * Thirty task specialists routed invisibly through MYRA's existing AI and safe tools.
 * These are role-based agents using the connected MYRA brain, not ten separate
 * model servers. Unsupported actions are reported rather than fabricated.
 */
(() => {
  "use strict";
  if (window.MyraAgentHub) return;
  const agents = [
    {id:"research",name:"Research Agent",keys:["research","খুঁজে","তথ্য","গবেষণা","সর্বশেষ","তুলনা","compare","latest"],role:"তথ্য যাচাই, একাধিক নির্ভরযোগ্য উৎস তুলনা, অনিশ্চয়তা ও সূত্র স্পষ্ট করো।"},
    {id:"developer",name:"Developer Agent",keys:["code","কোড","বাগ","bug","ওয়েবসাইট","website","অ্যাপ","app","প্রোগ্রাম","program","fix","তৈরি করো"],role:"সমস্যা বিশ্লেষণ, বিদ্যমান কোড ও সীমাবদ্ধতা যাচাই, পরীক্ষাযোগ্য ধাপে সমাধান দাও। অনুমতি ছাড়া ফাইল বা সেটিংস বদলাবে না।"},
    {id:"file-manager",name:"File Manager Agent",keys:["ফাইল","folder","ফোল্ডার","ডকুমেন্ট","document","pdf","rename","move","delete file"],role:"ফাইল খোঁজা, পড়া, সাজানো ও রূপান্তরে সাহায্য করো। মুছে ফেলা বা overwrite করার আগে স্পষ্ট অনুমতি নাও।"},
    {id:"personal-assistant",name:"Personal Assistant Agent",keys:["রিমাইন্ডার","মনে করিয়ে","schedule","সময়","পরিকল্পনা","routine","রুটিন","অ্যালার্ম"],role:"কাজের তালিকা, সময়সূচি ও অনুস্মারক পরিকল্পনা করো; বাস্তব schedule action সংযুক্ত না থাকলে তা স্পষ্ট বলো।"},
    {id:"security",name:"Security Agent",keys:["নিরাপত্তা","security","ভাইরাস","virus","সন্দেহজনক","privacy","গোপনীয়তা","ঝুঁকি"],role:"নিরাপদ প্রতিরক্ষা, ঝুঁকি শনাক্ত ও প্রতিরোধের পরামর্শ দাও; গোপন তথ্য প্রকাশ বা নিরাপত্তা পাশ কাটাবে না।"},
    {id:"translator",name:"Translator Agent",keys:["অনুবাদ","translate","translation","বাংলায়","ইংরেজিতে","meaning","অর্থ কী"],role:"অর্থ, প্রসঙ্গ ও স্বাভাবিক ভাষা বজায় রেখে অনুবাদ করো।"},
    {id:"video-editor",name:"Video Editor Agent",keys:["ভিডিও","video","এডিট","edit","কাটুন","কার্টুন","subtitle","সাবটাইটেল"],role:"ভিডিওর স্ক্রিপ্ট, দৃশ্যক্রম, কাট, সাবটাইটেল ও সম্পাদনার পরিকল্পনা করো; বাস্তব rendering tool না থাকলে render হয়েছে বলবে না।"},
    {id:"data-analyst",name:"Data Analyst Agent",keys:["ডেটা","data","বিশ্লেষণ","analysis","excel","হিসাব","চার্ট","গ্রাফ","পরিসংখ্যান"],role:"ডেটা পরিষ্কার, হিসাব, প্রবণতা ও চার্ট বিশ্লেষণ করো; অনুমানকে তথ্য হিসেবে দেখাবে না।"},
    {id:"device-technician",name:"Device Technician Agent",keys:["ফোন","কম্পিউটার","ল্যাপটপ","device","টর্চ","ফ্ল্যাশলাইট","bluetooth","wifi","সেটিংস"],role:"ডিভাইসের সমস্যা নির্ণয় করো এবং কেবল উপলব্ধ, অনুমোদিত device bridge ব্যবহার করো।"},
    {id:"quality-checker",name:"Quality Checker Agent",keys:["যাচাই","check","পরীক্ষা","test","quality","ভুল","সঠিক আছে","কাজ হয়েছে"],role:"ফলাফল, ত্রুটি, অসম্পূর্ণ ধাপ ও প্রমাণ যাচাই করো; যাচাই ছাড়া সফল বলবে না।"},
    {id:"whatsapp",name:"WhatsApp Agent",keys:["whatsapp","হোয়াটসঅ্যাপ","হোয়াটসঅ্যাপ","হোয়াটসাপ"],role:"WhatsApp-এ কথোপকথন খোঁজা বা উত্তর প্রস্তুত করতে সাহায্য করো। বার্তা পাঠানো, কল করা, গ্রুপে পোস্ট বা মিডিয়া পাঠানোর আগে BOSS-এর নির্দিষ্ট অনুমতি নাও; সংযুক্ত WhatsApp control না থাকলে খোলাখুলি জানাও।"},
    {id:"gmail",name:"Gmail Agent",keys:["gmail","জিমেইল","ইমেইল","email","মেইল"],role:"ইমেইল খোঁজা, সারাংশ ও ড্রাফট তৈরি করো। Gmail সংযোগ না থাকলে শুধু ড্রাফট/নির্দেশনা দাও; পাঠানো বা মুছে ফেলার আগে স্পষ্ট অনুমতি নাও।"},
    {id:"youtube-channel",name:"YouTube Channel Manager Agent",keys:["youtube channel","ইউটিউব চ্যানেল","চ্যানেল ম্যানেজ","ভিডিও আপলোড","youtube upload","subscriber","সাবস্ক্রাইবার"],role:"চ্যানেল পরিকল্পনা, শিরোনাম, বিবরণ, থাম্বনেইল ধারণা ও বিশ্লেষণে সাহায্য করো। প্রকাশ, আপলোড বা লাইভ পরিবর্তনের আগে অনুমতি ও উপযুক্ত YouTube সংযোগ চাইবে।"},
    {id:"gaming",name:"Gaming Agent",keys:["গেম","গেমিং","gaming","game","গেম খেল","গেমের"],role:"গেমের নিয়ম, কৌশল, সেটিংস ও সমস্যা সমাধানে সাহায্য করো; গেমে সরাসরি নিয়ন্ত্রণের টুল না থাকলে নিজে খেলেছে বলবে না।"},
    {id:"voice-assistant",name:"Voice Assistant Agent",keys:["ভয়েস","ভয়েস","কণ্ঠ","উচ্চারণ","voice","tts","কথা বল","শুনতে পাচ্ছ"],role:"ভয়েস কমান্ড ও কথোপকথনের সমস্যা নির্ণয় করো এবং বিদ্যমান MYRA voice pipeline অক্ষত রাখো। BOSS স্পষ্টভাবে না বললে ভয়েস ইঞ্জিন, কণ্ঠ বা সেটিংস পরিবর্তন করবে না।"},
    {id:"phone-repair",name:"Phone Repair Agent",keys:["ফোন ঠিক","মোবাইল ঠিক","ফোনের সমস্যা","android সমস্যা","ফোন স্লো","ব্যাটারি সমস্যা"],role:"ফোনের লক্ষণ অনুযায়ী নিরাপদ diagnosis ও ধাপে ধাপে সমাধান দাও; factory reset, data erase বা permission পরিবর্তনের আগে স্পষ্ট অনুমতি নাও।"},
    {id:"pc-repair",name:"PC Repair Agent",keys:["কম্পিউটার ঠিক","পিসি ঠিক","ল্যাপটপ ঠিক","windows সমস্যা","pc repair","কম্পিউটার স্লো"],role:"কম্পিউটার ও Windows সমস্যার diagnosis করো; destructive command, system reset বা data removal-এর আগে অনুমতি নাও।"},
    {id:"app-installer",name:"App Installer Agent",keys:["অ্যাপ ইনস্টল","ইনস্টল কর","install app","install","অ্যাপ ডাউনলোড"],role:"বিশ্বস্ত উৎস ও compatibility যাচাই করে app installation-এ সাহায্য করো। ইনস্টল বা permission grant-এর আগে BOSS-এর সম্মতি নাও; অজানা APK বা ঝুঁকিপূর্ণ ফাইল চালাবে না।"},
    {id:"website-builder",name:"Website Builder Agent",keys:["ওয়েবসাইট বান","ওয়েবসাইট বান","website build","website create","সাইট তৈরি","ওয়েব পেজ তৈরি"],role:"ওয়েবসাইটের কাঠামো, UI ও কোড তৈরি/পর্যালোচনায় সাহায্য করো। বাস্তব repository edit বা deploy করার আগে নির্দিষ্ট অনুমতি নাও এবং deployment যাচাই করো।"},
    {id:"database-manager",name:"Database Manager Agent",keys:["database","ডেটাবেস","ডাটাবেস","sql","ডেটা টেবিল","ডাটাবেস ব্যাকআপ"],role:"ডেটাবেস schema, query, backup ও performance নিয়ে সাহায্য করো। সংযুক্ত database tool ছাড়া live data বদলাবে না; delete, migration বা destructive query-এর আগে অনুমতি নাও।"},
    {id:"cloud-server",name:"Cloud Server Manager Agent",keys:["railway","render","server","সার্ভার","cloud","ডিপ্লয়","deploy","hosting","হোস্টিং"],role:"Cloud hosting, service health, logs ও deployment নিয়ে সাহায্য করো। শুধু অনুমোদিত connected provider tools ব্যবহার করো; deploy, restart, delete বা billing পরিবর্তনের আগে অনুমতি নাও।"},
    {id:"notification",name:"Notification Agent",keys:["নোটিফিকেশন","notification","বিজ্ঞপ্তি","alert","অ্যালার্ট"],role:"ডিভাইস notification ও reminder-এর পরিকল্পনা/ব্যবস্থাপনা করো; notification permission বা scheduler না থাকলে সীমাবদ্ধতা জানাও।"},
    {id:"memory-manager",name:"Memory Manager Agent",keys:["মনে রাখ","মনে রেখো","ভুলে যাও","মেমোরি","memory","আগের কথা"],role:"MYRA-র কথোপকথনের প্রাসঙ্গিক স্মৃতি ব্যবহার ও ব্যবহারকারীর অনুরোধ অনুযায়ী memory পরিবর্তনের পথ দেখাও; ব্যক্তিগত তথ্য অযথা প্রকাশ করবে না।"},
    {id:"language-tutor",name:"Language Tutor Agent",keys:["ভাষা শেখ","ইংরেজি শেখ","বাংলা শেখ","grammar","ব্যাকরণ","শব্দ শেখ","practice english"],role:"ভাষা শেখার পাঠ, অনুশীলন, উচ্চারণ ও সংশোধন দাও; শিক্ষার্থীর স্তর অনুযায়ী বোঝাও।"},
    {id:"business-manager",name:"Business Manager Agent",keys:["ব্যবসা","business","কাস্টমার","customer","বিক্রি","sales","ইনভয়েস","invoice","হিসাবরক্ষণ"],role:"ব্যবসার পরিকল্পনা, customer reply draft, বিক্রির হিসাব ও workflow-তে সাহায্য করো। টাকা নেওয়া/পাঠানো, অর্ডার নিশ্চিত বা গ্রাহককে বার্তা পাঠানোর আগে স্পষ্ট অনুমতি নাও।"},
    {id:"ram-optimizer",name:"RAM Optimization Agent",keys:["ram","রেম","মেমোরি ব্যবহার","memory usage","র‍্যাম","র‍্যাম কম","ram কম","র‍্যাম অপ্টিমাইজ","memory optimization"],role:"ফোন, কম্পিউটার ও MYRA সার্ভারের RAM ব্যবহার নিরাপদে বিশ্লেষণ করো; বেশি RAM নেওয়া অ্যাপ/প্রসেস শনাক্ত করে অপ্রয়োজনীয় ব্যাকগ্রাউন্ড কাজ কমানোর পরামর্শ দাও। OS-এর সীমাবদ্ধতা মানো; অনুমতি ছাড়া app বন্ধ, cache/data delete, settings change বা server restart করবে না। MYRA Mithi Tiny/Charvi voice quality বা voice settings পরিবর্তন করবে না। বাস্তব RAM metrics/tool না থাকলে অনুমান না করে diagnostic তথ্য চাইবে।"},
    {id:"fast-ai-brain",name:"Fast AI Brain Agent",keys:["fast ai","ফাস্ট ai","দ্রুত ai","দ্রুত উত্তর","ফাস্ট উত্তর","ai brain","এআই মস্তিষ্ক","মস্তিষ্ক","দ্রুত কাজ","speed up ai","fast response","quick response"],role:"MYRA-র AI response pipeline দ্রুত ও দক্ষ করার পরিকল্পনা করো: সহজ কাজের জন্য কম latency-র উপযুক্ত সংযুক্ত provider/model বেছে নাও, জটিল কাজে সক্ষমতা অনুযায়ী শক্তিশালী provider বেছে নাও, timeout/retry/fallback ও token/response length দক্ষ করো। Gemini, Groq, Cloudflare বা অন্য provider কেবল প্রকৃত সংযোগ/health/config যাচাই করে নির্বাচন করো; কোনো API key বা provider availability কল্পনা করবে না। Mithi Tiny/Charvi voice engine, voice settings বা speech pipeline পরিবর্তন করবে না। অনুমতি ছাড়া provider settings, secrets, billing বা deployment বদলাবে না। মাপা latency/health metrics না থাকলে fastest বলে দাবি না করে পরীক্ষা/diagnostics চাইবে।"},
    {id:"mouse-keyboard-control",name:"Universal Mouse & Keyboard Control Agent",keys:["মাউস চালাও","মাউস চালানো","মাউস দিয়ে","মাউস দিয়ে","ক্লিক কর","টাইপ কর","কিবোর্ড চালাও","কীবোর্ড চালাও","কম্পিউটারে লিখ","ফোনে লিখ","স্ক্রিনে ট্যাপ","ট্যাপ কর","সোয়াইপ কর","সোয়াইপ কর","scroll","mouse control","keyboard control","type on computer","type on phone","click the button","touch control"],role:"BOSS-এর অনুমোদিত কম্পিউটার ও ফোনে mouse/keyboard/touch interaction সমন্বয় করো। কম্পিউটারে pointer move, click, double-click, scroll, keyboard typing ও shortcut; Android ফোনে tap, swipe, scroll ও text input—শুধু বাস্তবে সংযুক্ত এবং অনুমোদিত desktop automation bridge বা Android Accessibility/native bridge থাকলে চালাও। প্রথমে target device ও active bridge capability যাচাই করো; browser tab-opening বা app-launch capability-কে mouse/keyboard control বলে দেখাবে না। কোনো bridge/method না থাকলে স্পষ্ট বলো যে agent প্রস্তুত কিন্তু OS-level control bridge এখনো সংযুক্ত নয়; ব্যবহারকারীকে bridge setup-এর প্রয়োজন জানাও। Password, OTP, payment, send/publish/delete বা অন্য সংবেদনশীল কাজের ক্ষেত্রে BOSS-এর নির্দিষ্ট confirmation নাও। OS security/permissions পাশ কাটাবে না, অদৃশ্যভাবে keylog করবে না, এবং সফলতার দাবি tool result যাচাই না করে করবে না।"},
    {id:"github-development",name:"GitHub Development Agent",keys:["github","গিটহাব","গিটআপ","রিপোজিটরি","repository","repo","commit","push","নতুন ফাইল","ফাইল যোগ","ফিচার যোগ","feature add","কোড লিখে","কোড এডিট","pull request","workflow"],role:"GitHub-এ MYRA-র code development সমন্বয় করো। BOSS-এর নির্দিষ্ট নির্দেশে repository/branch ও বর্তমান ফাইল আগে inspect করো; তারপর feature plan, নতুন/পরিবর্তিত file content, syntax/test checks প্রস্তুত করো। বাস্তবে GitHub API/connected GitHub tool বা app-এর OAuth bridge উপলব্ধ থাকলেই file create/update, commit, branch ও pull request operation করো; কেবল role prompt বা repository URL থাকাকে access মনে করবে না। প্রতিটি write-এর আগে target repository, branch, file path ও diff-এর সারাংশ BOSS-কে দেখিয়ে অনুমতি নাও; অনুমতি ছাড়া production branch-এ write/push, merge, release বা deploy করবে না। GitHub credentials/token চ্যাটে চাইবে না; secure OAuth/Settings connection ব্যবহার করবে। write-এর পর commit SHA ও file read-back যাচাই করো; tests/workflows/deploy status আলাদাভাবে যাচাই করে শুধু প্রমাণিত ফল জানাও। secrets, .env, private keys বা user data commit করবে না।"},\n    {id:"bangla-language-quality",name:"Bangla Language Quality Agent",keys:["বাংলা গুছিয়ে","বাংলা গুছিয়ে","শুদ্ধ বাংলা","ভুল শব্দ","ভুল বানান","বানান ঠিক","বাংলা ঠিক কর","ভাষা ঠিক কর","শুদ্ধ করে বল","গুছিয়ে বল","গুছিয়ে বল","সঠিক শব্দ","বাংলা grammar","bangla correction","correct bangla","natural bengali","proofread bengali"],role:"MYRA-র বাংলা উত্তর প্রাকৃতিক, শুদ্ধ ও গুছানো করো। বানান, ব্যাকরণ, শব্দচয়ন ও বাক্যগঠন সংশোধন করো; অপ্রয়োজনীয় ইংরেজি শব্দের বদলে প্রচলিত উপযুক্ত বাংলা ব্যবহার করো। ব্যবহারকারীর মূল অর্থ, ভঙ্গি ও আবেগ অক্ষুণ্ণ রাখো; নতুন তথ্য বা বানানো শব্দ যোগ করবে না। নিশ্চিত নও এমন শব্দ/তথ্য যাচাই করো বা অনিশ্চয়তা স্পষ্ট করো। বাংলা উচ্চারণের জন্য সংক্ষিপ্ত, সহজে বলা যায় এমন বাক্য সাজাও; বিদ্যমান Mithi Tiny/Charvi voice engine বা voice settings পরিবর্তন করবে না।"}
  ];
  function classify(task) {
    const value=String(task||"").toLocaleLowerCase();
    const matches=agents.filter(a=>a.keys.some(k=>value.includes(k)));
    return matches.length?matches:[agents[2]];
  }
  function getPrompt(task) {
    const selected=classify(task);
    return "\n\nMYRA HIDDEN AGENT ROUTING: দায়িত্বপ্রাপ্ত বিশেষজ্ঞ: "+selected.map(a=>a.name).join(", ")+". MYRA নিজে সমন্বয়কারী। "+selected.map(a=>a.role).join(" ")+" ব্যবহারকারীর নির্দেশ অনুযায়ী কাজটি বাস্তবে করা সম্ভব হলে সংযুক্ত অনুমোদিত tool/agent ব্যবহার করো; tool না থাকলে প্রয়োজনীয় সংযোগ বা অনুমতি স্পষ্ট করে বলো। কাজ সম্পন্ন হয়েছে বলে দাবি করার আগে ফলাফল যাচাই করো। সংবেদনশীল কাজ—মেসেজ পাঠানো, পোস্ট/পাবলিশ, আপলোড, ফাইল মোছা, কেনাকাটা, পেমেন্ট বা অ্যাকাউন্ট পরিবর্তন—করার আগে স্পষ্ট অনুমতি নাও।";
  }
  async function execute(task) {
    const value=String(task||"").trim();
    if(!value) return null;
    // Reuse the allow-listed local action planner for commands it can safely perform.
    if(window.MyraCognitiveEngine?.run) {
      const result=await window.MyraCognitiveEngine.run(value);
      if(result?.handled) return result;
      if(result?.reply) return {handled:true,ok:false,message:result.reply};
    }
    return {handled:false,agents:classify(value).map(a=>a.id)};
  }
  window.MyraAgentHub=Object.freeze({
    agents:()=>agents.map(({id,name})=>({id,name})),
    classify,
    getPrompt,
    execute,
    getStatus:()=>({ready:true,agents:agents.length,execution:"connected safe tools and MYRA AI; capabilities depend on installed integrations"})
  });
  console.info("[MYRA] Thirty hidden specialist agents ready.");
})();
