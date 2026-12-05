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
    ["voice","Voice Agent","ভয়েস, অডিও ও Music Production handoff (Vocuno/Veena)",/voice|ভয়েস|কণ্ঠ|audio|অডিও|speech|কথা বল|music|গান|সুর|বিট|beat|instrumental|instrument|mix|master|রেকর্ডিং|কণ্ঠের গান/i],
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
  function fallbackChoose(task){
    const found=agents.filter(a=>a.match.test(task));
    const defaults=["planner",...found.map(a=>a.id),"reviewer"];
    return [...new Set(defaults)].map(id=>agents.find(a=>a.id===id)).filter(Boolean).slice(0,8)
      .map(a=>({id:a.id,name:a.name,reason:"কাজের বিষয় ও বিশেষজ্ঞ দায়িত্বের মিল",subtask:task,depends_on:[]}));
  }
  function extractJSON(value){
    const raw=String(value||"").trim().replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/,"");
    const first=raw.indexOf("{"),last=raw.lastIndexOf("}");
    if(first<0||last<=first)throw Error("AI planner JSON দেয়নি");
    return JSON.parse(raw.slice(first,last+1));
  }
  async function selectAgents(task){
    const catalog=agents.map(a=>({id:a.id,name:a.name,description:a.description}));
    const prompt="তুমি MINHAJ AI-এর প্রধান Team Leader এবং task router। ব্যবহারকারীর কাজ বুঝে নিচের ২০ জন specialist থেকে শুধু যাদের সত্যিই দরকার তাদের নির্বাচন করো। অপ্রয়োজনীয় Agent নিও না; সাধারণত ১-৬ জন, সর্বোচ্চ ৮ জন। স্বাধীন কাজ একসঙ্গে চালানোর জন্য depends_on ফাঁকা রাখো; কোনো কাজ অন্যটির ফলের ওপর নির্ভর করলে তার id depends_on-এ দাও। Planner দরকার হলে নাও, reviewer জটিল কাজ বা কোড/নিরাপত্তা/ডেলিভারির কাজে নাও। JSON ছাড়া কিছু লিখবে না। Schema: {\"task_summary\":\"...\",\"execution_mode\":\"parallel|sequential|hybrid\",\"selected_agents\":[{\"id\":\"valid id\",\"reason\":\"কেন নির্বাচন\",\"subtask\":\"এই Agent-এর নির্দিষ্ট দায়িত্ব\",\"depends_on\":[\"আগের নির্বাচিত id\"]}]}। Agent catalog: "+JSON.stringify(catalog)+"\nUser task: "+task;
    try{
      const answer=await window.MINHAJGeminiChat.sendMessage(prompt,{history:[]});
      const plan=extractJSON(answer);
      const valid=new Map(agents.map(a=>[a.id,a]));
      const raw=Array.isArray(plan.selected_agents)?plan.selected_agents:[];
      const chosen=[],seen=new Set();
      for(const item of raw){
        const a=valid.get(String(item.id||""));
        if(!a||seen.has(a.id)||chosen.length>=8)continue;
        seen.add(a.id);
        chosen.push({id:a.id,name:a.name,reason:String(item.reason||a.description).slice(0,300),subtask:String(item.subtask||task).slice(0,2000),depends_on:Array.isArray(item.depends_on)?item.depends_on.filter(id=>seen.has(id)&&id!==a.id):[]});
      }
      if(!chosen.length)throw Error("কোনো বৈধ Agent নির্বাচন হয়নি");
      // Keep dependencies limited to selected IDs and remove invalid/self references.
      const ids=new Set(chosen.map(a=>a.id));
      chosen.forEach(a=>a.depends_on=a.depends_on.filter(id=>ids.has(id)));
      return {task_summary:String(plan.task_summary||task),execution_mode:["parallel","sequential","hybrid"].includes(plan.execution_mode)?plan.execution_mode:"hybrid",selected_agents:chosen,selection_source:"ai"};
    }catch(error){
      return {task_summary:task,execution_mode:"hybrid",selected_agents:fallbackChoose(task),selection_source:"fallback",selection_note:"AI task planner ব্যবহার করা যায়নি; keyword fallback ব্যবহার হয়েছে।"};
    }
  }
  async function run(task,onProgress){
    const text=String(task||"").trim();if(!text)throw Error("কাজের নির্দেশনা লিখো।");
    if(!window.MINHAJGeminiChat?.sendMessage)throw Error("AI সার্ভিস সংযুক্ত নেই।");
    const settings=read(),reports=[];
    onProgress?.({phase:"planning",status:"working",message:"MINHAJ AI কাজ বুঝে Agent নির্বাচন করছে..."});
    const plan=await selectAgents(text),selected=plan.selected_agents;
    onProgress?.({phase:"assigned",status:"completed",taskSummary:plan.task_summary,agents:selected.map(({id,name,reason,subtask,depends_on})=>({id,name,reason,subtask,depends_on})),selectionSource:plan.selection_source});
    const byId=new Map(selected.map(a=>[a.id,a]));
    const done=new Set(),failed=new Set();
    const call=async(agent,index)=>{
      onProgress?.({phase:"execution",agent:agent.name,reason:agent.reason,subtask:agent.subtask,status:"working",index,total:selected.length});
      try{
        // Research and Support Agents use the allowlisted web-search bridge for real sourced lookup.
        let researchContext="";
        if(["research","support"].includes(agent.id) && window.minhajDesktop?.searchWeb && (agent.id==="research" || /problem|সমস্যা|error|ত্রুটি|help|সহায়তা|support|troubleshoot|কাজ করছে না|কীভাবে/i.test(text))){
          onProgress?.({phase:"tool",agent:agent.name,status:"working",message:agent.name+" ওয়েবে সহায়ক তথ্য ও উৎস খুঁজছে..."});
          const found=await window.minhajDesktop.searchWeb({query:agent.subtask||text});
          if(!found?.ok)throw new Error(found?.error||"ওয়েব সার্চ করা যায়নি।");
          researchContext="\\nবাস্তব ওয়েব সার্চ ফলাফল (উৎস লিংকসহ):\\n"+(found.results||[]).map((x,i)=>(i+1)+". "+x.title+"\\n"+x.link+"\\n"+x.description).join("\\n\\n");
        }
        // Data Analyst and Database Agents can inspect the user's local media-library inventory (metadata only).
        let localInventoryContext="";
        if(["analyst","database"].includes(agent.id) && window.minhajDesktop?.listUserMedia && /media|file|ফাইল|ছবি|photo|image|voice|ভয়েস|audio|অডিও|library|লাইব্রেরি|storage|সংরক্ষণ/i.test(text)){
          onProgress?.({phase:"tool",agent:agent.name,status:"working",message:agent.name+" স্থানীয় Media Library-এর ফাইল তালিকা পড়ছে..."});
          const inventory=await window.minhajDesktop.listUserMedia();
          if(!inventory?.ok)throw new Error(inventory?.error||"Media Library পড়া যায়নি।");
          localInventoryContext="\\nস্থানীয় Media Library-এর metadata (ফাইলের নাম/ধরন/সাইজ; ফাইলের বিষয়বস্তু নয়):\\n"+JSON.stringify(inventory.items||[]);
        }
        // Testing Agent can run the real Windows CI build when explicitly requested.
        if(agent.id==="testing" && /test|পরীক্ষা|check|চেক|build|বিল্ড/i.test(text) && window.minhajDesktop?.githubRunBuild){
          onProgress?.({phase:"tool",agent:agent.name,status:"working",message:"Testing Agent GitHub Actions-এ প্রকৃত Windows build ও checks চালাচ্ছে..."});
          const build=await window.minhajDesktop.githubRunBuild({ref:"feature/20-agent-team-orchestrator"});
          if(!build?.ok)throw new Error(build?.error||"GitHub build চালু হয়নি।");
          const report={id:agent.id,name:agent.name,status:"completed",report:build.message+" Branch: "+build.ref+"\\nBuild শেষ হলে GitHub Actions-এর ফলাফল যাচাই করতে হবে; dispatch সফল হওয়া মানেই test pass নয়।"};
          reports.push(report);done.add(agent.id);onProgress?.({phase:"execution",agent:agent.name,status:"completed",index,total:selected.length});return report;
        }
        // Deployment Agent can request a Windows installer build; this does not publish a release.
        if(agent.id==="deployment" && /build|installer|বিল্ড|ইনস্টলার|install|ইনস্টল/i.test(text) && window.minhajDesktop?.githubRunBuild){
          onProgress?.({phase:"tool",agent:agent.name,status:"working",message:"Deployment Agent GitHub Actions-এ Windows Installer build চালুর অনুরোধ করছে..."});
          const build=await window.minhajDesktop.githubRunBuild({ref:"feature/20-agent-team-orchestrator"});
          if(!build?.ok)throw new Error(build?.error||"Windows build চালু হয়নি।");
          const report={id:agent.id,name:agent.name,status:"completed",report:build.message+" Branch: "+build.ref+"\\nএটি build চালু করেছে; installer প্রকাশ বা download link তৈরি হয়েছে—এমন নয়।"};
          reports.push(report);done.add(agent.id);onProgress?.({phase:"execution",agent:agent.name,status:"completed",index,total:selected.length});return report;
        }
        // Specialized implementation agents create approval-gated feature proposals.
        // Feature Builder never executes generated code automatically.
        const proposalRules={
          coding:/code|কোড|software|সফটওয়্যার|app|অ্যাপ|feature|ফিচার|bug|বাগ|modify|পরিবর্তন|build/i,
          design:/design|ডিজাইন|ui|ux|dashboard|ড্যাশবোর্ড|layout|রং|color/i,
          security:/security|নিরাপত্তা|hardening|সুরক্ষা|vulnerability|দুর্বলতা/i,
          docs:/readme|documentation|ডকুমেন্টেশন|নির্দেশিকা|guide|গাইড|manual/i,
          api:/api|integration|ইন্টিগ্রেশন|endpoint|সার্ভিস সংযোগ/i,
          accessibility:/accessibility|অ্যাক্সেসিবিলিটি|screen reader|contrast|সহজ ব্যবহার/i,
          performance:/performance|গতি|দ্রুত|slow|ধীর|optim|রিসোর্স/i,
          automation:/automation|অটোমেশন|স্বয়ংক্রিয়|workflow|ওয়ার্কফ্লো/i
        };
        if(proposalRules[agent.id] && proposalRules[agent.id].test(text) && window.minhajDesktop?.createFeature){
          onProgress?.({phase:"tool",agent:agent.name,status:"working",message:agent.name+" একটি বাস্তব পরিবর্তনের খসড়া তৈরি করছে; সংরক্ষণের আগে তোমার অনুমতি চাইবে।"});
          const proposal=await window.minhajDesktop.createFeature({description:agent.name+"-এর কাজ: "+agent.subtask+"\\nমূল অনুরোধ: "+text});
          if(proposal?.ok){
            const details=proposal.pullRequest?"GitHub Pull Request: "+proposal.pullRequest:proposal.file?"স্থানীয় খসড়া: "+proposal.file:proposal.cancelled?"ব্যবহারকারী সংরক্ষণ বাতিল করেছেন।":"খসড়া তৈরি হয়েছে।";
            const report={id:agent.id,name:agent.name,status:proposal.cancelled?"cancelled":"completed",report:agent.name+" Feature Builder ফলাফল: "+details+"\\nসারাংশ: "+String(proposal.summary||"")};
            reports.push(report);if(proposal.cancelled)failed.add(agent.id);else done.add(agent.id);
            onProgress?.({phase:"execution",agent:agent.name,status:report.status,index,total:selected.length});
            return report;
          }
          if(proposal?.error)throw new Error(proposal.error);
        }
        const musicGuidance=agent.id==="voice"&&/music|গান|সুর|বিট|beat|instrumental|instrument|mix|master|রেকর্ডিং|কণ্ঠের গান/i.test(text)?"\nMUSIC PRODUCTION WORKFLOW: Prepare a producer brief for the user vocal recording, genre, mood, tempo, instruments, arrangement, vocal preservation, mixing and mastering. Vocuno (https://vocuno.com) and Veena (https://daw.veena.studio) are external services. MINHAJ AI currently provides a handoff only; do not claim to upload audio, authenticate, generate, mix or export. Ask the user to open the chosen studio and upload the recording themselves.":"";
        const prompt="তুমি MINHAJ AI-এর "+agent.name+"। তোমার দায়িত্ব: "+agent.description+"."+musicGuidance+"\nTeam Leader-এর নির্ধারিত উপ-কাজ: "+agent.subtask+"\nমূল ব্যবহারকারী নির্দেশনা: "+text+researchContext+localInventoryContext+"\nশুধু তোমার দায়িত্বের কাজ করো। যা বাস্তবে করতে পারোনি তা সম্পন্ন বলবে না। কোড/ফাইল/সিস্টেমে সরাসরি পরিবর্তনের tool না থাকলে সেটি স্পষ্ট বলবে এবং প্রয়োজনে প্রস্তুত কোড/ধাপ দেবে। সংক্ষিপ্ত রিপোর্ট দাও: কাজ, ফলাফল, বাস্তবায়িত কাজ বনাম পরামর্শ, ঝুঁকি/সীমাবদ্ধতা, পরবর্তী পদক্ষেপ।";
        const result=await window.MINHAJGeminiChat.sendMessage(prompt,{history:[]});
        const report={id:agent.id,name:agent.name,status:"completed",report:String(result||"")};reports.push(report);done.add(agent.id);
        onProgress?.({phase:"execution",agent:agent.name,status:"completed",index,total:selected.length});return report;
      }catch(error){
        const report={id:agent.id,name:agent.name,status:"failed",report:error.message};reports.push(report);failed.add(agent.id);
        onProgress?.({phase:"execution",agent:agent.name,status:"failed",index,total:selected.length});return report;
      }
    };
    // Dependency-aware scheduler: ready agents run together; blocked agents wait for prerequisites.
    const requestedMode=settings.mode==="parallel"?"parallel":settings.mode==="sequential"?"sequential":plan.execution_mode;
    let sequence=0,guard=0;
    while(done.size+failed.size<selected.length&&guard++<selected.length+1){
      // A prerequisite failure must block dependants; never treat failure as successful completion.
      const blockedByFailure=selected.filter(a=>!done.has(a.id)&&!failed.has(a.id)&&a.depends_on.some(id=>failed.has(id)));
      blockedByFailure.forEach(a=>{
        const failedDeps=a.depends_on.filter(id=>failed.has(id));
        reports.push({id:a.id,name:a.name,status:"failed",report:"প্রয়োজনীয় Agent ব্যর্থ হওয়ায় এই কাজ চালানো হয়নি। ব্যর্থ dependency: "+failedDeps.join(", ")});
        failed.add(a.id);
        onProgress?.({phase:"execution",agent:a.name,status:"failed",index:++sequence,total:selected.length});
      });
      const ready=selected.filter(a=>!done.has(a.id)&&!failed.has(a.id)&&a.depends_on.every(id=>done.has(id)));
      if(!ready.length){
        const blocked=selected.filter(a=>!done.has(a.id)&&!failed.has(a.id));
        blocked.forEach(a=>{reports.push({id:a.id,name:a.name,status:"failed",report:"Dependency cycle বা অসম্পূর্ণ dependency-এর কারণে কাজ চালানো যায়নি।"});failed.add(a.id);});
        break;
      }
      const runnable=requestedMode==="sequential"?ready.slice(0,1):ready.slice(0,settings.parallelLimit);
      if(requestedMode==="hybrid"){
        const leads=runnable.filter(a=>["planner","research"].includes(a.id));
        const batch=leads.length?leads:runnable;
        await Promise.all(batch.map(a=>call(a,++sequence)));
      }else if(requestedMode==="parallel"){
        await Promise.all(runnable.map(a=>call(a,++sequence)));
      }else{
        await call(runnable[0],++sequence);
      }
    }
    onProgress?.({phase:"review",status:"working",message:"Team Leader সব রিপোর্ট একত্র করছে..."});
    const summaryPrompt="তুমি MINHAJ AI Team Leader। মূল কাজ ও specialist রিপোর্ট একত্র করো। বাস্তবে করা কাজ এবং কেবল পরামর্শ আলাদা করো। কোনো repository/file change, install বা deployment হয়েছে বলে দাবি করবে না যদি রিপোর্টে তার প্রমাণ না থাকে। কোন Agent কী করেছে, কী বাকি, ঝুঁকি ও পরবর্তী পদক্ষেপ বাংলায় বলো।\nমূল কাজ: "+text+"\nপরিকল্পনা: "+plan.task_summary+"\nরিপোর্ট:\n"+reports.map(r=>"["+r.name+" · "+r.status+"]\n"+r.report).join("\n\n");
    const summary=await window.MINHAJGeminiChat.sendMessage(summaryPrompt,{history:[]});
    return{summary,reports,mode:requestedMode,plan};
  }
  window.MINHAJAgentTeam={agents,getSettings:read,saveSettings:save,run};
})();
