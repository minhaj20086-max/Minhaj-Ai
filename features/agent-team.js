/* MINHAJ AI · 20 specialist agent team
 * Agents are role-specialized workers orchestrated through the configured Gemini/Groq service.
 * They are not 20 separately hosted models or 20 independent paid accounts.
 */
(function(){
  if(window.MINHAJAgentTeam)return;
  const KEY="minhajAgentTeamSettingsV1";
  const agents=[
    ["research","Research Agent","তথ্য অনুসন্ধান ও উৎস যাচাই",/research|খুঁজ|সার্চ|তথ্য|বিষয়|বিশ্লেষণ|compare|তুলনা/i],
    ["planner","Planning Agent","কাজ ভাঙা, অগ্রাধিকার ও পরিকল্পনা",/plan|পরিকল্পনা|কাজ|project|প্রজেক্ট|ব্যবস্থা/i],
    ["coding","Coding Agent","কোড লেখা ও সফটওয়্যার পরিবর্তন",/code|কোড|software|সফটওয়্যার|app|অ্যাপ|feature|ফিচার|bug|বাগ/i],
    ["testing","Testing Agent","পরীক্ষা ও ত্রুটি শনাক্ত",/test|পরীক্ষা|bug|বাগ|চেক|check|build|বিল্ড/i],
    ["security","Security Agent","নিরাপত্তা ও ঝুঁকি পর্যালোচনা",/security|নিরাপত্তা|password|পাসওয়ার্ড|token|key|github|গিটহাব/i],
    ["design","Design Agent","UI/UX ও ভিজ্যুয়াল ডিজাইন",/design|ডিজাইন|ui|ux|dashboard|ড্যাশবোর্ড|রং|layout/i],
    ["writing","Writing Agent","লেখা, ডকুমেন্ট ও কনটেন্ট",/write|লিখ|document|ডকুমেন্ট|পোস্ট|email|ইমেইল|content/i],
    ["analyst","Data Analyst Agent","ডেটা বিশ্লেষণ ও অন্তর্দৃষ্টি",/data|ডেটা|হিসাব|গণনা|পরিসংখ্যান|chart|চার্ট/i],
    ["voice","Voice Agent","ভয়েস ও অডিও অভিজ্ঞতা",/voice|ভয়েস|কণ্ঠ|audio|অডিও|speech|কথা বল/i],
    ["translator","Translation Agent","অনুবাদ ও ভাষা",/translate|অনুবাদ|বাংলিশ|ইংরেজি|english|language|ভাষা/i],
    ["automation","Automation Agent","পুনরাবৃত্ত কাজ স্বয়ংক্রিয় করা",/automation|অটোমেশন|automatic|স্বয়ংক্রিয়|workflow|ওয়ার্কফ্লো/i],
    ["manager","Project Manager Agent","অগ্রগতি ও সমন্বয়",/manage|ম্যানেজ|team|টিম|progress|অগ্রগতি|project|প্রজেক্ট/i],
    ["reviewer","Reviewer Agent","ফলাফল যাচাই ও সমালোচনা",/review|রিভিউ|যাচাই|check|পর্যালোচনা|quality|মান/i],
    ["docs","Documentation Agent","README ও ব্যবহার নির্দেশিকা",/readme|documentation|ডকুমেন্টেশন|নির্দেশিকা|guide|গাইড/i],
    ["api","API Integration Agent","API ও সার্ভিস সংযোগ",/api|integration|ইন্টিগ্রেশন|service|সার্ভিস|endpoint/i],
    ["database","Database Agent","ডেটাবেস ও তথ্য সংরক্ষণ",/database|ডেটাবেস|sql|storage|সংরক্ষণ|memory|মেমোরি/i],
    ["performance","Performance Agent","গতি ও রিসোর্স অপ্টিমাইজ",/performance|গতি|দ্রুত|slow|ধীর|memory|ram|র‍্যাম|optimi/i],
    ["accessibility","Accessibility Agent","সহজ ব্যবহার ও অ্যাক্সেসিবিলিটি",/accessibility|সহজ|ব্যবহারযোগ্য|screen reader|contrast/i],
    ["deployment","Deployment Agent","Build, deployment ও release প্রস্তুতি",/deploy|deployment|release|installer|install|ইনস্টল|publish/i],
    ["support","Support Agent","ব্যবহারকারীর সহায়তা ও সমস্যা সমাধান",/help|সমস্যা|support|সহায়তা|troubleshoot|কীভাবে/i]
  ].map(([id,name,description,match])=>({id,name,description,match}));
  function read(){try{return {...{count:20,mode:"both",parallelLimit:5},...JSON.parse(localStorage.getItem(KEY)||"{}")};}catch(_){return{count:20,mode:"both",parallelLimit:5};}}
  function save(patch){const next={...read(),...patch,count:20};if(!["parallel","sequential","both"].includes(next.mode))next.mode="both";next.parallelLimit=Math.max(2,Math.min(8,Number(next.parallelLimit)||5));localStorage.setItem(KEY,JSON.stringify(next));return next;}
  function choose(task){const found=agents.filter(a=>a.match.test(task));const defaults=["planner","research","reviewer"];const selected=[...defaults.map(id=>agents.find(a=>a.id===id)),...found].filter(Boolean);const unique=[...new Map(selected.map(a=>[a.id,a])).values()];return unique.slice(0,8);}
  async function run(task,onProgress){
    const text=String(task||"").trim();if(!text)throw Error("কাজের নির্দেশনা লিখো।");
    if(!window.MINHAJGeminiChat?.sendMessage)throw Error("AI সার্ভিস সংযুক্ত নেই।");
    const settings=read(),selected=choose(text),reports=[];
    const call=async(agent,index)=>{onProgress?.({agent:agent.name,status:"working",index,total:selected.length});try{const prompt="তুমি MINHAJ AI-এর "+agent.name+"। তোমার দায়িত্ব: "+agent.description+". নিচের কাজটি শুধু তোমার বিশেষজ্ঞ দৃষ্টিকোণ থেকে সম্পন্ন/বিশ্লেষণ করো। অপ্রাসঙ্গিক কাজ দাবি করবে না। যা বাস্তবে করতে পারোনি তা সম্পন্ন হয়েছে বলবে না। সংক্ষিপ্ত রিপোর্ট দাও: কাজ, ফলাফল, ঝুঁকি/সীমাবদ্ধতা, পরবর্তী পদক্ষেপ।\n\nমূল নির্দেশনা: "+text;const result=await window.MINHAJGeminiChat.sendMessage(prompt,{history:[]});const report={id:agent.id,name:agent.name,status:"completed",report:result};reports.push(report);onProgress?.({agent:agent.name,status:"completed",index,total:selected.length});return report;}catch(error){const report={id:agent.id,name:agent.name,status:"failed",report:error.message};reports.push(report);onProgress?.({agent:agent.name,status:"failed",index,total:selected.length});return report;}};
    if(settings.mode==="sequential"){for(let i=0;i<selected.length;i++)await call(selected[i],i+1);}
    else if(settings.mode==="parallel"){for(let i=0;i<selected.length;i+=settings.parallelLimit)await Promise.all(selected.slice(i,i+settings.parallelLimit).map((a,j)=>call(a,i+j+1)));}
    else {const lead=selected.filter(a=>["planner","research"].includes(a.id));for(let i=0;i<lead.length;i++)await call(lead[i],i+1);const rest=selected.filter(a=>!["planner","research"].includes(a.id));for(let i=0;i<rest.length;i+=settings.parallelLimit)await Promise.all(rest.slice(i,i+settings.parallelLimit).map((a,j)=>call(a,lead.length+i+j+1)));const reviewer=agents.find(a=>a.id==="reviewer");if(!reports.some(r=>r.id==="reviewer"))await call(reviewer,selected.length+1);}
    const summaryPrompt="তুমি MINHAJ AI Team Leader। ব্যবহারকারীর মূল কাজ ও নিচের specialist রিপোর্টগুলো একত্র করো। কোন কাজ বাস্তবে করা হয়েছে আর কোনটি শুধু পরামর্শ/পরিকল্পনা—স্পষ্ট আলাদা করো। ব্যর্থতা, ঝুঁকি ও পরবর্তী পদক্ষেপ জানাও। কোনো GitHub পরিবর্তন, ইনস্টল বা deployment হয়েছে বলে দাবি করবে না যদি রিপোর্টে তার প্রমাণ না থাকে। বাংলায় পরিষ্কার চূড়ান্ত রিপোর্ট দাও।\nমূল কাজ: "+text+"\nরিপোর্ট:\n"+reports.map(r=>"["+r.name+" · "+r.status+"]\n"+r.report).join("\n\n");
    const summary=await window.MINHAJGeminiChat.sendMessage(summaryPrompt,{history:[]});
    return{summary,reports,mode:settings.mode};
  }
  window.MINHAJAgentTeam={agents,getSettings:read,saveSettings:save,run};
})();
