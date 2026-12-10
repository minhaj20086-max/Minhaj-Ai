/* MINHAJ AI — explicit feature activation registry.
   Feature scripts stay dormant until BOSS explicitly activates one.
   Voice/speech files are intentionally excluded and left unchanged.
*/
(() => {
  "use strict";
  if (window.MinhajFeatureLoader) return;

  const definitions = [
    {id:"team",name:"AI Team",file:"ai-team.js",aliases:["টিম","এআই টিম","ai team"]},
    {id:"feature-lab",name:"Self Improvement Lab",file:"autonomous-feature-lab.js",aliases:["সেলফ ইমপ্রুভমেন্ট","নিজেকে উন্নত","feature lab"]},
    {id:"private-room",name:"Boss Private Room",file:"boss-private-room.js",aliases:["প্রাইভেট রুম","ব্যক্তিগত রুম"]},
    {id:"cartoon-team",name:"Cartoon Team",file:"cartoon-team.js",aliases:["কার্টুন টিম","ভূতের গল্প টিম"]},
    {id:"feature-commands",name:"Feature Command Panel",file:"feature-command-panel.js",aliases:["ফিচার কমান্ড প্যানেল"]},
    {id:"feature-upgrade",name:"Feature Upgrade Planner",file:"feature-upgrade.js",aliases:["ফিচার আপগ্রেড","আপগ্রেড প্ল্যানার"]},
    {id:"meeting",name:"Meeting Room",file:"meeting-room.js",deps:["team"],aliases:["মিটিং রুম","টিম মিটিং"]},
    {id:"music",name:"Music Assistant",file:"music-assistant.js",aliases:["মিউজিক অ্যাসিস্ট্যান্ট","গান সহকারী"]},
    {id:"security",name:"Security Center",file:"myra-ai-security-center.js",aliases:["সিকিউরিটি","নিরাপত্তা কেন্দ্র"]},
    {id:"team-dashboard",name:"AI Team Dashboard",file:"myra-ai-team-dashboard.js",deps:["task-orchestrator"],aliases:["টিম ড্যাশবোর্ড"]},
    {id:"brain-games",name:"Brain Games",file:"myra-brain-games.js",aliases:["ব্রেইন গেম","ধাঁধা","মস্তিষ্কের খেলা"]},
    {id:"wellness",name:"Daily Wellness",file:"myra-daily-wellness.js",aliases:["ওয়েলনেস","মুড জার্নাল","দৈনিক মন"]},
    {id:"funny",name:"Funny Character",file:"myra-funny-character.js",aliases:["মজার চরিত্র","হাসির মোড"]},
    {id:"horror",name:"Horror Story Character",file:"myra-horror-story-character.js",aliases:["ভূতের গল্প","হরর স্টোরি"]},
    {id:"multi-agent",name:"Multi Agent",file:"myra-multi-agent.js",aliases:["মাল্টি এজেন্ট"]},
    {id:"music-producer",name:"Music Producer",file:"myra-music-producer.js",deps:["music"],aliases:["মিউজিক প্রডিউসার","গান তৈরি"]},
    {id:"myra-page",name:"MYRA Page",file:"myra-page.js",aliases:["মায়রা পেজ","myra page"]},
    {id:"productivity",name:"Productivity Kit",file:"myra-productivity.js",aliases:["প্রোডাক্টিভিটি","নোট রিমাইন্ডার"]},
    {id:"system-health",name:"System Health",file:"myra-system-health.js",aliases:["সিস্টেম হেলথ","ডায়াগনস্টিক"]},
    {id:"task-automation",name:"Task Automation",file:"myra-task-automation.js",aliases:["টাস্ক অটোমেশন"]},
    {id:"pc-control",name:"PC Control",file:"pc-control.js",aliases:["পিসি কন্ট্রোল","কম্পিউটার কন্ট্রোল"]},
    {id:"social",name:"Social Media Manager",file:"social-media-manager.js",aliases:["সোশ্যাল মিডিয়া","ফেসবুক ম্যানেজার"]},
    {id:"ultron",name:"ULTRON Dashboard",file:"ultron-dashboard.js",aliases:["আলট্রন","ultron"]},
    {id:"workflow",name:"Workflow Builder",file:"workflow-builder.js",aliases:["ওয়ার্কফ্লো","workflow"]},
    {id:"youtube-studio",name:"YouTube Studio",file:"youtube-studio.js",deps:["team"],aliases:["ইউটিউব স্টুডিও","youtube studio"]}
  ];

  const states = new Map(definitions.map(item => [item.id, "dormant"]));
  const loaded = new Map();

  function find(value) {
    const q = String(value || "").trim().toLocaleLowerCase();
    return definitions.find(item => item.id === q || item.name.toLocaleLowerCase() === q ||
      item.aliases.some(alias => alias.toLocaleLowerCase() === q || q.includes(alias.toLocaleLowerCase())));
  }

  function loadScript(item) {
    if (loaded.has(item.id)) return loaded.get(item.id);
    const promise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = item.file;
      script.async = false;
      script.onload = () => { states.set(item.id, "ready"); resolve(item); };
      script.onerror = () => { states.set(item.id, "failed"); reject(new Error(item.name + " ফাইল লোড হয়নি")); };
      document.head.appendChild(script);
    });
    loaded.set(item.id, promise);
    return promise;
  }

  async function activate(value) {
    const item = find(value);
    if (!item) return {ok:false,message:"এই নামে কোনো ফিচার তালিকাভুক্ত নেই। 'ফিচার তালিকা' লিখে দেখুন।"};
    if (states.get(item.id) === "ready") return {ok:true,message:item.name+" আগে থেকেই প্রস্তুত।"};
    states.set(item.id, "loading");
    try {
      for (const dep of item.deps || []) {
        const dependency = definitions.find(x => x.id === dep);
        if (!dependency) throw new Error("প্রয়োজনীয় dependency পাওয়া যায়নি: "+dep);
        const result = await activate(dependency.id);
        if (!result.ok) throw new Error(result.message);
      }
      await loadScript(item);
      window.dispatchEvent(new CustomEvent("minhaj-feature-activated",{detail:{id:item.id,name:item.name}}));
      return {ok:true,message:item.name+" প্রস্তুত ও সক্রিয় হয়েছে।"};
    } catch (error) {
      states.set(item.id, "failed");
      loaded.delete(item.id);
      return {ok:false,message:item.name+" চালু হয়নি: "+(error.message || "অজানা সমস্যা")};
    }
  }

  function list() {
    return definitions.map(item => ({id:item.id,name:item.name,file:item.file,status:states.get(item.id)}));
  }
  function status() {
    const all=list();
    return {total:all.length,ready:all.filter(x=>x.status==="ready").length,dormant:all.filter(x=>x.status==="dormant").length,failed:all.filter(x=>x.status==="failed").length,features:all};
  }

  window.MinhajFeatureLoader = Object.freeze({activate,list,status});
  console.info("MINHAJ feature registry ready; optional features remain dormant.");
})();