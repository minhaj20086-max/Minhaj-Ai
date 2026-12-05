(function(){
if(window.MINHAJGeminiChat)return;
const KEY="minhaj_english_speaking_settings",API_KEY="minhajWorkerUrl";
const catalog=[
["research","Research Agent"],["planner","Planning Agent"],["coding","Coding Agent"],["testing","Testing Agent"],["security","Security Agent"],["design","Design Agent"],["writing","Writing Agent"],["analyst","Data Analyst Agent"],["voice","Voice Agent"],["translator","Translation Agent"],["automation","Automation Agent"],["manager","Project Manager Agent"],["reviewer","Reviewer Agent"],["docs","Documentation Agent"],["api","API Integration Agent"],["database","Database Agent"],["performance","Performance Agent"],["accessibility","Accessibility Agent"],["deployment","Deployment Agent"],["support","Support Agent"]
];
function offlineReply(prompt){
const p=String(prompt||""),lower=p.toLowerCase();
const match=(re)=>re.test(p);
if(lower.includes("selected_agents")&&lower.includes("task_summary")){
 const rules=[
 ["research",/research|খুঁজ|সার্চ|তথ্য|বিশ্লেষণ|compare|তুলনা/i],
 ["planner",/plan|পরিকল্পনা|কাজ|project|প্রজেক্ট|ব্যবস্থা/i],
 ["coding",/code|কোড|software|সফটওয়্যার|app|অ্যাপ|feature|ফিচার|bug|বাগ/i],
 ["testing",/test|পরীক্ষা|bug|বাগ|চেক|check|build|বিল্ড/i],
 ["security",/security|নিরাপত্তা|password|পাসওয়ার্ড|token|key|github|গিটহাব/i],
 ["design",/design|ডিজাইন|ui|ux|dashboard|ড্যাশবোর্ড|রং|layout/i],
 ["writing",/write|লিখ|document|ডকুমেন্ট|পোস্ট|email|ইমেইল|content/i],
 ["analyst",/data|ডেটা|হিসাব|গণনা|পরিসংখ্যান|chart|চার্ট/i],
 ["voice",/voice|ভয়েস|কণ্ঠ|audio|অডিও|music|গান|সুর/i],
 ["translator",/translate|অনুবাদ|বাংলিশ|ইংরেজি|english|language|ভাষা/i],
 ["automation",/automation|অটোমেশন|automatic|স্বয়ংক্রিয়|workflow|ওয়ার্কফ্লো/i],
 ["manager",/manage|ম্যানেজ|team|টিম|progress|অগ্রগতি|project|প্রজেক্ট/i],
 ["reviewer",/review|রিভিউ|যাচাই|check|পর্যালোচনা|quality|মান/i],
 ["docs",/readme|documentation|ডকুমেন্টেশন|নির্দেশিকা|guide|গাইড/i],
 ["api",/api|integration|ইন্টিগ্রেশন|service|সার্ভিস|endpoint/i],
 ["database",/database|ডেটাবেস|sql|storage|সংরক্ষণ|memory|মেমোরি/i],
 ["performance",/performance|গতি|দ্রুত|slow|ধীর|memory|ram|র‍্যাম|optimi/i],
 ["accessibility",/accessibility|সহজ|ব্যবহারযোগ্য|screen reader|contrast/i],
 ["deployment",/deploy|deployment|release|installer|install|ইনস্টল|publish/i],
 ["support",/help|সমস্যা|support|সহায়তা|troubleshoot|কীভাবে/i]
 ];
 const task=(p.match(/User task:\s*([\s\S]*)/i)||[])[1]||p;
 const selected=[{id:"planner",reason:"কাজটি ধাপে ভাগ করে সাজানো",subtask:"মূল কাজের পরিকল্পনা তৈরি করো",depends_on:[]}];
 for(const [id,re] of rules){if(id!=="planner"&&re.test(task)&&selected.length<6)selected.push({id,reason:"কাজের বিষয়ের সঙ্গে বিশেষজ্ঞ দায়িত্বের মিল",subtask:task.slice(0,500),depends_on:[]});}
 if(!selected.some(x=>x.id==="reviewer")&&selected.length>2)selected.push({id:"reviewer",reason:"চূড়ান্ত ফলাফল যাচাই",subtask:"সব রিপোর্টের সামঞ্জস্য ও অসম্পূর্ণতা যাচাই করো",depends_on:[]});
 return JSON.stringify({task_summary:task.slice(0,300),execution_mode:"hybrid",selected_agents:selected});
}
const task=(p.match(/মূল অনুরোধ:\s*([\s\S]*)/i)||[])[1]||p;
if(match(/You are MINHAJ AI|specialist agent|বিশেষজ্ঞ Agent|Agent-এর কাজ|Team Leader সব রিপোর্ট/i)){
 return "Offline Assistant রিপোর্ট: "+task.slice(0,700)+"\n\nসীমাবদ্ধতা: এই কম্পিউটারে কোনো AI মডেল বা অনলাইন AI সংযুক্ত নেই। তাই এটি নিয়মভিত্তিক সহায়ক রিপোর্ট; প্রকৃত কোড লেখা, ওয়েব গবেষণা, ফাইল পরীক্ষা বা বাহ্যিক কাজ সম্পন্ন হয়েছে বলে দাবি করছে না। পরবর্তী ধাপ: প্রয়োজনীয় কাজটি অনলাইন AI সংযোগ ফিরে এলে পুনরায় চালাও।";
}
if(match(/^(hi|hello|hey)\b/i)||match(/হ্যালো|সালাম|আসসালামু আলাইকুম/i))return "হ্যালো! MINHAJ AI Offline Assistant চালু আছে। ইন্টারনেট AI না থাকলেও আমি কিছু সাধারণ কমান্ড ও নির্দেশনায় সাহায্য করতে পারি।";
if(match(/ollama|ওললামা|backup|ব্যাকআপ/i))return "MINHAJ AI-এর No-Download Offline Assistant চালু আছে। এটি আলাদা Ollama বা মডেল ছাড়াই চলে, তবে এটি পূর্ণাঙ্গ ভাষা-মডেল নয়।";
if(match(/কী করতে পারো|কি করতে পারো|what can you do/i))return "আমি অফলাইনে সাধারণ সহায়তা, অ্যাপের ফিচার সম্পর্কে নির্দেশনা, সহজ পরিকল্পনা, অনুবাদের ছোট অনুরোধ এবং পরিচিত কমান্ডে সাহায্য করতে পারি। জটিল প্রশ্ন, নতুন তথ্য, ওয়েব সার্চ, কোড তৈরি বা গভীর বিশ্লেষণের জন্য অনলাইন AI প্রয়োজন।";
if(match(/সময়|তারিখ|today|date|time/i))return "বর্তমান সময় বা তারিখ জানতে কম্পিউটারের ঘড়ি দেখো। এই Offline Assistant নিজে থেকে নির্ভুল লাইভ সময় বা ওয়েব তথ্য যাচাই করে না।";
if(match(/ধন্যবাদ|thanks|thank you/i))return "স্বাগতম! MINHAJ AI Offline Assistant প্রস্তুত আছে।";
return "আমি এখন Offline Assistant মোডে আছি। তোমার অনুরোধটি বুঝেছি: “"+p.slice(0,350)+"”।\n\nএই মোডে পূর্ণাঙ্গ AI মডেল নেই, তাই অনুমান করে উত্তর দেব না। সাধারণ কমান্ড ও পরিচিত সহায়তা দিতে পারি; জটিল প্রশ্নের জন্য অনলাইন AI সংযোগ প্রয়োজন।";
}
const Chat={speakingMode:false,level:"Beginner",init(){try{const s=JSON.parse(localStorage.getItem(KEY)||"null");if(s){this.speakingMode=!!s.mode;this.level=s.level||"Beginner";}}catch(e){console.warn(e);}},save(){localStorage.setItem(KEY,JSON.stringify({mode:this.speakingMode,level:this.level}));},setSpeakingMode(v){this.speakingMode=!!v;this.save();return this.speakingMode;},setLevel(v){if(!["Beginner","Intermediate","Advanced"].includes(v))throw Error("Invalid level");this.level=v;this.save();return v;},getLanguage(){return localStorage.getItem("minhajLanguageMode")||"auto";},getWorkerUrl(){return String(localStorage.getItem(API_KEY)||"https://minhaj-ai.minhaj20086.workers.dev").trim().replace(/\/+$/,"");},async sendMessage(message,options={}){const text=String(message||"").trim();if(!text)throw Error("Message is empty");const mode=this.getLanguage();const langRule=mode==="en"?"Reply only in natural, clear English.":mode==="bn"?"Reply only in Bengali.":"Reply in the same language as the user's latest message.";const careRule="You are a warm, attentive female AI assistant. Use the user memory and recent conversation to understand their preferences, goals, ongoing tasks, and emotional context. When appropriate, gently ask how they are doing, follow up on something important they previously shared, and offer practical support. Do not repeatedly interrogate them, pressure them to share, make unsupported assumptions about their feelings, or claim to have human emotions or to think while the app is closed. Respect boundaries and never expose sensitive remembered details unnecessarily.";const msg=(this.speakingMode?"Act as an English speaking partner. Student level: "+this.level+". Correct errors gently and explain briefly. ":"")+langRule+"\n"+careRule+"\n\n"+text;const payload={message:msg,memory:options.memory||window.MINHAJ_MEMORY?.getContext()||{},history:options.history||[],systemPrompt:(window.MinHajConversation?.getSystemPrompt()||"You are MINHAJ AI.")+" "+langRule+" "+careRule};if(window.minhajDesktop?.chat){try{const r=await window.minhajDesktop.chat(payload);if(r?.ok)return r.reply;return offlineReply(text);}catch(_){return offlineReply(text);}}const base=this.getWorkerUrl();if(!base)return offlineReply(text);try{const r=await fetch(base+"/api/chat",{method:"POST",headers:{"Content-Type":"application/json",...(window.MINHAJ_CLOUD_MEMORY?.getToken?.()?{"Authorization":"Bearer "+window.MINHAJ_CLOUD_MEMORY.getToken()}: {})},body:JSON.stringify(payload)});const d=await r.json().catch(()=>({}));if(!r.ok||!d.ok)return offlineReply(text);return d.reply;}catch(_){return offlineReply(text);}}};Chat.init();window.MINHAJGeminiChat=Chat;window.MINHAJOfflineAssistant={reply:offlineReply,available:true,mode:"rule-based"};})();